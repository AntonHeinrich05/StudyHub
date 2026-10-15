import { ArrowRight, Bell, Check, Repeat, Trash2 } from "lucide-react";
import { SwipeRow } from "@/components/ios/SwipeRow";
import { priorityColor } from "@/lib/constants";
import { addDays } from "@/lib/dates";
import { useSettings, useSubjects, useTodoMutations } from "@/hooks/useData";
import { cn } from "@/lib/utils";

/** One to-do row. `date` is the day being viewed (needed for dailies). */
export function TodoItem({ todo, date, onOpen, compact = false }) {
  const { update, toggleDaily, remove } = useTodoMutations();
  const { data: settings } = useSettings();
  const { data: subjects = [] } = useSubjects();
  const isDaily = todo.repeat === "daily";
  const done = isDaily ? todo.completions?.includes(date) : todo.done;
  const color = priorityColor(todo.priority);
  const category = settings?.categories?.find((c) => c.id === todo.category_id);
  const subject = subjects.find((s) => s.id === todo.subject_id);

  const toggle = () => (isDaily ? toggleDaily.mutate({ id: todo.id, date }) : update.mutate({ id: todo.id, done: !todo.done }));

  const actions = [
    !isDaily && { label: "Morgen", icon: ArrowRight, className: "bg-tint", testId: `todo-tomorrow-${todo.id}`, onClick: () => update.mutate({ id: todo.id, date: addDays(todo.date || date, 1) }) },
    { label: "Löschen", icon: Trash2, className: "bg-danger", testId: `todo-remove-${todo.id}`, onClick: () => remove.mutate(todo.id) },
  ].filter(Boolean);

  return (
    <SwipeRow actions={actions} testId={`todo-item-${todo.id}`}>
      <div className={cn("flex items-center gap-3 px-3", compact ? "min-h-[48px] py-1.5" : "min-h-[56px] py-2")}>
        <button type="button" onClick={toggle} aria-label={done ? "Als offen markieren" : "Als erledigt markieren"} data-testid={`todo-toggle-${todo.id}`}
          className="grid h-7 w-7 shrink-0 place-items-center rounded-full border-2 transition-all active:scale-90" style={{ borderColor: color, background: done ? color : "transparent" }}>
          {done && <Check size={16} strokeWidth={3} className="text-black" />}
        </button>
        <button type="button" onClick={() => onOpen?.(todo)} className="min-w-0 flex-1 text-left" data-testid={`todo-open-${todo.id}`}>
          <p className={cn("truncate text-[16px] leading-tight", done && "text-fg3 line-through")}>{todo.title}</p>
          <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-fg2">
            {todo.start && <span className="tabular">{todo.start}{todo.end ? `–${todo.end}` : ""}</span>}
            {isDaily && <span className="flex items-center gap-1"><Repeat size={11} />Daily</span>}
            {todo.reminder_at && <Bell size={11} />}
            {category && <span className="rounded-full px-1.5 py-px text-[11px] font-medium" style={{ background: `${category.color}33`, color: category.color }}>{category.name}</span>}
            {subject && <span className="rounded-full px-1.5 py-px text-[11px] font-medium" style={{ background: `${subject.color}33`, color: subject.color }}>{subject.short || subject.name}</span>}
            {todo.rolled_from && !done && <span className="text-warn">verschoben</span>}
          </div>
        </button>
      </div>
    </SwipeRow>
  );
}
