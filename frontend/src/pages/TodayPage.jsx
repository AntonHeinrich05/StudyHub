import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowRight, ExternalLink, Inbox, Plus, Settings2 } from "lucide-react";
import { PageHeader, IconButton } from "@/components/layout/PageHeader";
import { Group, EmptyRow, Row } from "@/components/ios/Group";
import { TodoItem } from "@/components/todos/TodoItem";
import { TodoSheet } from "@/components/todos/TodoSheet";
import { useAuth } from "@/context/AuthContext";
import { useDayNotes, useOccurrences, useSettings, useSubjects, useSubjectsWeek, useTodos } from "@/hooks/useData";
import { addDays, fmtLong, mondayOf, semesterWeek, todayISO } from "@/lib/dates";
import { cn } from "@/lib/utils";

function LectureRow({ o, subjects }) {
  const color = o.color || subjects.find((s) => s.id === o.subject_id)?.color || "#0A84FF";
  return (
    <div className={cn("flex items-center gap-3 border-b border-line px-4 py-2.5 last:border-b-0", o.status === "cancelled" && "opacity-50")} data-testid={`today-lecture-${o.event_id}`}>
      <span className="h-10 w-1 shrink-0 rounded-full" style={{ background: color }} />
      <div className="min-w-0 flex-1">
        <p className={cn("truncate text-[16px] font-medium", o.status === "cancelled" && "line-through")}>{o.title}</p>
        <p className="text-xs text-fg2">{o.start}–{o.end}{o.room && !o.mode?.includes("online") ? ` · ${o.room}` : ""}{o.mode === "online" ? " · Online" : ""}{o.status === "cancelled" ? " · fällt aus" : ""}</p>
      </div>
    </div>
  );
}

