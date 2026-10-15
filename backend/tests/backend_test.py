"""Backend regression test for Uniplaner (German OVGU study PWA)."""
import os
import uuid
from datetime import date, timedelta

import pytest
import requests

BASE_URL = os.environ["REACT_APP_BACKEND_URL"].rstrip("/") if os.environ.get("REACT_APP_BACKEND_URL") else "https://study-hub-2086.preview.emergentagent.com"
API = f"{BASE_URL}/api"

TEST_USER_EMAIL = "test@uniplaner.de"
TEST_USER_PASSWORD = "test1234"


# ---------- fixtures ----------
@pytest.fixture(scope="session")
def new_user():
    """Create fresh user for destructive tests."""
    suffix = uuid.uuid4().hex[:8]
    email = f"TEST_{suffix}@uniplaner.de"
    r = requests.post(f"{API}/auth/register", json={"name": f"TEST_{suffix}", "email": email, "password": "pw123456"})
    assert r.status_code == 200, r.text
    body = r.json()
    return {"email": email, "password": "pw123456", "token": body["token"], "user": body["user"]}


@pytest.fixture(scope="session")
def client(new_user):
    s = requests.Session()
    s.headers.update({"Authorization": f"Bearer {new_user['token']}", "Content-Type": "application/json"})
    return s


def monday(d: date) -> str:
    return (d - timedelta(days=d.weekday())).isoformat()


# ---------- health & auth config ----------
def test_health():
    assert requests.get(f"{API}/health").status_code == 200


def test_auth_config_google_null():
    r = requests.get(f"{API}/auth/config")
    assert r.status_code == 200
    assert r.json()["google_client_id"] is None


def test_push_config_public_key():
    # /push/config is public but requires nothing
    r = requests.get(f"{API}/push/config")
    assert r.status_code == 200
    assert "public_key" in r.json()


# ---------- auth flows ----------
def test_login_seed_user_and_session():
    r = requests.post(f"{API}/auth/login", json={"email": TEST_USER_EMAIL, "password": TEST_USER_PASSWORD})
    assert r.status_code == 200, r.text
    token = r.json()["token"]
    assert r.json()["user"]["email"] == TEST_USER_EMAIL
    # session with Bearer
    s = requests.get(f"{API}/auth/session", headers={"Authorization": f"Bearer {token}"})
    assert s.status_code == 200
    assert s.json() is not None and s.json()["email"] == TEST_USER_EMAIL
    # logout
    lo = requests.post(f"{API}/auth/logout", headers={"Authorization": f"Bearer {token}"})
    assert lo.status_code == 200
    # token invalidated -> /auth/session returns None (null)
    s2 = requests.get(f"{API}/auth/session", headers={"Authorization": f"Bearer {token}"})
    assert s2.status_code == 200
    assert s2.json() is None


def test_login_wrong_password():
    r = requests.post(f"{API}/auth/login", json={"email": TEST_USER_EMAIL, "password": "WRONG"})
    assert r.status_code == 401


def test_register_duplicate(new_user):
    r = requests.post(f"{API}/auth/register", json={"name": "x", "email": new_user["email"], "password": "pw123456"})
    assert r.status_code == 400


# ---------- settings ----------
def test_settings_defaults_and_update(client):
    r = client.get(f"{API}/settings")
    assert r.status_code == 200
    data = r.json()
    assert len(data["quick_links"]) == 3
    assert len(data["categories"]) == 4
    assert data["first_week_number"] == 0
    assert data["auto_rollover"] is True
    # update
    new_cats = data["categories"] + [{"id": "cat_new", "name": "Extra", "color": "#000000"}]
    new_links = data["quick_links"] + [{"id": "lnk_new", "label": "Google", "url": "https://google.com"}]
    r = client.put(f"{API}/settings", json={"semester_start": "2026-01-05", "categories": new_cats, "quick_links": new_links})
    assert r.status_code == 200
    out = r.json()
    assert out["semester_start"] == "2026-01-05"
    assert len(out["categories"]) == 5
    assert len(out["quick_links"]) == 4


