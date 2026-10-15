import { useEffect, useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { PageHeader, IconButton } from "@/components/layout/PageHeader";
import { Segmented } from "@/components/ios/Form";
import { WeekGrid } from "@/components/calendar/WeekGrid";
import { EventSheet } from "@/components/calendar/EventSheet";
import { OccurrenceSheet } from "@/components/calendar/OccurrenceSheet";
import { useEvents, useOccurrences, useSettings, useSubjects } from "@/hooks/useData";
import { addDays, fmtRange, fromISO, mondayOf, timeToMin, todayISO, WEEKDAYS } from "@/lib/dates";
import { cn } from "@/lib/utils";

const useIsDesktop = () => {
  const [d, setD] = useState(() => window.matchMedia("(min-width: 768px)").matches);
  useEffect(() => { const mq = window.matchMedia("(min-width: 768px)"); const fn = (e) => setD(e.matches); mq.addEventListener("change", fn); return () => mq.removeEventListener("change", fn); }, []);
  return d;
};

export default function CalendarPage() {
  const today = todayISO();
  const desktop = useIsDesktop();
  const [view, setView] = useState("auto");
  const [day, setDay] = useState(today);
  const monday = mondayOf(day);
  const weekDays = useMemo(() => Array.from({ length: 7 }, (_, i) => addDays(monday, i)), [monday]);
  const { data: settings } = useSettings();
  const { data: subjects = [] } = useSubjects();
  const { data: events = [] } = useEvents();
  const { data: occurrences = [] } = useOccurrences(monday, addDays(monday, 6));
  const [occ, setOcc] = useState(null);
  const [sheet, setSheet] = useState({ open: false, event: null });
  const showWeek = view === "week" || (view === "auto" && desktop);
  const days = showWeek ? weekDays : [day];

  const [startHour, endHour] = useMemo(() => {
    let s = settings?.day_start_hour ?? 7, e = settings?.day_end_hour ?? 20;
    occurrences.forEach((o) => { s = Math.min(s, Math.floor(timeToMin(o.start) / 60)); e = Math.max(e, Math.ceil(timeToMin(o.end) / 60)); });
    return [s, e];
  }, [occurrences, settings]);

  const todayCount = occurrences.filter((o) => o.date === today && o.status !== "cancelled").length;

  return (
    <div data-testid="calendar-page">
      <PageHeader title="Kalender" subtitle={`${todayCount} Termine heute · ${events.length} Serien`}
        right={<IconButton onClick={() => setSheet({ open: true, event: null })} aria-label="Neuer Termin" data-testid="event-add" className="bg-fg text-canvas"><Plus size={20} /></IconButton>} />

      <div className="mb-3 flex items-center justify-between gap-2 rounded-2xl bg-surface px-2 py-2">
        <button type="button" onClick={() => setDay(addDays(day, showWeek ? -7 : -1))} className="grid h-10 w-10 place-items-center rounded-full text-fg2 active:scale-90" aria-label="Zurück" data-testid="cal-prev"><ChevronLeft size={20} /></button>
        <button type="button" onClick={() => setDay(today)} className="min-w-0 text-center" data-testid="cal-label">
          <p className="truncate font-display text-sm font-bold leading-tight sm:text-base">{fmtRange(monday)}</p>
          <p className="text-xs text-fg2">{day !== today ? "tippen für heute" : "diese Woche"}</p>
        </button>
        <Segmented value={showWeek ? "week" : "day"} onChange={setView} options={[{ value: "day", label: "Tag" }, { value: "week", label: "Woche" }]} testId="cal-view" />
        <button type="button" onClick={() => setDay(addDays(day, showWeek ? 7 : 1))} className="grid h-10 w-10 place-items-center rounded-full text-fg2 active:scale-90" aria-label="Weiter" data-testid="cal-next"><ChevronRight size={20} /></button>
      </div>

      {!showWeek && (
        <div className="mb-3 grid grid-cols-7 gap-1" data-testid="cal-day-strip">
          {weekDays.map((iso) => {
            const n = occurrences.filter((o) => o.date === iso && o.status !== "cancelled").length;
            return (
              <button key={iso} type="button" onClick={() => setDay(iso)} data-testid={`cal-day-${iso}`}
                className={cn("flex flex-col items-center rounded-xl py-1.5 transition-colors active:scale-95", iso === day ? "bg-fg text-canvas" : "bg-surface text-fg2")}>
                <span className="text-[10px] font-semibold uppercase">{WEEKDAYS[(fromISO(iso).getDay() + 6) % 7]}</span>
                <span className={cn("text-base font-bold", iso === today && iso !== day && "text-tint")}>{fromISO(iso).getDate()}</span>
                <span className="mt-0.5 flex h-1.5 gap-0.5">{Array.from({ length: Math.min(n, 3) }).map((_, i) => <span key={i} className={cn("h-1.5 w-1.5 rounded-full", iso === day ? "bg-canvas" : "bg-tint")} />)}</span>
              </button>
            );
          })}
        </div>
      )}

      <div className="anim-in">
        <WeekGrid days={days} occurrences={occurrences} startHour={startHour} endHour={endHour} onSelect={setOcc} subjects={subjects} />
      </div>
      <p className="mt-3 px-1 text-xs text-fg3">Termin antippen → „Fällt aus“, „Online“ oder Zeit/Raum nur für diesen Tag ändern. Serien lassen sich komplett bearbeiten.</p>

      <OccurrenceSheet occ={occ} onClose={() => setOcc(null)} onEditSeries={(id) => { setOcc(null); setSheet({ open: true, event: events.find((e) => e.id === id) }); }} />
      <EventSheet open={sheet.open} onOpenChange={(o) => setSheet((s) => ({ ...s, open: o }))} event={sheet.event} defaultDate={day} />
    </div>
  );
}
