import asyncio
import json
import logging
import os
from datetime import datetime, timezone

from fastapi import APIRouter, Depends
from pywebpush import WebPushException, webpush

from auth_utils import get_current_user
from database import db
from models import PushSubscriptionInput, User

router = APIRouter(prefix="/push", tags=["push"])
logger = logging.getLogger("uniplaner.push")


def vapid_ready() -> bool:
    return bool(os.environ.get("VAPID_PRIVATE_KEY") and os.environ.get("VAPID_PUBLIC_KEY"))


@router.get("/config")
async def push_config():
    return {"public_key": os.environ.get("VAPID_PUBLIC_KEY") or None}


@router.post("/subscribe")
async def subscribe(data: PushSubscriptionInput, user: User = Depends(get_current_user)):
    await db.push_subscriptions.update_one(
        {"endpoint": data.endpoint},
        {"$set": {"user_id": user.user_id, "endpoint": data.endpoint, "keys": data.keys.model_dump(), "created_at": datetime.now(timezone.utc).isoformat()}},
        upsert=True,
    )
    return {"ok": True}


@router.post("/unsubscribe")
async def unsubscribe(data: dict, user: User = Depends(get_current_user)):
    await db.push_subscriptions.delete_one({"user_id": user.user_id, "endpoint": data.get("endpoint")})
    return {"ok": True}


def _send(sub: dict, payload: dict) -> bool:
    try:
        webpush(
            subscription_info={"endpoint": sub["endpoint"], "keys": sub["keys"]},
            data=json.dumps(payload),
            vapid_private_key=os.environ["VAPID_PRIVATE_KEY"],
            vapid_claims={"sub": f"mailto:{os.environ.get('VAPID_CLAIMS_EMAIL', 'admin@example.com')}"},
            ttl=3600,
        )
        return True
    except WebPushException as exc:
        status = getattr(exc.response, "status_code", None)
        logger.warning("push failed (%s): %s", status, exc)
        return status not in (404, 410)


async def send_to_user(user_id: str, payload: dict) -> int:
    if not vapid_ready():
        return 0
    subs = await db.push_subscriptions.find({"user_id": user_id}, {"_id": 0}).to_list(50)
    sent = 0
    for sub in subs:
        ok = await asyncio.to_thread(_send, sub, payload)
        if ok:
            sent += 1
        else:
            await db.push_subscriptions.delete_one({"endpoint": sub["endpoint"]})
    return sent


@router.post("/test")
async def test_push(user: User = Depends(get_current_user)):
    sent = await send_to_user(user.user_id, {"title": "Uniplaner", "body": "Benachrichtigungen funktionieren.", "url": "/"})
    return {"sent": sent}


async def reminder_loop():
    # checks every 30s for due todo reminders and pushes them
    while True:
        try:
            now = datetime.now(timezone.utc).isoformat()
            due = await db.todos.find({"reminder_at": {"$ne": None, "$lte": now}, "reminder_sent": {"$ne": True}, "done": False}, {"_id": 0}).to_list(200)
            for todo in due:
                await db.todos.update_one({"id": todo["id"]}, {"$set": {"reminder_sent": True}})
                when = f" · {todo['start']}" if todo.get("start") else ""
                await send_to_user(todo["user_id"], {"title": todo["title"], "body": f"Erinnerung{when}", "url": "/todos", "tag": todo["id"]})
        except Exception as exc:
            logger.warning("reminder loop error: %s", exc)
        await asyncio.sleep(30)
