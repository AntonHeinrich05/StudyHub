import uuid
from datetime import datetime, timezone
from typing import List, Literal, Optional

from pydantic import BaseModel, ConfigDict, EmailStr, Field


def now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def new_id(prefix: str) -> str:
    return f"{prefix}_{uuid.uuid4().hex[:12]}"


# ---------- Auth ----------
class User(BaseModel):
    model_config = ConfigDict(extra="ignore")
    user_id: str
    email: str
    name: str
    picture: Optional[str] = None
    auth_provider: str = "email"
    created_at: Optional[str] = None


class RegisterInput(BaseModel):
    name: str = Field(min_length=1, max_length=80)
    email: EmailStr
    password: str = Field(min_length=6, max_length=128)


class LoginInput(BaseModel):
    email: EmailStr
    password: str


class GoogleLoginInput(BaseModel):
    credential: str


class AuthResponse(BaseModel):
    user: User
    token: str


# ---------- Settings ----------
class QuickLink(BaseModel):
    id: str = Field(default_factory=lambda: new_id("lnk"))
    label: str = Field(min_length=1, max_length=60)
    url: str = Field(min_length=1, max_length=500)


class Category(BaseModel):
    id: str = Field(default_factory=lambda: new_id("cat"))
    name: str = Field(min_length=1, max_length=40)
    color: str = "#8E8E93"


class Settings(BaseModel):
    model_config = ConfigDict(extra="ignore")
    semester_start: Optional[str] = None
    first_week_number: int = Field(0, ge=0, le=1)
    quick_links: List[QuickLink] = []
    categories: List[Category] = []
    auto_rollover: bool = True
    day_start_hour: int = Field(7, ge=0, le=12)
    day_end_hour: int = Field(20, ge=13, le=24)


class SettingsUpdate(BaseModel):
    semester_start: Optional[str] = None
    first_week_number: Optional[int] = Field(None, ge=0, le=1)
    quick_links: Optional[List[QuickLink]] = None
    categories: Optional[List[Category]] = None
    auto_rollover: Optional[bool] = None
    day_start_hour: Optional[int] = Field(None, ge=0, le=12)
    day_end_hour: Optional[int] = Field(None, ge=13, le=24)


# ---------- Subjects ----------
ExerciseMode = Literal["percent", "count"]


class SubjectBase(BaseModel):
    name: str = Field(min_length=1, max_length=80)
    short: Optional[str] = Field(None, max_length=12)
    color: str = "#0A84FF"
    elearning_url: Optional[str] = Field(None, max_length=500)
    lectures_per_week: int = Field(2, ge=0, le=6)
    exercise_mode: ExerciseMode = "percent"
    exercise_total: int = Field(4, ge=1, le=50)
    notes: Optional[str] = Field(None, max_length=2000)


class SubjectCreate(SubjectBase):
    pass


class SubjectUpdate(BaseModel):
    name: Optional[str] = Field(None, min_length=1, max_length=80)
    short: Optional[str] = Field(None, max_length=12)
    color: Optional[str] = None
    elearning_url: Optional[str] = Field(None, max_length=500)
    lectures_per_week: Optional[int] = Field(None, ge=0, le=6)
    exercise_mode: Optional[ExerciseMode] = None
    exercise_total: Optional[int] = Field(None, ge=1, le=50)
    notes: Optional[str] = Field(None, max_length=2000)
    order: Optional[int] = None


class Subject(SubjectBase):
    model_config = ConfigDict(extra="ignore")
    id: str
    user_id: str
    order: int = 0
    created_at: str


class ChecklistItem(BaseModel):
    id: str = Field(default_factory=lambda: new_id("chk"))
    text: str = Field(max_length=300)
    done: bool = False


class SubjectWeekUpdate(BaseModel):
    exercise_value: Optional[int] = Field(None, ge=0, le=100)
    lectures_done: Optional[List[bool]] = None
    tasks: Optional[List[ChecklistItem]] = None
    note: Optional[str] = Field(None, max_length=4000)


class SubjectWeek(BaseModel):
    model_config = ConfigDict(extra="ignore")
    subject_id: str
    week_start: str
    exercise_value: int = 0
    lectures_done: List[bool] = []
    tasks: List[ChecklistItem] = []
    note: str = ""


class SubjectWithWeek(Subject):
    week: SubjectWeek


# ---------- Calendar ----------
EventKind = Literal["lecture", "exercise", "seminar", "other"]
Recurrence = Literal["weekly", "biweekly", "once"]
Mode = Literal["presence", "online"]
OverrideStatus = Literal["cancelled", "online", "changed"]