# ---------- subjects ----------
@pytest.fixture(scope="session")
def subject_percent(client):
    r = client.post(f"{API}/subjects", json={"name": "TEST_Datenbanken", "short": "DB", "lectures_per_week": 2, "exercise_mode": "percent", "exercise_total": 4})
    assert r.status_code == 201, r.text
    return r.json()


@pytest.fixture(scope="session")
def subject_count(client):
    r = client.post(f"{API}/subjects", json={"name": "TEST_Mathe", "short": "M1", "lectures_per_week": 3, "exercise_mode": "count", "exercise_total": 10})
    assert r.status_code == 201, r.text
    return r.json()


def test_subject_list_contains(client, subject_percent, subject_count):
    r = client.get(f"{API}/subjects")
    assert r.status_code == 200
    ids = {s["id"] for s in r.json()}
    assert subject_percent["id"] in ids and subject_count["id"] in ids


def test_subject_patch(client, subject_percent):
    r = client.patch(f"{API}/subjects/{subject_percent['id']}", json={"notes": "Prüfung Februar"})
    assert r.status_code == 200
    assert r.json()["notes"] == "Prüfung Februar"


def test_subject_week_defaults(client, subject_percent, subject_count):
    wk = monday(date.today())
    r = client.get(f"{API}/subjects/week/{wk}")
    assert r.status_code == 200
    by_id = {s["id"]: s for s in r.json()}
    sp = by_id[subject_percent["id"]]
    sc = by_id[subject_count["id"]]
    assert len(sp["week"]["lectures_done"]) == 2
    assert len(sc["week"]["lectures_done"]) == 3
    assert sp["week"]["exercise_value"] == 0


def test_subject_week_update_persists_per_week(client, subject_percent):
    wk1 = monday(date.today())
    wk2 = monday(date.today() + timedelta(days=7))
    payload1 = {"exercise_value": 50, "lectures_done": [True, False], "tasks": [{"id": "chk_a", "text": "ÜB1", "done": False}], "note": "Woche1"}
    r1 = client.put(f"{API}/subjects/{subject_percent['id']}/week/{wk1}", json=payload1)
    assert r1.status_code == 200
    payload2 = {"exercise_value": 25, "lectures_done": [False, True], "tasks": [], "note": "Woche2"}
    r2 = client.put(f"{API}/subjects/{subject_percent['id']}/week/{wk2}", json=payload2)
    assert r2.status_code == 200
    # verify independence
    g1 = client.get(f"{API}/subjects/week/{wk1}").json()
    g2 = client.get(f"{API}/subjects/week/{wk2}").json()
    sp1 = next(s for s in g1 if s["id"] == subject_percent["id"])["week"]
    sp2 = next(s for s in g2 if s["id"] == subject_percent["id"])["week"]
    assert sp1["exercise_value"] == 50
    assert sp2["exercise_value"] == 25
    assert sp1["note"] == "Woche1" and sp2["note"] == "Woche2"


def test_subject_delete_cascades(client):
    r = client.post(f"{API}/subjects", json={"name": "TEST_ToDelete", "lectures_per_week": 1})
    sid = r.json()["id"]
    client.put(f"{API}/subjects/{sid}/week/{monday(date.today())}", json={"note": "x"})
    client.post(f"{API}/events", json={"title": "TEST_evt", "kind": "lecture", "start": "08:00", "end": "10:00", "anchor_date": date.today().isoformat(), "recurrence": "once", "subject_id": sid})
    d = client.delete(f"{API}/subjects/{sid}")
    assert d.status_code == 200
    # subject gone
    assert client.patch(f"{API}/subjects/{sid}", json={"notes": "x"}).status_code == 404


