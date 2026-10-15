from fastapi import APIRouter, Depends

from auth_utils import get_current_user
from database import db
from models import Category, QuickLink, Settings, SettingsUpdate, User

router = APIRouter(prefix="/settings", tags=["settings"])

DEFAULT_LINKS = [
    QuickLink(label="OVGU Webmail", url="https://webmail.ovgu.de"),
    QuickLink(label="E-Learning (Moodle)", url="https://elearning.ovgu.de"),
    QuickLink(label="LSF", url="https://lsf.ovgu.de"),
]
DEFAULT_CATEGORIES = [
    Category(name="Uni", color="#0A84FF"),
    Category(name="Haushalt", color="#FF9F0A"),
    Category(name="Privat", color="#BF5AF2"),
    Category(name="Sport", color="#30D158"),
]


async def load_settings(user_id: str) -> Settings:
    doc = await db.settings.find_one({"user_id": user_id}, {"_id": 0})
    if doc:
        return Settings(**doc)
    settings = Settings(quick_links=DEFAULT_LINKS, categories=DEFAULT_CATEGORIES)
    await db.settings.update_one({"user_id": user_id}, {"$setOnInsert": {"user_id": user_id, **settings.model_dump()}}, upsert=True)
    doc = await db.settings.find_one({"user_id": user_id}, {"_id": 0})
    return Settings(**doc)


@router.get("", response_model=Settings)
async def get_settings(user: User = Depends(get_current_user)):
    return await load_settings(user.user_id)


@router.put("", response_model=Settings)
async def update_settings(data: SettingsUpdate, user: User = Depends(get_current_user)):
    await load_settings(user.user_id)
    updates = data.model_dump(exclude_none=True)
    if updates:
        await db.settings.update_one({"user_id": user.user_id}, {"$set": updates})
    return await load_settings(user.user_id)