class EventBase(BaseModel):
    title: str = Field(min_length=1, max_length=120)
    subject_id: Optional[str] = None
    kind: EventKind = "lecture"
    weekday: int = Field(0, ge=0, le=6)
    start: str = Field(pattern=r"^\d{2}:\d{2}$")
    end: str = Field(pattern=r"^\d{2}:\d{2}$")
    room: Optional[str] = Field(None, max_length=80)
    mode: Mode = "presence"
    recurrence: Recurrence = "weekly"
    anchor_date: str = Field(pattern=r"^\d{4}-\d{2}-\d{2}$")
    until: Optional[str] = None
    color: Optional[str] = None
    notes: Optional[str] = Field(None, max_length=1000)


class EventCreate(EventBase):
    pass


class EventUpdate(BaseModel):
    title: Optional[str] = Field(None, min_length=1, max_length=120)
    subject_id: Optional[str] = None
    kind: Optional[EventKind] = None
    weekday: Optional[int] = Field(None, ge=0, le=6)
    start: Optional[str] = Field(None, pattern=r"^\d{2}:\d{2}$")
    end: Optional[str] = Field(None, pattern=r"^\d{2}:\d{2}$")
    room: Optional[str] = Field(None, max_length=80)
    mode: Optional[Mode] = None
    recurrence: Optional[Recurrence] = None
    anchor_date: Optional[str] = None
    until: Optional[str] = None
    color: Optional[str] = None
    notes: Optional[str] = Field(None, max_length=1000)


class Event(EventBase):
    model_config = ConfigDict(extra="ignore")
    id: str
    user_id: str
    created_at: str


class OverrideInput(BaseModel):
    status: OverrideStatus = "changed"
    start: Optional[str] = Field(None, pattern=r"^\d{2}:\d{2}$")
    end: Optional[str] = Field(None, pattern=r"^\d{2}:\d{2}$")
    room: Optional[str] = Field(None, max_length=80)
    note: Optional[str] = Field(None, max_length=500)


class Occurrence(BaseModel):
    event_id: str
    date: str
    title: str
    kind: EventKind
    start: str
    end: str
    room: Optional[str] = None
    mode: Mode
    subject_id: Optional[str] = None
    color: Optional[str] = None
    recurrence: Recurrence
    status: Optional[OverrideStatus] = None
    note: Optional[str] = None
    notes: Optional[str] = None


# ---------- Todos ----------
Priority = Literal["low", "medium", "high"]
Repeat = Literal["none", "daily"]


class TodoBase(BaseModel):
    title: str = Field(min_length=1, max_length=200)
    notes: Optional[str] = Field(None, max_length=2000)
    date: Optional[str] = Field(None, pattern=r"^\d{4}-\d{2}-\d{2}$")
    start: Optional[str] = Field(None, pattern=r"^\d{2}:\d{2}$")
    end: Optional[str] = Field(None, pattern=r"^\d{2}:\d{2}$")
    priority: Priority = "low"
    category_id: Optional[str] = None
    subject_id: Optional[str] = None
    repeat: Repeat = "none"
    reminder_at: Optional[str] = None


class TodoCreate(TodoBase):
    pass


class TodoUpdate(BaseModel):
    title: Optional[str] = Field(None, min_length=1, max_length=200)
    notes: Optional[str] = Field(None, max_length=2000)
    date: Optional[str] = Field(None, pattern=r"^\d{4}-\d{2}-\d{2}$")
    clear_date: Optional[bool] = None
    start: Optional[str] = Field(None, pattern=r"^\d{2}:\d{2}$")
    end: Optional[str] = Field(None, pattern=r"^\d{2}:\d{2}$")
    clear_time: Optional[bool] = None
    priority: Optional[Priority] = None
    category_id: Optional[str] = None
    subject_id: Optional[str] = None
    repeat: Optional[Repeat] = None
    reminder_at: Optional[str] = None
    clear_reminder: Optional[bool] = None
    done: Optional[bool] = None
    order: Optional[int] = None


class Todo(TodoBase):
    model_config = ConfigDict(extra="ignore")
    id: str
    user_id: str
    done: bool = False
    done_at: Optional[str] = None
    completions: List[str] = []
    rolled_from: Optional[str] = None
    order: int = 0
    created_at: str


class TodoBundle(BaseModel):
    items: List[Todo]
    inbox: List[Todo]
    dailies: List[Todo]


# ---------- Planner ----------
class DayNoteInput(BaseModel):
    text: str = Field("", max_length=300)


class DayNote(BaseModel):
    model_config = ConfigDict(extra="ignore")
    date: str
    text: str = ""


# ---------- Push ----------
class PushKeys(BaseModel):
    p256dh: str
    auth: str


class PushSubscriptionInput(BaseModel):
    endpoint: str
    keys: PushKeys
    expirationTime: Optional[int] = None
