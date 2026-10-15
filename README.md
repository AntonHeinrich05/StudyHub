# Uniplaner

Persönlicher Uni- & Lebensplaner als **React-Web-App/PWA + FastAPI + MongoDB** – aufgebaut wie BookShelf (gleiche Anmeldung, gleiche iOS-artige Gestaltung, Dark/Light, Render-Hosting, Keep-Alive).

## Was die App kann

| Bereich | Funktionen |
| --- | --- |
| **Heute** | Begrüßung, Schnellzugriff-Links (Webmail, Moodle, LSF, eigene Links, E-Learning je Fach), To-dos heute & morgen, Dailies, Vorlesungen heute, offene Fächer der Woche, Hinweis auf Sammelstelle |
| **Uni (Wochentabelle)** | Pro Fach: Übung als **Prozent** oder **x/y Aufgaben** (pro Fach einstellbar), Nacharbeiten V1…Vn (Anzahl pro Fach einstellbar), Aufgaben-Checkliste, Wochen-Notiz, E-Learning-Link, „Als To-do“. Wochenwechsel ◀ ▶, Wochennummer ab Semesterstart (Woche 0 oder 1). Jede Woche hat eigene Werte. |
| **Kalender** | Serien: jede Woche / alle 2 Wochen / einmalig, Präsenz oder Online, Raum, Farbe, Fach. Pro Termin-Tag: **Fällt aus**, **Online**, Zeit/Raum ändern, Notiz, Zurücksetzen. Mobil: Tagesansicht mit Wochenleiste; Desktop: 7-Tage-Raster. Jetzt-Linie. |
| **To-dos** | Tages-Pager (wischen: links = Vergangenheit, rechts = Zukunft, heute vorne), Sammelstelle für ungeplante To-dos → antippen → heute/morgen/Datum + Uhrzeit, Prioritäten grün/gelb/rot, eigene Kategorien, Fach-Zuordnung, Dailies (jeden Tag, pro Tag abhakbar), automatisches Verschieben unerledigter To-dos auf heute (abschaltbar), Erinnerungen per Push |
| **Planer** | Scroll-Liste der nächsten Tage (Mo Di Mi …), pro Tag ein eigener Plan-Text („Küche bauen“, „OBI & IKEA“), zeigt Uni-Termine und offene To-dos des Tages |
| **Einstellungen** | Dark/Hell, Semesterstart, Zählung Woche 0/1, Kalender-Zeitraum, Rollover, Push-Benachrichtigungen (+ Test), Kategorien, Schnellzugriff-Links, Abmelden |
| **Anmeldung** | E-Mail + Passwort (bcrypt, Server-Sessions in Mongo, 365 Tage, Cookie + Bearer) **und** Google-Login (Google Identity Services mit eigener `GOOGLE_CLIENT_ID`, kein Secret nötig) – 1:1 wie BookShelf |

### Aus BookShelf übernommen (und warum)

- **Auth-Architektur** (`auth_utils.py`, `routers/auth.py`, `AuthContext`, `GoogleSignIn`): Sessions in MongoDB mit Sliding-Expiry, Rate-Limit auf Login, Cookie **und** Bearer-Token (wichtig, weil Frontend & Backend auf Render auf unterschiedlichen Domains laufen → Safari blockt Third-Party-Cookies, der Token im `localStorage` rettet das).
- **Keep-Alive** (`KEEP_ALIVE_URL`): Backend pingt sich alle 10 Minuten selbst → Render-Free schläft nicht ein.
- **PWA-Grundgerüst**: `manifest.json`, `apple-mobile-web-app-*`-Metatags, `100dvh/lvh`-Handling, Safe-Area-Insets, nur `#root` scrollt, schwebende Tab-Bar im Overlay, Tastatur-Hook (`useKeyboardViewport`) für iOS/Android.
- **iOS-Bausteine**: `Group`/`Row`, `FormGroup`/`FormRow`/`Segmented`/`PillButton`, `SwipeRow` (wischen → „Morgen“/„Löschen“), Dark/Light-Theme mit CSS-Variablen, Manrope + Figtree.
- **Render-Setup**: `render.yaml` (Python Web Service + Static Site mit SPA-Rewrite), `/api/health`.
- **Neu dazu**: Web-Push (Service Worker `public/sw.js`, VAPID, `pywebpush`), Vaul-Bottom-Sheets, Scroll-Snap-Pager/Wheel, Kalender-Zeitraster.

