import { useEffect, useState } from "react";
import { Check, ExternalLink, ListPlus, Minus, Pencil, Plus, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";

const Cell = ({ label, children, className }) => (
  <div className={cn("min-w-0", className)}>
    <p className="mb-1.5 text-[11px] font-bold uppercase tracking-[0.16em] text-fg3 md:hidden">{label}</p>
    {children}
  </div>
);

/** One subject row of the weekly table: Fach | Übung | Nacharbeiten | Aufgaben | Notiz */
export function SubjectRow({ subject, onChange, onEdit, onMakeTodo }) {
  const w = subject.week;
  const [note, setNote] = useState(w.note || "");
  const [task, setTask] = useState("");
  useEffect(() => setNote(w.note || ""), [w.note]);

  const isCount = subject.exercise_mode === "count";
  const total = subject.exercise_total || 4;
  const value = w.exercise_value || 0;
  const pct = isCount ? Math.round((Math.min(value, total) / total) * 100) : value;
  const setExercise = (v) => onChange({ exercise_value: Math.max(0, Math.min(isCount ? total : 100, v)) });
  const toggleLecture = (i) => onChange({ lectures_done: w.lectures_done.map((d, j) => (j === i ? !d : d)) });
  const addTask = () => { if (!task.trim()) return; onChange({ tasks: [...w.tasks, { id: `chk_${Date.now()}`, text: task.trim(), done: false }] }); setTask(""); };
  const toggleTask = (id) => onChange({ tasks: w.tasks.map((t) => (t.id === id ? { ...t, done: !t.done } : t)) });
  const removeTask = (id) => onChange({ tasks: w.tasks.filter((t) => t.id !== id) });
  const allDone = pct >= 100 && w.lectures_done.every(Boolean) && w.tasks.every((t) => t.done);

  return (
    <div className={cn("grid gap-4 border-b border-line p-4 last:border-b-0 md:grid-cols-[minmax(150px,1.1fr)_minmax(150px,1fr)_minmax(110px,0.9fr)_minmax(180px,1.4fr)_minmax(160px,1.2fr)] md:gap-5", allDone && "bg-ok/5")} data-testid={`subject-row-${subject.id}`}>
      <Cell label="Fach">
        <div className="flex items-start gap-2.5">
          <span className="mt-1 h-3 w-3 shrink-0 rounded-full" style={{ background: subject.color }} />
          <div className="min-w-0 flex-1">
            <button type="button" onClick={onEdit} className="flex items-center gap-1.5 text-left font-display text-[17px] font-bold leading-tight" data-testid={`subject-name-${subject.id}`}>{subject.name}<Pencil size={12} className="shrink-0 text-fg3" /></button>
            <div className="mt-1 flex flex-wrap gap-2 text-xs">
              {subject.elearning_url && <a href={subject.elearning_url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-tint" data-testid={`subject-elearning-${subject.id}`}><ExternalLink size={12} />E-Learning</a>}
              <button type="button" onClick={onMakeTodo} className="flex items-center gap-1 text-fg2 hover:text-fg" data-testid={`subject-todo-${subject.id}`}><ListPlus size={12} />Als To-do</button>
            </div>
            {subject.notes && <p className="mt-1 line-clamp-2 text-xs text-fg3">{subject.notes}</p>}
          </div>
        </div>
      </Cell>

      <Cell label="Übung">
        <div className="flex items-center gap-2">
          <div className="h-2 flex-1 overflow-hidden rounded-full bg-surface2"><div className="h-full rounded-full transition-[width] duration-300" style={{ width: `${pct}%`, background: pct >= 100 ? "#30D158" : subject.color }} /></div>
          <span className="tabular w-12 text-right text-sm font-semibold" data-testid={`subject-exercise-value-${subject.id}`}>{isCount ? `${value}/${total}` : `${pct}%`}</span>
        </div>
        <div className="mt-2 flex items-center gap-1.5">
          {isCount ? <>
            <button type="button" onClick={() => setExercise(value - 1)} className="grid h-8 w-8 place-items-center rounded-full bg-surface2 active:scale-90" aria-label="Weniger" data-testid={`subject-exercise-dec-${subject.id}`}><Minus size={14} /></button>
            <button type="button" onClick={() => setExercise(value + 1)} className="grid h-8 w-8 place-items-center rounded-full bg-surface2 active:scale-90" aria-label="Mehr" data-testid={`subject-exercise-inc-${subject.id}`}><Plus size={14} /></button>
          </> : <input type="range" min={0} max={100} step={5} value={value} onChange={(e) => setExercise(Number(e.target.value))} className="h-8 w-full" data-testid={`subject-exercise-slider-${subject.id}`} />}
          {!isCount && <button type="button" onClick={() => setExercise(100)} className="rounded-full bg-surface2 px-2 py-1 text-xs active:scale-95" data-testid={`subject-exercise-done-${subject.id}`}>100</button>}
        </div>
      </Cell>

      <Cell label="Nacharbeiten">
        <div className="flex flex-wrap gap-1.5">
          {w.lectures_done.map((done, i) => (
            <button key={i} type="button" onClick={() => toggleLecture(i)} data-testid={`subject-lecture-${subject.id}-${i}`}
              className={cn("flex h-9 min-w-[44px] items-center justify-center gap-1 rounded-xl px-2 text-sm font-semibold transition-colors active:scale-95", done ? "bg-ok text-black" : "bg-surface2 text-fg2")}>
              {done && <Check size={14} strokeWidth={3} />}V{i + 1}
            </button>
          ))}
          {w.lectures_done.length === 0 && <span className="text-xs text-fg3">–</span>}
        </div>
      </Cell>

      <Cell label="Aufgaben">
        <ul className="space-y-1">
          {w.tasks.map((t) => (
            <li key={t.id} className="group flex items-center gap-2" data-testid={`subject-task-${t.id}`}>
              <button type="button" onClick={() => toggleTask(t.id)} className={cn("grid h-5 w-5 shrink-0 place-items-center rounded-md border-2 transition-colors", t.done ? "border-ok bg-ok text-black" : "border-fg3")} aria-label="Aufgabe abhaken" data-testid={`subject-task-toggle-${t.id}`}>{t.done && <Check size={12} strokeWidth={3} />}</button>
              <span className={cn("min-w-0 flex-1 truncate text-sm", t.done && "text-fg3 line-through")}>{t.text}</span>
              <button type="button" onClick={() => removeTask(t.id)} className="text-fg3 hover:text-danger" aria-label="Aufgabe löschen" data-testid={`subject-task-remove-${t.id}`}><Trash2 size={13} /></button>
            </li>
          ))}
        </ul>
        <form onSubmit={(e) => { e.preventDefault(); addTask(); }} className="mt-1.5 flex items-center gap-2">
          <input value={task} onChange={(e) => setTask(e.target.value)} placeholder="Aufgabe hinzufügen…" className="min-w-0 flex-1 rounded-lg bg-surface2 px-2.5 py-1.5 text-sm outline-none placeholder:text-fg3" data-testid={`subject-task-input-${subject.id}`} />
          <button type="submit" className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-surface2 text-tint active:scale-90" aria-label="Hinzufügen" data-testid={`subject-task-add-${subject.id}`}><Plus size={15} /></button>
        </form>
      </Cell>

      <Cell label="Notiz">
        <textarea value={note} onChange={(e) => setNote(e.target.value)} onBlur={() => note !== (w.note || "") && onChange({ note })} rows={3} placeholder="Notiz für diese Woche…"
          className="w-full resize-none rounded-lg bg-surface2 px-2.5 py-2 text-sm outline-none placeholder:text-fg3" data-testid={`subject-note-${subject.id}`} />
      </Cell>
    </div>
  );
}