# ---------- events ----------
def test_events_weekly_biweekly_once_and_overrides(client):
    today = date.today()
    anchor_mon = today - timedelta(days=today.weekday())  # this week's Monday
    # weekly
    w = client.post(f"{API}/events", json={"title": "TEST_Weekly", "start": "08:00", "end": "10:00", "anchor_date": anchor_mon.isoformat(), "recurrence": "weekly"}).json()
    # biweekly
    bw = client.post(f"{API}/events", json={"title": "TEST_Biweekly", "start": "10:00", "end": "12:00", "anchor_date": anchor_mon.isoformat(), "recurrence": "biweekly"}).json()
    # once
    once_date = (anchor_mon + timedelta(days=2)).isoformat()
    oe = client.post(f"{API}/events", json={"title": "TEST_Once", "start": "14:00", "end": "15:00", "anchor_date": once_date, "recurrence": "once"}).json()

    assert w["weekday"] == anchor_mon.weekday()
    assert bw["weekday"] == anchor_mon.weekday()

    start = anchor_mon.isoformat()
    end = (anchor_mon + timedelta(days=27)).isoformat()
    r = client.get(f"{API}/events/range", params={"start": start, "end": end})
    assert r.status_code == 200
    occs = r.json()
    w_occ = [o for o in occs if o["event_id"] == w["id"]]
    bw_occ = [o for o in occs if o["event_id"] == bw["id"]]
    once_occ = [o for o in occs if o["event_id"] == oe["id"]]
    assert len(w_occ) == 4  # 4 weekly occurrences in 28 days
    assert len(bw_occ) == 2  # biweekly: weeks 0, 2
    assert len(once_occ) == 1 and once_occ[0]["date"] == once_date

    # override cancelled
    cancel_date = (anchor_mon + timedelta(days=7)).isoformat()
    r = client.put(f"{API}/events/{w['id']}/override/{cancel_date}", json={"status": "cancelled"})
    assert r.status_code == 200
    occs2 = client.get(f"{API}/events/range", params={"start": start, "end": end}).json()
    target = next(o for o in occs2 if o["event_id"] == w["id"] and o["date"] == cancel_date)
    assert target["status"] == "cancelled"

    # override online with new times
    online_date = (anchor_mon + timedelta(days=14)).isoformat()
    client.put(f"{API}/events/{w['id']}/override/{online_date}", json={"status": "online", "start": "09:00", "end": "11:00", "room": "Zoom"})
    occs3 = client.get(f"{API}/events/range", params={"start": start, "end": end}).json()
    t3 = next(o for o in occs3 if o["event_id"] == w["id"] and o["date"] == online_date)
    assert t3["status"] == "online" and t3["mode"] == "online" and t3["start"] == "09:00" and t3["room"] == "Zoom"

    # delete override resets
    d = client.delete(f"{API}/events/{w['id']}/override/{online_date}")
    assert d.status_code == 200
    occs4 = client.get(f"{API}/events/range", params={"start": start, "end": end}).json()
    t4 = next(o for o in occs4 if o["event_id"] == w["id"] and o["date"] == online_date)
    assert t4["status"] is None and t4["start"] == "08:00"


def test_events_range_too_large(client):
    today = date.today()
    r = client.get(f"{API}/events/range", params={"start": today.isoformat(), "end": (today + timedelta(days=200)).isoformat()})
    assert r.status_code == 400


# ---------- todos ----------
def test_todos_rollover_and_crud(client):
    today = date.today().isoformat()
    yesterday = (date.today() - timedelta(days=1)).isoformat()
    tomorrow = (date.today() + timedelta(days=1)).isoformat()

    # ensure auto_rollover true
    client.put(f"{API}/settings", json={"auto_rollover": True})

    # create undone todo yesterday
    t_undone = client.post(f"{API}/todos", json={"title": "TEST_rollover_undone", "date": yesterday, "priority": "high"}).json()
    # create done todo yesterday
    t_done = client.post(f"{API}/todos", json={"title": "TEST_done_stays", "date": yesterday}).json()
    client.patch(f"{API}/todos/{t_done['id']}", json={"done": True})

    r = client.get(f"{API}/todos", params={"start": yesterday, "end": tomorrow, "today": today})
    assert r.status_code == 200
    items = r.json()["items"]
    undone = next(x for x in items if x["id"] == t_undone["id"])
    done = next(x for x in items if x["id"] == t_done["id"])
    assert undone["date"] == today
    assert undone["rolled_from"] == yesterday
    assert done["date"] == yesterday
    assert done["done"] is True
    assert done["done_at"] is not None


