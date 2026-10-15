import { useEffect, useMemo, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { TodoItem } from "./TodoItem";
import { EmptyRow } from "@/components/ios/Group";
import { addDays, fmtShort, relativeLabel, todayISO, WEEKDAYS, weekdayIndex } from "@/lib/dates";
import { cn } from "@/lib/utils";

const PAST = 30, FUTURE = 60;

/** Horizontal snap pager of days: today first, swipe left = past, right = future. */
export function DayPager({ bundle, onOpen, onAdd, active, onActiveChange }) {
  const today = todayISO();
  const days = useMemo(() => Array.from({ length: PAST + FUTURE + 1 }, (_, i) => addDays(today, i - PAST)), [today]);
  const ref = useRef(null);
  const [internal, setInternal] = useState(today);
  const current = active ?? internal;
  const setCurrent = (d) => { setInternal(d); onActiveChange?.(d); };

  const scrollTo = (iso, smooth = true) => {
    const el = ref.current; if (!el) return;
    const idx = days.indexOf(iso); if (idx < 0) return;
    const child = el.children[idx]; if (!child) return;
    el.scrollTo({ left: child.offsetLeft, behavior: smooth ? "smooth" : "auto" });
  };
  useEffect(() => { scrollTo(current, false); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, []);

  const onScroll = () => {
    const el = ref.current; if (!el) return;
    clearTimeout(el._t);
    el._t = setTimeout(() => {
      const w = el.children[0]?.offsetWidth || el.clientWidth;
      const idx = Math.round(el.scrollLeft / w); const iso = days[idx];
      if (iso && iso !== current) setCurrent(iso);
    }, 80);
  };
  const go = (iso) => { setCurrent(iso); scrollTo(iso); };

  const byDate = useMemo(() => {
    const map = {};
    (bundle?.items || []).forEach((t) => { (map[t.date] ||= []).push(t); });
    return map;
  }, [bundle]);

  return (
    <div data-testid="day-pager">
      <div className="mb-3 flex items-center justify-between rounded-2xl bg-surface px-2 py-2">
        <button type="button" onClick={() => go(addDays(current, -1))} className="grid h-10 w-10 place-items-center rounded-full text-fg2 active:scale-90" aria-label="Vorheriger Tag" data-testid="day-prev"><ChevronLeft size={20} /></button>
        <button type="button" onClick={() => go(today)} className="text-center" data-testid="day-current">
          <p className="font-display text-lg font-bold leading-tight">{relativeLabel(current)}</p>
          <p className="text-xs text-fg2">{WEEKDAYS[weekdayIndex(current)]}, {fmtShort(current)}{current !== today && " · tippen für heute"}</p>
        </button>
        <button type="button" onClick={() => go(addDays(current, 1))} className="grid h-10 w-10 place-items-center rounded-full text-fg2 active:scale-90" aria-label="Nächster Tag" data-testid="day-next"><ChevronRight size={20} /></button>
      </div>
      <div ref={ref} onScroll={onScroll} className="day-pager no-scrollbar">
        {days.map((iso) => {
          const near = Math.abs(days.indexOf(iso) - days.indexOf(current)) <= 1;
          const list = byDate[iso] || [];
          const dailies = bundle?.dailies || [];
          return (
            <div key={iso} className="w-full" data-testid={`day-page-${iso}`}>
              {near && (
                <div className="overflow-hidden rounded-2xl bg-surface">
                  {list.map((t) => <TodoItem key={t.id} todo={t} date={iso} onOpen={onOpen} />)}
                  {dailies.map((t) => <TodoItem key={t.id} todo={t} date={iso} onOpen={onOpen} />)}
                  {list.length + dailies.length === 0 && <EmptyRow text="Nichts geplant – wische nach links/rechts oder füge etwas hinzu." testId={`day-empty-${iso}`} />}
                  <button type="button" onClick={() => onAdd(iso)} className={cn("flex w-full items-center gap-3 border-t border-line px-3 py-3 text-left text-[15px] text-tint active:bg-surface2")} data-testid={`day-add-${iso}`}>
                    <span className="grid h-7 w-7 place-items-center rounded-full bg-tint/15"><Plus size={16} /></span>To-do für {relativeLabel(iso).toLowerCase() === "heute" || relativeLabel(iso) === "Morgen" ? relativeLabel(iso).toLowerCase() : fmtShort(iso)} hinzufügen
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