export default function TodayPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const today = todayISO();
  const tomorrow = addDays(today, 1);
  const { data: settings } = useSettings();
  const { data: subjects = [] } = useSubjects();
  const { data: bundle } = useTodos(today, tomorrow);
  const { data: occ = [] } = useOccurrences(today, tomorrow);
  const { data: notes = [] } = useDayNotes(today, tomorrow);
  const monday = mondayOf(today);
  const { data: week = [] } = useSubjectsWeek(monday);
  const [sheet, setSheet] = useState({ open: false, todo: null, defaults: null });

  const openWeek = useMemo(() => week.filter((s) => (s.exercise_mode === "count" ? s.week.exercise_value < s.exercise_total : s.week.exercise_value < 100) || s.week.lectures_done.some((d) => !d)), [week]);
  const list = (iso) => (bundle?.items || []).filter((t) => t.date === iso);
  const dailies = bundle?.dailies || [];
  const weekNo = semesterWeek(monday, settings);
  const hour = new Date().getHours();
  const greeting = hour < 11 ? "Guten Morgen" : hour < 18 ? "Hallo" : "Guten Abend";
  const noteFor = (iso) => notes.find((n) => n.date === iso)?.text;

  return (
    <div data-testid="today-page">
      <PageHeader title={`${greeting}, ${user?.name?.split(" ")[0] || ""}`} subtitle={`${fmtLong(today)}${weekNo !== null ? ` · Woche ${weekNo}` : ""}`}
        right={<><IconButton onClick={() => navigate("/settings")} aria-label="Einstellungen" data-testid="today-settings"><Settings2 size={18} /></IconButton><IconButton className="bg-fg text-canvas" onClick={() => setSheet({ open: true, todo: null, defaults: { date: today } })} aria-label="Neues To-do" data-testid="today-add"><Plus size={20} /></IconButton></>} />

      {settings?.quick_links?.length > 0 && (
        <div className="no-scrollbar -mx-4 mb-6 flex gap-2 overflow-x-auto px-4 sm:-mx-6 sm:px-6" data-testid="quick-links">
          {settings.quick_links.map((l) => (
            <a key={l.id} href={l.url} target="_blank" rel="noopener noreferrer" className="flex shrink-0 items-center gap-1.5 rounded-full bg-surface px-3.5 py-2 text-sm font-medium transition-transform active:scale-95" data-testid={`quick-link-${l.id}`}><ExternalLink size={13} className="text-tint" />{l.label}</a>
          ))}
          {subjects.filter((s) => s.elearning_url).map((s) => (
            <a key={s.id} href={s.elearning_url} target="_blank" rel="noopener noreferrer" className="flex shrink-0 items-center gap-1.5 rounded-full bg-surface px-3.5 py-2 text-sm font-medium transition-transform active:scale-95" data-testid={`quick-link-subject-${s.id}`}><span className="h-2 w-2 rounded-full" style={{ background: s.color }} />{s.short || s.name}</a>
          ))}
        </div>
      )}

      <div className="grid gap-x-6 md:grid-cols-2">
        <div>
          <Group title="Heute" testId="today-todos" action={<Link to="/todos" className="text-sm text-tint" data-testid="today-all-todos">Alle</Link>}>
            {noteFor(today) && <p className="border-b border-line px-4 py-2 text-sm font-medium text-tint" data-testid="today-plan-note">Plan: {noteFor(today)}</p>}
            {list(today).map((t) => <TodoItem key={t.id} todo={t} date={today} onOpen={(todo) => setSheet({ open: true, todo, defaults: null })} />)}
            {dailies.map((t) => <TodoItem key={t.id} todo={t} date={today} onOpen={(todo) => setSheet({ open: true, todo, defaults: null })} compact />)}
            {list(today).length + dailies.length === 0 && <EmptyRow text="Heute ist nichts geplant." testId="today-empty" />}
          </Group>
          <Group title="Morgen" testId="tomorrow-todos" action={<button type="button" onClick={() => setSheet({ open: true, todo: null, defaults: { date: tomorrow } })} className="grid h-9 w-9 place-items-center rounded-full text-tint" aria-label="To-do für morgen" data-testid="tomorrow-add"><Plus size={20} /></button>}>
            {noteFor(tomorrow) && <p className="border-b border-line px-4 py-2 text-sm font-medium text-tint">Plan: {noteFor(tomorrow)}</p>}
            {list(tomorrow).map((t) => <TodoItem key={t.id} todo={t} date={tomorrow} onOpen={(todo) => setSheet({ open: true, todo, defaults: null })} />)}
            {list(tomorrow).length === 0 && <EmptyRow text="Morgen ist noch frei – plane einen Tag voraus." testId="tomorrow-empty" />}
          </Group>
        </div>
        <div>
          <Group title="Vorlesungen heute" testId="today-lectures" action={<Link to="/calendar" className="text-sm text-tint" data-testid="today-calendar">Kalender</Link>}>
            {occ.filter((o) => o.date === today).map((o) => <LectureRow key={`${o.event_id}${o.date}`} o={o} subjects={subjects} />)}
            {occ.filter((o) => o.date === today).length === 0 && <EmptyRow text="Keine Vorlesungen heute." testId="today-lectures-empty" />}
          </Group>
          <Group title="Diese Woche offen" testId="today-uni-open" action={<Link to="/uni" className="text-sm text-tint" data-testid="today-uni">Uni</Link>}>
            {openWeek.slice(0, 6).map((s) => {
              const pct = s.exercise_mode === "count" ? Math.round((s.week.exercise_value / s.exercise_total) * 100) : s.week.exercise_value;
              const openLectures = s.week.lectures_done.map((d, i) => (!d ? `V${i + 1}` : null)).filter(Boolean);
              return (
                <Row key={s.id} onClick={() => navigate("/uni")} testId={`today-subject-${s.id}`}>
                  <span className="h-3 w-3 shrink-0 rounded-full" style={{ background: s.color }} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[16px]">{s.name}</span>
                    <span className="block text-xs text-fg2">Übung {pct}%{openLectures.length ? ` · nacharbeiten: ${openLectures.join(", ")}` : ""}</span>
                  </span>
                </Row>
              );
            })}
            {openWeek.length === 0 && <EmptyRow text={week.length ? "Alles erledigt für diese Woche." : "Noch keine Fächer angelegt."} testId="today-uni-empty" />}
          </Group>
          {bundle?.inbox?.length > 0 && (
            <Row onClick={() => navigate("/todos")} icon={Inbox} testId="today-inbox" className="rounded-2xl bg-surface">
              <span className="flex-1 text-[16px]">{bundle.inbox.length} To-do{bundle.inbox.length > 1 ? "s" : ""} in der Sammelstelle</span><ArrowRight size={16} className="text-fg3" />
            </Row>
          )}
        </div>
      </div>
      <TodoSheet open={sheet.open} onOpenChange={(o) => setSheet((s) => ({ ...s, open: o }))} todo={sheet.todo} defaults={sheet.defaults} />
    </div>
  );
}
