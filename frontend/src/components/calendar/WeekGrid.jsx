import { useEffect, useState } from "react";
import { WEEKDAYS, fromISO, nowMinutes, timeToMin, todayISO } from "@/lib/dates";
import { cn } from "@/lib/utils";

const HOUR_H = 56;

/** Time grid for 1 (mobile) or 7 (desktop) days. occurrences: from /events/range. */
export function WeekGrid({ days, occurrences, startHour, endHour, onSelect, subjects = [] }) {
  const [now, setNow] = useState(nowMinutes());
  useEffect(() => { const t = setInterval(() => setNow(nowMinutes()), 60000); return () => clearInterval(t); }, []);
  const hours = Array.from({ length: endHour - startHour }, (_, i) => startHour + i);
  const today = todayISO();
  const subjectColor = (o) => o.color || subjects.find((s) => s.id === o.subject_id)?.color || "#0A84FF";
  const top = (min) => ((min - startHour * 60) / 60) * HOUR_H;

  return (
    <div className="overflow-hidden rounded-2xl bg-surface" data-testid="week-grid">
      <div className="cal-grid border-b border-line" style={{ "--cols": days.length }}>
        <div />
        {days.map((iso) => {
          const d = fromISO(iso);
          return (
            <div key={iso} className="flex flex-col items-center py-2" data-testid={`grid-day-${iso}`}>
              <span className="text-[11px] font-semibold uppercase tracking-wider text-fg3">{WEEKDAYS[(d.getDay() + 6) % 7]}</span>
              <span className={cn("mt-0.5 grid h-7 w-7 place-items-center rounded-full text-sm font-bold", iso === today && "bg-tint text-white")}>{d.getDate()}</span>
            </div>
          );
        })}
      </div>
      <div className="cal-grid relative" style={{ "--cols": days.length, "--hour-h": `${HOUR_H}px` }}>
        <div className="relative">
          {hours.map((h) => <div key={h} className="cal-hour relative border-t-transparent"><span className="tabular absolute -top-2 right-1.5 text-[11px] text-fg3">{String(h).padStart(2, "0")}:00</span></div>)}
        </div>
        {days.map((iso) => {
          const list = occurrences.filter((o) => o.date === iso);
          return (
            <div key={iso} className="relative border-l border-line">
              {hours.map((h) => <div key={h} className="cal-hour" />)}
              {iso === today && now >= startHour * 60 && now <= endHour * 60 && <div className="cal-now" style={{ top: top(now) }} />}
              {list.map((o) => {
                const s = timeToMin(o.start), e = Math.max(timeToMin(o.end), s + 20);
                const color = subjectColor(o);
                return (
                  <button type="button" key={`${o.event_id}-${o.date}`} onClick={() => onSelect(o)} data-testid={`occ-${o.event_id}-${o.date}`}
                    className={cn("cal-event text-left", o.status === "cancelled" && "cancelled")} style={{ top: top(s) + 1, height: top(e) - top(s) - 2, "--ev-color": color }}>
                    <p className="truncate font-semibold text-fg">{o.title}</p>
                    <p className="tabular truncate text-fg2">{o.start}–{o.end}</p>
                    {(o.mode === "online" || o.room) && <p className="truncate text-fg2">{o.mode === "online" ? "Online" : o.room}</p>}
                    {o.status === "cancelled" && <p className="font-semibold text-danger">Fällt aus</p>}
                    {o.status === "changed" && <p className="text-warn">Geändert</p>}
                  </button>
                );
              })}
            </div>
          );
        })}
      </div>
    </div>
  );
}
