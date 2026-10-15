export const WEEKDAYS = ["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"];
export const WEEKDAYS_LONG = ["Montag", "Dienstag", "Mittwoch", "Donnerstag", "Freitag", "Samstag", "Sonntag"];
const MONTHS = ["Jan", "Feb", "Mär", "Apr", "Mai", "Jun", "Jul", "Aug", "Sep", "Okt", "Nov", "Dez"];

const pad = (n) => String(n).padStart(2, "0");

export const toISO = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const fromISO = (s) => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
export const todayISO = () => toISO(new Date());
export const addDays = (iso, n) => { const d = fromISO(iso); d.setDate(d.getDate() + n); return toISO(d); };
export const weekdayIndex = (iso) => (fromISO(iso).getDay() + 6) % 7;
export const mondayOf = (iso) => addDays(iso, -weekdayIndex(iso));
export const diffDays = (a, b) => Math.round((fromISO(b) - fromISO(a)) / 86400000);

export const fmtShort = (iso) => { const d = fromISO(iso); return `${d.getDate()}. ${MONTHS[d.getMonth()]}`; };
export const fmtLong = (iso) => { const d = fromISO(iso); return `${WEEKDAYS_LONG[weekdayIndex(iso)]}, ${d.getDate()}. ${MONTHS[d.getMonth()]}`; };
export const fmtRange = (mon) => `${fmtShort(mon)} – ${fmtShort(addDays(mon, 6))}`;

export const relativeLabel = (iso) => {
  const diff = diffDays(todayISO(), iso);
  if (diff === 0) return "Heute";
  if (diff === 1) return "Morgen";
  if (diff === -1) return "Gestern";
  return WEEKDAYS_LONG[weekdayIndex(iso)];
};

export const semesterWeek = (mon, settings) => {
  if (!settings?.semester_start) return null;
  const start = mondayOf(settings.semester_start);
  return Math.floor(diffDays(start, mon) / 7) + (settings.first_week_number ?? 0);
};

export const timeToMin = (t) => { if (!t) return null; const [h, m] = t.split(":").map(Number); return h * 60 + m; };
export const minToTime = (min) => `${pad(Math.floor(min / 60))}:${pad(min % 60)}`;
export const nowMinutes = () => { const d = new Date(); return d.getHours() * 60 + d.getMinutes(); };

export const localDateTimeToISO = (iso, time) => { const d = fromISO(iso); const [h, m] = (time || "09:00").split(":").map(Number); d.setHours(h, m, 0, 0); return d.toISOString(); };
export const fmtReminder = (isoDateTime) => { const d = new Date(isoDateTime); return `${pad(d.getDate())}.${pad(d.getMonth() + 1)} ${pad(d.getHours())}:${pad(d.getMinutes())}`; };
