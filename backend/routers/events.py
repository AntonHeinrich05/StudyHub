from datetime import date, timedelta

from fastapi import APIRouter, Depends, HTTPException

from auth_utils import get_current_user
from database import db
from models import Event, EventCreate, EventUpdate, Occurrence, OverrideInput, User, new_id, now_iso

router = APIRouter(prefix="/events", tags=["events"])


async def get_event_or_404(user_id: str, event_id: str) -> dict:
    doc = await db.events.find_one({"user_id": user_id, "id": event_id}, {"_id": 0})
    if not doc:
        raise HTTPException(404, "Termin nicht gefunden")
    return doc


@router.get("", response_model=list[Event])
async def list_events(user: User = Depends(get_current_user)):
    return await db.events.find({"user_id": user.user_id}, {"_id": 0}).sort([("weekday", 1), ("start", 1)]).to_list(500)


@router.post("", response_model=Event, status_code=201)
async def create_event(data: EventCreate, user: User = Depends(get_current_user)):
    doc = {"id": new_id("evt"), "user_id": user.user_id, "created_at": now_iso(), **data.model_dump()}
    if doc["recurrence"] != "once":
        doc["weekday"] = date.fromisoformat(doc["anchor_date"]).weekday()
    await db.events.insert_one(doc)
    doc.pop("_id", None)
    return doc


@router.patch("/{event_id}", response_model=Event)
async def update_event(event_id: str, data: EventUpdate, user: User = Depends(get_current_user)):
    current = await get_event_or_404(user.user_id, event_id)
    updates = data.model_dump(exclude_unset=True)
    if merged_recurrence := {**current, **updates}["recurrence"]:
        if merged_recurrence != "once" and "anchor_date" in updates:
            updates["weekday"] = date.fromisoformat(updates["anchor_date"]).weekday()
    if updates:
        await db.events.update_one({"user_id": user.user_id, "id": event_id}, {"$set": updates})
    return await get_event_or_404(user.user_id, event_id)


@router.delete("/{event_id}")
async def delete_event(event_id: str, user: User = Depends(get_current_user)):
    await get_event_or_404(user.user_id, event_id)
    await db.events.delete_one({"user_id": user.user_id, "id": event_id})
    await db.event_overrides.delete_many({"user_id": user.user_id, "event_id": event_id})
    return {"ok": True}


@router.put("/{event_id}/override/{day}")
async def set_override(event_id: str, day: str, data: OverrideInput, user: User = Depends(get_current_user)):
    await get_event_or_404(user.user_id, event_id)
    doc = {"user_id": user.user_id, "event_id": event_id, "date": day, **data.model_dump()}
    await db.event_overrides.update_one({"user_id": user.user_id, "event_id": event_id, "date": day}, {"$set": doc, "$setOnInsert": {"id": new_id("ovr")}}, upsert=True)
    return {"ok": True}


@router.delete("/{event_id}/override/{day}")
async def clear_override(event_id: str, day: str, user: User = Depends(get_current_user)):
    await db.event_overrides.delete_one({"user_id": user.user_id, "event_id": event_id, "date": day})
    return {"ok": True}


def occurs_on(event: dict, day: date) -> bool:
    anchor = date.fromisoformat(event["anchor_date"])
    if event["recurrence"] == "once":
        return day == anchor
    if day < anchor or day.weekday() != anchor.weekday():
        return False
    if event.get("until") and day > date.fromisoformat(event["until"]):
        return False
    if event["recurrence"] == "biweekly":
        return ((day - anchor).days // 7) % 2 == 0
    return True


@router.get("/range", response_model=list[Occurrence])
async def occurrences(start: str, end: str, user: User = Depends(get_current_user)):
    first, last = date.fromisoformat(start), date.fromisoformat(end)
    if (last - first).days > 120:
        raise HTTPException(400, "Zeitraum zu groß")
    events = await db.events.find({"user_id": user.user_id}, {"_id": 0}).to_list(500)
    overrides = await db.event_overrides.find({"user_id": user.user_id, "date": {"$gte": start, "$lte": end}}, {"_id": 0}).to_list(2000)
    ov_map = {(o["event_id"], o["date"]): o for o in overrides}
    result = []
    day = first
    while day <= last:
        iso = day.isoformat()
        for ev in events:
            if not occurs_on(ev, day):
                continue
            ov = ov_map.get((ev["id"], iso))
            result.append(Occurrence(
                event_id=ev["id"], date=iso, title=ev["title"], kind=ev["kind"],
                start=(ov or {}).get("start") or ev["start"], end=(ov or {}).get("end") or ev["end"],
                room=(ov or {}).get("room") or ev.get("room"), mode="online" if ov and ov["status"] == "online" else ev["mode"],
                subject_id=ev.get("subject_id"), color=ev.get("color"), recurrence=ev["recurrence"],
                status=ov["status"] if ov else None, note=(ov or {}).get("note"), notes=ev.get("notes"),
            ))
        day += timedelta(days=1)
    result.sort(key=lambda o: (o.date, o.start))
    return result
