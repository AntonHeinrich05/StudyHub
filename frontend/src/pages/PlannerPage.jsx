import { useEffect, useMemo, useRef, useState } from "react";
import { Pencil } from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { useDayNotes, useOccurrences, useSetDayNote, useTodos } from "@/hooks/useData";
import { addDays, diffDays, fmtShort, fromISO, relativeLabel, todayISO, WEEKDAYS, weekdayIndex } from "@/lib/dates";
import { cn } from "@/lib/utils";

const PAST = 7, FUTURE = 60;

function DayRow({ iso, note, todos, lectures, onSave, active, onFocus }) {
  const [text, setText] = useState(note);
  const [editing, setEditing] = useState(false);
  useEffect(() => setText(note), [note]);
  const today = todayISO();
  const d = fromISO(iso);
  const weekend = weekdayIndex(iso) >= 5;
  const open = todos.filter((t) => !t.done).length;
  return (
    <div className={cn("flex min-h-[72px] items-center gap-3 border-b border-line px-3 py-2 transition-colors", active && "bg-surface2/70", iso === today && "border-l-4 border-l-tint")} data-testid={`planner-day-${iso}`} onClick={onFocus}>
      <div className={cn("flex w-14 shrink-0 flex-col items-center", weekend ? "text-fg2" : "text-fg")}>
        <span className="text-[11px] font-bold uppercase tracking-wider">{WEEKDAYS[weekdayIndex(iso)]}</span>
        <span className={cn("font-display text-2xl font-extrabold leading-none", iso === today && "text-tint")}>{d.getDate()}</span>
        <span className="text-[10px] text-fg3">{fmtShort(iso).split(" ")[1]}</span>
      </div>
      <div className="min-w-0 flex-1">
        {editing ? (
          <input autoFocus value={text} onChange={(e) => setText(e.target.value)} onBlur={() => { setEditing(false); if (text !== note) onSave(text); }} onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
            placeholder="Was passiert an dem Tag? z. B. Küche bauen" className="w-full rounded-lg bg-surface px-2.5 py-1.5 text-[16px] outline-none ring-2 ring-tint/60 placeholder:text-fg3" data-testid={`planner-input-${iso}`} />
        ) : (
          <button type="button" onClick={() => setEditing(true)} className="flex w-full items-center gap-2 text-left" data-testid={`planner-label-${iso}`}>
            <span className={cn("truncate text-[16px] font-medium", !note && "text-fg3")}>{note || (iso === today ? "Heute – tippen zum Planen" : "Tippen zum Planen…")}</span>
            <Pencil size={12} className="shrink-0 text-fg3" />
          </button>
        )}
        <div className="mt-1 flex flex-wrap gap-1.5 text-[11px]">
          {lectures.length > 0 && <span className="rounded-full bg-tint/15 px-2 py-0.5 font-medium text-tint">{lectures.length} Uni</span>}
          {open > 0 && <span className="rounded-full bg-warn/20 px-2 py-0.5 font-medium text-warn">{open} To-do{open > 1 ? "s" : ""}</span>}
          {lectures.slice(0, 2).map((l) => <span key={l.event_id} className="truncate text-fg3">{l.start} {l.title}</span>)}
        </div>
      </div>
      {Math.abs(diffDays(today, iso)) <= 1 && <span className="shrink-0 text-xs font-medium text-tint">{relativeLabel(iso)}</span>}
    </div>
  );
}

export default function PlannerPage() {
  const today = todayISO();
  const range = useMemo(() => ({ start: addDays(today, -PAST), end: addDays(today, FUTURE) }), [today]);
  const days = useMemo(() => Array.from({ length: PAST + FUTURE + 1 }, (_, i) => addDays(today, i - PAST)), [today]);
  const { data: notes = [] } = useDayNotes(range.start, range.end);
  const { data: bundle } = useTodos(range.start, range.end);
  const { data: occA = [] } = useOccurrences(range.start, addDays(range.start, 60));
  const { data: occB = [] } = useOccurrences(addDays(range.start, 61), range.end);
  const setNote = useSetDayNote();
  const [active, setActive] = useState(today);
  const ref = useRef(null);
  const noteMap = Object.fromEntries(notes.map((n) => [n.date, n.text]));
  const occ = [...occA, ...occB];

  useEffect(() => { const el = ref.current?.querySelector(`[data-testid="planner-day-${today}"]`); el?.scrollIntoView({ block: "start" }); }, [today]);

  return (
    <div data-testid="planner-page">
      <PageHeader title="Planer" subtitle="Tag für Tag: Was mache ich wann? Scrollen wie beim Rad." />
      <div ref={ref} className="wheel anim-in max-h-[calc(var(--app-height)-220px)] overflow-y-auto rounded-2xl bg-surface" data-testid="planner-wheel">
        {days.map((iso) => (
          <DayRow key={iso} iso={iso} note={noteMap[iso] || ""} active={active === iso} onFocus={() => setActive(iso)}
            todos={(bundle?.items || []).filter((t) => t.date === iso)} lectures={occ.filter((o) => o.date === iso && o.status !== "cancelled")}
            onSave={(text) => setNote.mutate({ date: iso, text })} />
        ))}
      </div>
    </div>
  );
}
