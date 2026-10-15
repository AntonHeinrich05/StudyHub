# Uniplaner – PRD

## Original Problem Statement (Kurzfassung)
Uniplaner-Web-App (wie BookShelf aufgebaut: React + FastAPI + MongoDB, Render-Hosting, gleiche Anmeldung mit E-Mail/Passwort + Google, Dark/Light, iOS-artige Bedienung, Keep-Alive-Ping) für einen OVGU-Studenten:
- Wochentabelle aller Fächer: Übung (Prozent oder x/y Aufgaben, pro Fach wählbar), Nacharbeiten V1/V2…, Aufgaben-Checkliste, Notiz; Fächer beliebig, mit E-Learning-Link; alles editier-/löschbar
- Uni-Kalender: Vorlesungen wöchentlich / alle 2 Wochen, pro Termin bearbeitbar (fällt aus, online, Zeit/Raum)
- Schnellzugriff-Links (webmail.ovgu.de etc., selbst konfigurierbar)
- To-dos heute/morgen; Tages-Pager (links Vergangenheit, rechts Zukunft, heute vorne); Sammelstelle für ungeplante To-dos → Tag + Uhrzeit festlegen; Prioritäten grün/gelb/rot; eigene Kategorien; Dailies; unerledigte To-dos rutschen auf morgen; Erinnerungen/Benachrichtigungen (auch bei geschlossener App); Übungen als To-do übernehmen
- Wochen-/Tagesübersicht „Rad“ (Mo Di Mi …) mit Tageslabel („Küche bauen“)
- Semesterstart einstellbar (Woche 0/1); detaillierte Render/Mongo/Google-Anleitung (README)

## User Persona
Student (OVGU Magdeburg), nutzt die App als PWA auf Android/iOS und am Laptop; will „nichts vergessen“, Woche abhaken, Leben strukturieren.

## Architektur
- Backend FastAPI (`/api/*`), Motor/MongoDB, Session-Tokens (Cookie + Bearer), bcrypt, Google-ID-Token-Verify, Web-Push (pywebpush/VAPID), Keep-Alive-Loop, Reminder-Loop (30 s)
- Frontend React 19 + Tailwind + React Query + vaul Sheets + lucide; Manrope/Figtree; CSS-Variablen Dark/Light; PWA-Manifest + Service Worker
- Collections: users, user_sessions, auth_attempts, settings, subjects, subject_weeks, events, event_overrides, todos, day_notes, push_subscriptions

## Core Requirements (statisch)
Siehe Problem Statement; alles muss editierbar/löschbar sein, mobil sauber bedienbar, Deutsch.

## Implementiert (15.10.2026)
- Auth: Register/Login/Logout/Session, Rate-Limit, Google-Button (GIS, eigene Client-ID; in Preview nicht konfiguriert)
- Settings: Semesterstart, Woche 0/1, Kalenderzeiten, Rollover an/aus, Kategorien, Quick-Links, Theme
- Uni-Wochentabelle (Desktop-Tabelle / Mobile-Karten), Wochenwechsel, pro Woche eigene Werte, Übung % oder x/y, V1–Vn, Checkliste, Notiz, E-Learning-Link, „Als To-do“
- Kalender: Serien (weekly/biweekly/once), Overrides (fällt aus/online/geändert), Tag-/Wochenansicht, Jetzt-Linie
- To-dos: Tages-Pager, Sammelstelle, Prioritäten, Kategorien, Fach, Dailies, Rollover, Erinnerungen (Push), Swipe „Morgen“/„Löschen“
- Planer: Scroll-Liste mit Tageslabels + Uni/To-do-Chips
- Heute-Dashboard, PWA, Push (Service Worker + VAPID), Keep-Alive, render.yaml, README mit Setup-Anleitung
- Tests: iteration_1 – Backend 22/22, Frontend alle Flows OK

## Backlog (priorisiert)
- P1: Drag & Drop/Sortierung von To-dos; Erinnerung für Vorlesungen (x Min vorher); Wochen-Statistik (Fortschritt über Semester); Fächer sortieren
- P1: Tages-To-dos aus Kalender-Lücken planen (Zeitblöcke im Kalender anzeigen)
- P2: Passwort vergessen (E-Mail), Export/Backup, Notizen pro Vorlesung (PDF-Link „PDF speichern“ aus Skizze), Prüfungstermine/Countdown, Offline-Cache

## Nächste Schritte
1. Nutzer: GOOGLE_CLIENT_ID + Mongo + Render gemäß README einrichten
2. Feedback zu Tabelle/Kalender-Größe auf echtem Handy
