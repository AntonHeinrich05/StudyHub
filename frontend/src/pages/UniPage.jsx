import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, Plus, Settings2 } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { PageHeader, IconButton } from "@/components/layout/PageHeader";
import { EmptyRow } from "@/components/ios/Group";
import { SubjectRow } from "@/components/uni/SubjectRow";
import { SubjectSheet } from "@/components/uni/SubjectSheet";
import { TodoSheet } from "@/components/todos/TodoSheet";
import { useSettings, useSubjectsWeek, useUpdateSubjectWeek } from "@/hooks/useData";
import { addDays, fmtRange, mondayOf, semesterWeek, todayISO } from "@/lib/dates";

const HEAD = ["Fach", "Übung", "Nacharbeiten", "Aufgaben", "Notiz"];

export default function UniPage() {
  const navigate = useNavigate();
  const thisMonday = mondayOf(todayISO());
  const [monday, setMonday] = useState(thisMonday);
  const { data: settings } = useSettings();
  const { data: subjects, isLoading } = useSubjectsWeek(monday);
  const updateWeek = useUpdateSubjectWeek(monday);
  const [sheet, setSheet] = useState({ open: false, subject: null });
  const [todoSheet, setTodoSheet] = useState({ open: false, defaults: null });
  const weekNo = semesterWeek(monday, settings);

  const summary = useMemo(() => {
    if (!subjects?.length) return null;
    const lectures = subjects.flatMap((s) => s.week.lectures_done);
    const tasks = subjects.flatMap((s) => s.week.tasks);
    const ex = subjects.filter((s) => (s.exercise_mode === "count" ? s.week.exercise_value >= s.exercise_total : s.week.exercise_value >= 100)).length;
    return `${ex}/${subjects.length} Übungen · ${lectures.filter(Boolean).length}/${lectures.length} Vorlesungen · ${tasks.filter((t) => t.done).length}/${tasks.length} Aufgaben`;
  }, [subjects]);

  return (
    <div data-testid="uni-page">
      <PageHeader title="Uni Aufgaben" subtitle={summary || "Trage deine Fächer ein und hake die Woche ab."}
        right={<><IconButton onClick={() => navigate("/settings")} aria-label="Einstellungen" data-testid="uni-settings"><Settings2 size={18} /></IconButton><IconButton onClick={() => setSheet({ open: true, subject: null })} aria-label="Neues Fach" data-testid="subject-add" className="bg-fg text-canvas"><Plus size={20} /></IconButton></>} />

      <div className="mb-4 flex items-center justify-between rounded-2xl bg-surface px-2 py-2" data-testid="week-selector">
        <button type="button" onClick={() => setMonday(addDays(monday, -7))} className="grid h-10 w-10 place-items-center rounded-full text-fg2 active:scale-90" aria-label="Vorherige Woche" data-testid="week-prev"><ChevronLeft size={20} /></button>
        <button type="button" onClick={() => setMonday(thisMonday)} className="text-center" data-testid="week-label">
          <p className="font-display text-lg font-bold leading-tight">{weekNo !== null ? `Woche ${weekNo}` : "Woche"}{monday === thisMonday && <span className="ml-2 rounded-full bg-tint/15 px-2 py-0.5 text-xs font-semibold text-tint">aktuell</span>}</p>
          <p className="text-xs text-fg2">{fmtRange(monday)}{weekNo === null && " · Semesterstart in den Einstellungen setzen"}</p>
        </button>
        <button type="button" onClick={() => setMonday(addDays(monday, 7))} className="grid h-10 w-10 place-items-center rounded-full text-fg2 active:scale-90" aria-label="Nächste Woche" data-testid="week-next"><ChevronRight size={20} /></button>
      </div>

      <div className="anim-in overflow-hidden rounded-2xl bg-surface" data-testid="subject-table">
        <div className="hidden grid-cols-[minmax(150px,1.1fr)_minmax(150px,1fr)_minmax(110px,0.9fr)_minmax(180px,1.4fr)_minmax(160px,1.2fr)] gap-5 border-b border-line px-4 py-2.5 md:grid">
          {HEAD.map((h) => <p key={h} className="text-[11px] font-bold uppercase tracking-[0.16em] text-fg3">{h}</p>)}
        </div>
        {isLoading && <div className="skeleton h-32" />}
        {subjects?.map((s) => (
          <SubjectRow key={s.id} subject={s} onEdit={() => setSheet({ open: true, subject: s })}
            onChange={(patch) => updateWeek.mutate({ subjectId: s.id, ...patch })}
            onMakeTodo={() => setTodoSheet({ open: true, defaults: { title: `${s.short || s.name}: Übung`, subject_id: s.id, priority: "medium" } })} />
        ))}
        {subjects && subjects.length === 0 && <EmptyRow text="Noch keine Fächer. Tippe oben auf + um dein erstes Fach anzulegen." testId="subjects-empty" />}
      </div>

      <SubjectSheet open={sheet.open} onOpenChange={(o) => setSheet((s) => ({ ...s, open: o }))} subject={sheet.subject} />
      <TodoSheet open={todoSheet.open} onOpenChange={(o) => setTodoSheet((s) => ({ ...s, open: o }))} todo={null} defaults={todoSheet.defaults} />
    </div>
  );
}
