from datetime import date

from fastapi import APIRouter, Depends, HTTPException

from auth_utils import get_current_user
from database import db
from models import Todo, TodoBundle, TodoCreate, TodoUpdate, User, new_id, now_iso
from routers.settings import load_settings

router = APIRouter(prefix="/todos", tags=["todos"])


async def get_todo_or_404(user_id: str, todo_id: str) -> dict:
    doc = await db.todos.find_one({"user_id": user_id, "id": todo_id}, {"_id": 0})
    if not doc:
        raise HTTPException(404, "To-do nicht gefunden")
    return doc


async def rollover(user_id: str, today: str):
    settings = await load_settings(user_id)
    if not settings.auto_rollover:
        return
    # unfinished dated todos from past days move to today
    overdue = await db.todos.find({"user_id": user_id, "done": False, "repeat": "none", "date": {"$ne": None, "$lt": today}}, {"_id": 0, "id": 1, "date": 1, "rolled_from": 1}).to_list(500)
    for t in overdue:
        await db.todos.update_one({"user_id": user_id, "id": t["id"]}, {"$set": {"date": today, "rolled_from": t.get("rolled_from") or t["date"], "reminder_at": None}})


@router.get("", response_model=TodoBundle)
async def list_todos(start: str, end: str, today: str, user: User = Depends(get_current_user)):
    date.fromisoformat(today)
    await rollover(user.user_id, today)
    items = await db.todos.find({"user_id": user.user_id, "repeat": "none", "date": {"$gte": start, "$lte": end}}, {"_id": 0}).sort([("start", 1), ("order", 1), ("created_at", 1)]).to_list(2000)
    inbox = await db.todos.find({"user_id": user.user_id, "repeat": "none", "date": None}, {"_id": 0}).sort([("order", 1), ("created_at", -1)]).to_list(500)
    dailies = await db.todos.find({"user_id": user.user_id, "repeat": "daily"}, {"_id": 0}).sort([("start", 1), ("created_at", 1)]).to_list(200)
    return TodoBundle(items=items, inbox=inbox, dailies=dailies)


@router.post("", response_model=Todo, status_code=201)
async def create_todo(data: TodoCreate, user: User = Depends(get_current_user)):
    doc = {"id": new_id("todo"), "user_id": user.user_id, "done": False, "done_at": None, "completions": [], "rolled_from": None, "order": 0, "created_at": now_iso(), "reminder_sent": False, **data.model_dump()}
    await db.todos.insert_one(doc)
    doc.pop("_id", None)
    return doc


@router.patch("/{todo_id}", response_model=Todo)
async def update_todo(todo_id: str, data: TodoUpdate, user: User = Depends(get_current_user)):
    await get_todo_or_404(user.user_id, todo_id)
    raw = data.model_dump(exclude_unset=True)
    updates = {}
    for k, v in raw.items():
        if k in ("clear_date", "clear_time", "clear_reminder"):
            continue
        updates[k] = v
    if raw.get("clear_date"):
        updates["date"] = None
        updates["rolled_from"] = None
    if raw.get("clear_time"):
        updates["start"] = None
        updates["end"] = None
    if raw.get("clear_reminder"):
        updates["reminder_at"] = None
    if "reminder_at" in updates:
        updates["reminder_sent"] = False
    if "done" in updates:
        updates["done_at"] = now_iso() if updates["done"] else None
    if updates:
        await db.todos.update_one({"user_id": user.user_id, "id": todo_id}, {"$set": updates})
    return await get_todo_or_404(user.user_id, todo_id)


@router.post("/{todo_id}/toggle-daily/{day}", response_model=Todo)
async def toggle_daily(todo_id: str, day: str, user: User = Depends(get_current_user)):
    doc = await get_todo_or_404(user.user_id, todo_id)
    op = "$pull" if day in doc.get("completions", []) else "$addToSet"
    await db.todos.update_one({"user_id": user.user_id, "id": todo_id}, {op: {"completions": day}})
    return await get_todo_or_404(user.user_id, todo_id)


@router.delete("/{todo_id}")
async def delete_todo(todo_id: str, user: User = Depends(get_current_user)):
    await get_todo_or_404(user.user_id, todo_id)
    await db.todos.delete_one({"user_id": user.user_id, "id": todo_id})
    return {"ok": True}
