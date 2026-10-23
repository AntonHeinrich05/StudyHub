import asyncio
import logging
import os

import httpx
from fastapi import APIRouter, FastAPI
from starlette.middleware.cors import CORSMiddleware

from database import client, db
from routers import auth, events, planner, push, settings, subjects, todos
from datetime import datetime

logging.basicConfig(level=logging.INFO, format="%(asctime)s - %(name)s - %(levelname)s - %(message)s")
logger = logging.getLogger("uniplaner")

app = FastAPI(title="Uniplaner API")


#async def keep_alive():
    # pings own public URL every 10 min so a free Render instance never spins down
 #   url = os.environ.get("KEEP_ALIVE_URL", "").rstrip("/")
 #   if not url:
 #       return
 #   async with httpx.AsyncClient(timeout=20) as http:
 #       while True:
 #           await asyncio.sleep(600)
 #           try:
 #               await http.get(f"{url}/api/health")
 #           except Exception as exc:
 #              logger.warning("keep-alive ping failed: %s", exc)







async def keep_alive():
    url = os.environ.get("KEEP_ALIVE_URL", "").rstrip("/")
    if not url:
        return

    START_HOUR = 10
    END_HOUR = 18

    async with httpx.AsyncClient(timeout=20) as http:
        while True:
            current_hour = datetime.now().hour

            if START_HOUR <= current_hour < END_HOUR:
                try:
                    await http.get(f"{url}/api/health")
                except Exception as exc:
                    logger.warning("keep-alive ping failed: %s", exc)

            await asyncio.sleep(600)


@app.on_event("startup")
async def on_startup():
    await db.auth_attempts.create_index("expires_at", expireAfterSeconds=0)
    await db.user_sessions.create_index("expires_at", expireAfterSeconds=0)
    await db.user_sessions.create_index("session_token")
    await db.users.create_index("email", unique=True)
    await db.settings.create_index("user_id", unique=True)
    await db.subjects.create_index([("user_id", 1), ("id", 1)], unique=True)
    await db.subject_weeks.create_index([("user_id", 1), ("subject_id", 1), ("week_start", 1)], unique=True)
    await db.events.create_index([("user_id", 1), ("id", 1)], unique=True)
    await db.event_overrides.create_index([("user_id", 1), ("event_id", 1), ("date", 1)], unique=True)
    await db.todos.create_index([("user_id", 1), ("date", 1)])
    await db.todos.create_index([("user_id", 1), ("id", 1)], unique=True)
    await db.todos.create_index("reminder_at")
    await db.day_notes.create_index([("user_id", 1), ("date", 1)], unique=True)
    await db.push_subscriptions.create_index("endpoint", unique=True)
    asyncio.create_task(keep_alive())
    asyncio.create_task(push.reminder_loop())


api_router = APIRouter(prefix="/api")


@api_router.get("/")
async def root():
    return {"app": "Uniplaner", "status": "ok"}


@api_router.get("/health")
async def health():
    return {"status": "ok"}


for r in (auth.router, settings.router, subjects.router, events.router, todos.router, planner.router, push.router):
    api_router.include_router(r)
app.include_router(api_router)

_origins = [o.strip() for o in os.environ.get("CORS_ORIGINS", "").split(",") if o.strip()]
if os.environ.get("APP_ORIGIN"):
    _origins.append(os.environ["APP_ORIGIN"])
_allow_all = "*" in _origins
app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=[o for o in _origins if o != "*"],
    allow_origin_regex=".*" if _allow_all else None,
    allow_methods=["*"],
    allow_headers=["*"],
    expose_headers=["Retry-After"],
)


@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
