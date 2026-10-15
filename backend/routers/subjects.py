from fastapi import APIRouter, Depends, HTTPException

from auth_utils import get_current_user
from database import db
from models import Subject, SubjectCreate, SubjectUpdate, SubjectWeek, SubjectWeekUpdate, SubjectWithWeek, User, new_id, now_iso

router = APIRouter(prefix="/subjects", tags=["subjects"])


async def get_subject_or_404(user_id: str, subject_id: str) -> dict:
    doc = await db.subjects.find_one({"user_id": user_id, "id": subject_id}, {"_id": 0})
    if not doc:
        raise HTTPException(404, "Fach nicht gefunden")
    return doc


@router.get("", response_model=list[Subject])
async def list_subjects(user: User = Depends(get_current_user)):
    return await db.subjects.find({"user_id": user.user_id}, {"_id": 0}).sort([("order", 1), ("created_at", 1)]).to_list(200)


@router.post("", response_model=Subject, status_code=201)
async def create_subject(data: SubjectCreate, user: User = Depends(get_current_user)):
    count = await db.subjects.count_documents({"user_id": user.user_id})
    doc = {"id": new_id("sub"), "user_id": user.user_id, "order": count, "created_at": now_iso(), **data.model_dump()}
    await db.subjects.insert_one(doc)
    doc.pop("_id", None)
    return doc


@router.patch("/{subject_id}", response_model=Subject)
async def update_subject(subject_id: str, data: SubjectUpdate, user: User = Depends(get_current_user)):
    await get_subject_or_404(user.user_id, subject_id)
    updates = data.model_dump(exclude_unset=True)
    if updates:
        await db.subjects.update_one({"user_id": user.user_id, "id": subject_id}, {"$set": updates})
    return await get_subject_or_404(user.user_id, subject_id)


@router.delete("/{subject_id}")
async def delete_subject(subject_id: str, user: User = Depends(get_current_user)):
    await get_subject_or_404(user.user_id, subject_id)
    await db.subjects.delete_one({"user_id": user.user_id, "id": subject_id})
    await db.subject_weeks.delete_many({"user_id": user.user_id, "subject_id": subject_id})
    await db.events.delete_many({"user_id": user.user_id, "subject_id": subject_id})
    await db.todos.update_many({"user_id": user.user_id, "subject_id": subject_id}, {"$set": {"subject_id": None}})
    return {"ok": True}


def default_week(subject: dict, week_start: str) -> dict:
    return {"subject_id": subject["id"], "week_start": week_start, "exercise_value": 0, "lectures_done": [False] * subject.get("lectures_per_week", 2), "tasks": [], "note": ""}


@router.get("/week/{week_start}", response_model=list[SubjectWithWeek])
async def subjects_for_week(week_start: str, user: User = Depends(get_current_user)):
    subjects = await db.subjects.find({"user_id": user.user_id}, {"_id": 0}).sort([("order", 1), ("created_at", 1)]).to_list(200)
    weeks = await db.subject_weeks.find({"user_id": user.user_id, "week_start": week_start}, {"_id": 0}).to_list(500)
    by_subject = {w["subject_id"]: w for w in weeks}
    result = []
    for s in subjects:
        week = by_subject.get(s["id"]) or default_week(s, week_start)
        n = s.get("lectures_per_week", 2)
        done = list(week.get("lectures_done", []))[:n] + [False] * max(0, n - len(week.get("lectures_done", [])))
        week["lectures_done"] = done
        result.append({**s, "week": week})
    return result


@router.put("/{subject_id}/week/{week_start}", response_model=SubjectWeek)
async def update_subject_week(subject_id: str, week_start: str, data: SubjectWeekUpdate, user: User = Depends(get_current_user)):
    subject = await get_subject_or_404(user.user_id, subject_id)
    updates = data.model_dump(exclude_unset=True)
    base = default_week(subject, week_start)
    await db.subject_weeks.update_one(
        {"user_id": user.user_id, "subject_id": subject_id, "week_start": week_start},
        {"$set": updates, "$setOnInsert": {k: v for k, v in {**base, "user_id": user.user_id}.items() if k not in updates}},
        upsert=True,
    )
    return await db.subject_weeks.find_one({"user_id": user.user_id, "subject_id": subject_id, "week_start": week_start}, {"_id": 0})
