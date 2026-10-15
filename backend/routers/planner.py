from fastapi import APIRouter, Depends

from auth_utils import get_current_user
from database import db
from models import DayNote, DayNoteInput, User

router = APIRouter(prefix="/planner", tags=["planner"])


@router.get("", response_model=list[DayNote])
async def list_day_notes(start: str, end: str, user: User = Depends(get_current_user)):
    return await db.day_notes.find({"user_id": user.user_id, "date": {"$gte": start, "$lte": end}}, {"_id": 0}).to_list(500)


@router.put("/{day}", response_model=DayNote)
async def set_day_note(day: str, data: DayNoteInput, user: User = Depends(get_current_user)):
    if not data.text.strip():
        await db.day_notes.delete_one({"user_id": user.user_id, "date": day})
        return DayNote(date=day, text="")
    await db.day_notes.update_one({"user_id": user.user_id, "date": day}, {"$set": {"text": data.text.strip()}}, upsert=True)
    return DayNote(date=day, text=data.text.strip())