---

## 1. MongoDB Atlas einrichten (einmalig)

1. Auf <https://cloud.mongodb.com> anmelden. Du kannst **das gleiche Cluster wie bei BookShelf** verwenden – die Daten landen in einer **eigenen Datenbank** (`DB_NAME=uniplaner`). Du musst **keine** DB von Hand anlegen: MongoDB erstellt Datenbank & Collections automatisch beim ersten Schreiben.
2. Falls neues Cluster: *Build a Database* → **M0 Free** → Region Frankfurt → *Create*.
3. **Database Access** → *Add New Database User*: Benutzername + Passwort (merken, keine Sonderzeichen wie `@ : /` oder URL-encoden). Rolle: *Read and write to any database*.
4. **Network Access** → *Add IP Address* → **Allow access from anywhere** (`0.0.0.0/0`) – Render hat keine festen IPs.
5. **Database → Connect → Drivers → Python** → Connection-String kopieren, z. B.
   `mongodb+srv://USER:PASSWORT@cluster0.xxxxx.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0`
   → das ist dein `MONGO_URL`.

## 2. Google-Login (eigenes Google-Projekt)

1. <https://console.cloud.google.com> → Projekt (z. B. das von BookShelf) → **APIs & Dienste → Anmeldedaten**.
2. *+ Anmeldedaten erstellen → OAuth-Client-ID → Webanwendung*. Du kannst **die vorhandene BookShelf-Client-ID wiederverwenden** und nur die neuen Origins hinzufügen, oder einen neuen Client anlegen.
3. **Autorisierte JavaScript-Quellen** (alle eintragen, ohne Pfad, ohne Slash am Ende):
   - `https://uniplaner-web.onrender.com` (deine Render-Frontend-URL)
   - `http://localhost:3000` (lokal)
   - ggf. eigene Domain
4. **Autorisierte Weiterleitungs-URIs**: nicht nötig (ID-Token-Flow / Google-Button im Frontend).
5. Falls der OAuth-Zustimmungsbildschirm noch „Testing“ ist: deine Gmail-Adresse unter *Testnutzer* eintragen oder *In Produktion veröffentlichen*.
6. Die **Client-ID** (`xxxx.apps.googleusercontent.com`) → `GOOGLE_CLIENT_ID` im Backend. **Kein Client-Secret nötig.**

## 3. Push-Benachrichtigungen (VAPID-Schlüssel)

Einmal lokal erzeugen (Python mit `pip install py-vapid`):

```bash
python -c "from py_vapid import Vapid01; from cryptography.hazmat.primitives import serialization; import base64; v=Vapid01(); v.generate_keys(); b=lambda x: base64.urlsafe_b64encode(x).decode().rstrip('='); print('VAPID_PRIVATE_KEY=', b(v.private_key.private_numbers().private_value.to_bytes(32,'big'))); print('VAPID_PUBLIC_KEY=', b(v.public_key.public_bytes(serialization.Encoding.X962, serialization.PublicFormat.UncompressedPoint)))"
```

Beide Werte als Umgebungsvariablen ins Backend, dazu `VAPID_CLAIMS_EMAIL=deine@mail.de`. Ohne Keys läuft alles – nur Push ist dann aus.
**iPhone/iPad:** Push geht nur, wenn die Seite über *Teilen → Zum Home-Bildschirm* installiert wurde (iOS 16.4+). Android/Chrome/Edge: direkt im Browser.

## 4. Render: Backend als **Web Service**, Frontend als **Static Site**

Repo auf GitHub pushen. Dann in Render entweder **Blueprint** (*New → Blueprint*, Repo wählen → liest `render.yaml`, fragt die `sync: false`-Variablen ab) **oder** von Hand:

### 4a. Backend → *New → Web Service*
| Feld | Wert |
| --- | --- |
| Repository | dein Repo |
| Root Directory | `backend` |
| Runtime | Python 3 |
| Build Command | `pip install -r requirements.txt` |
| Start Command | `uvicorn server:app --host 0.0.0.0 --port $PORT` |
| Health Check Path | `/api/health` |
| Instance Type | Free |

**Environment Variables (Backend):**