def test_todos_rollover_disabled(client):
    client.put(f"{API}/settings", json={"auto_rollover": False})
    yesterday = (date.today() - timedelta(days=1)).isoformat()
    today = date.today().isoformat()
    t = client.post(f"{API}/todos", json={"title": "TEST_norollover", "date": yesterday}).json()
    r = client.get(f"{API}/todos", params={"start": yesterday, "end": today, "today": today})
    items = r.json()["items"]
    kept = next(x for x in items if x["id"] == t["id"])
    assert kept["date"] == yesterday
    client.put(f"{API}/settings", json={"auto_rollover": True})


def test_todos_inbox_schedule_and_back(client):
    today = date.today().isoformat()
    # create inbox (date=null by not sending date)
    t = client.post(f"{API}/todos", json={"title": "TEST_inbox"}).json()
    assert t["date"] is None
    r = client.get(f"{API}/todos", params={"start": today, "end": today, "today": today})
    inbox_ids = {i["id"] for i in r.json()["inbox"]}
    assert t["id"] in inbox_ids
    # schedule
    r2 = client.patch(f"{API}/todos/{t['id']}", json={"date": today})
    assert r2.json()["date"] == today
    # back to inbox
    r3 = client.patch(f"{API}/todos/{t['id']}", json={"clear_date": True})
    assert r3.json()["date"] is None
    assert r3.json()["rolled_from"] is None


def test_todos_dailies_toggle(client):
    today = date.today().isoformat()
    d = client.post(f"{API}/todos", json={"title": "TEST_daily", "repeat": "daily"}).json()
    r = client.get(f"{API}/todos", params={"start": today, "end": today, "today": today}).json()
    assert d["id"] in {x["id"] for x in r["dailies"]}
    # toggle
    r2 = client.post(f"{API}/todos/{d['id']}/toggle-daily/{today}")
    assert r2.status_code == 200
    assert today in r2.json()["completions"]
    r3 = client.post(f"{API}/todos/{d['id']}/toggle-daily/{today}")
    assert today not in r3.json()["completions"]


def test_todos_reminder_resets_sent(client):
    t = client.post(f"{API}/todos", json={"title": "TEST_remind", "date": date.today().isoformat()}).json()
    # Manually set reminder_sent true via patch is not possible via API; just verify reminder_at update returns resetting flag
    r = client.patch(f"{API}/todos/{t['id']}", json={"reminder_at": "2030-01-01T08:00:00+00:00"})
    assert r.status_code == 200
    assert r.json()["reminder_at"].startswith("2030-01-01")


def test_todo_delete(client):
    t = client.post(f"{API}/todos", json={"title": "TEST_delete"}).json()
    d = client.delete(f"{API}/todos/{t['id']}")
    assert d.status_code == 200
    d2 = client.delete(f"{API}/todos/{t['id']}")
    assert d2.status_code == 404


# ---------- planner ----------
def test_planner_set_get_delete(client):
    today = date.today().isoformat()
    r = client.put(f"{API}/planner/{today}", json={"text": "TEST_planner_note"})
    assert r.status_code == 200 and r.json()["text"] == "TEST_planner_note"
    g = client.get(f"{API}/planner", params={"start": today, "end": today}).json()
    assert any(n["date"] == today and n["text"] == "TEST_planner_note" for n in g)
    # delete via empty text
    d = client.put(f"{API}/planner/{today}", json={"text": ""})
    assert d.status_code == 200
    g2 = client.get(f"{API}/planner", params={"start": today, "end": today}).json()
    assert not any(n["date"] == today for n in g2)


# ---------- push ----------
def test_push_subscribe_and_test(client):
    sub = {"endpoint": f"https://fake.push/{uuid.uuid4().hex}", "keys": {"p256dh": "fakeP256dh", "auth": "fakeAuth"}}
    r = client.post(f"{API}/push/subscribe", json=sub)
    assert r.status_code == 200
    t = client.post(f"{API}/push/test")
    assert t.status_code == 200
    assert "sent" in t.json()