| Key | Wert |
| --- | --- |
| `MONGO_URL` | Connection-String aus Schritt 1 |
| `DB_NAME` | `uniplaner` |
| `CORS_ORIGINS` | `https://uniplaner-web.onrender.com` (exakte Frontend-URL, mehrere mit Komma) |
| `KEEP_ALIVE_URL` | `https://uniplaner-api.onrender.com` (die **eigene** Backend-URL; verhindert Einschlafen) |
| `GOOGLE_CLIENT_ID` | aus Schritt 2 (optional) |
| `VAPID_PUBLIC_KEY` / `VAPID_PRIVATE_KEY` / `VAPID_CLAIMS_EMAIL` | aus Schritt 3 (optional) |
| `PYTHON_VERSION` | `3.11.9` |

Nach dem Deploy: `https://uniplaner-api.onrender.com/api/health` muss `{"status":"ok"}` liefern.

### 4b. Frontend → *New → Static Site*
| Feld | Wert |
| --- | --- |
| Root Directory | `frontend` |
| Build Command | `yarn install --frozen-lockfile && yarn build` |
| Publish Directory | `build` |
| **Redirects/Rewrites** | Source `/*` → Destination `/index.html` → Action **Rewrite** (sonst 404 bei Reload auf `/todos`) |

**Environment Variables (Frontend):**

| Key | Wert |
| --- | --- |
| `REACT_APP_BACKEND_URL` | `https://uniplaner-api.onrender.com` (**ohne** `/api`, ohne Slash am Ende) |
| `DISABLE_EMERGENT_OVERLAY` | `true` |
| `NODE_VERSION` | `20.18.0` |

> Reihenfolge: zuerst Backend deployen (URL merken) → Frontend mit dieser URL bauen → dann `CORS_ORIGINS` im Backend auf die Frontend-URL setzen → Google-Origins ergänzen. Eine Änderung von `REACT_APP_BACKEND_URL` erfordert einen **neuen Frontend-Build** (Manual Deploy → Clear build cache & deploy).

### Lokal starten
```bash
cd backend && pip install -r requirements.txt && uvicorn server:app --port 8001 --reload
cd frontend && yarn install && yarn start
```
`backend/.env`: `MONGO_URL`, `DB_NAME`, `CORS_ORIGINS="*"`, optional `GOOGLE_CLIENT_ID`, VAPID-Keys. `frontend/.env`: `REACT_APP_BACKEND_URL=http://localhost:8001`.

## Architektur

```
backend/
  server.py            App, CORS, Indizes, Keep-Alive, Reminder-Loop
  database.py          Mongo-Verbindung (MONGO_URL, DB_NAME)
  auth_utils.py        Passwort-Hash, Sessions, Cookie/Bearer
  models.py            Pydantic-Modelle
  routers/auth.py      register / login / google / session / logout
  routers/settings.py  Semester, Links, Kategorien, Rollover, Kalenderzeiten
  routers/subjects.py  Fächer + Wochenwerte (/subjects/week/{montag})
  routers/events.py    Termin-Serien, Overrides, /events/range (expandiert Vorkommen)
  routers/todos.py     To-dos, Sammelstelle, Dailies, Rollover
  routers/planner.py   Tages-Plan-Texte
  routers/push.py      Web-Push-Subscriptions, Erinnerungs-Loop (30 s)
frontend/src/
  context/             Auth, Theme
  hooks/useData.js     alle React-Query-Hooks
  hooks/usePushNotifications.js
  components/ios/      Group, Form, SwipeRow, Sheet (vaul)
  components/todos/    TodoItem, TodoSheet, DayPager
  components/uni/      SubjectRow, SubjectSheet
  components/calendar/ WeekGrid, EventSheet, OccurrenceSheet
  pages/               Today, Uni, Calendar, Todos, Planner, Settings, Login
public/sw.js           Service Worker (Push)
```

### API (Auszug)
- `GET /api/subjects/week/{YYYY-MM-DD}` – Fächer inkl. Wochenwerte; `PUT /api/subjects/{id}/week/{montag}` (Teil-Update)
- `GET /api/events/range?start&end` – alle Vorkommen inkl. Overrides; `PUT/DELETE /api/events/{id}/override/{datum}`
- `GET /api/todos?start&end&today` – `{items, inbox, dailies}`; führt Rollover aus
- `POST /api/todos/{id}/toggle-daily/{datum}`
- `GET/PUT /api/planner`, `GET/PUT /api/settings`, `POST /api/push/subscribe|unsubscribe|test`
