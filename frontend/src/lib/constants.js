export const PRIORITIES = [
  { value: "low", label: "Neutral", color: "#30D158" },
  { value: "medium", label: "Mittel", color: "#FFD60A" },
  { value: "high", label: "Wichtig", color: "#FF453A" },
];
export const priorityColor = (p) => PRIORITIES.find((x) => x.value === p)?.color || "#30D158";

export const SUBJECT_COLORS = ["#0A84FF", "#30D158", "#BF5AF2", "#FF9F0A", "#FF453A", "#64D2FF", "#FFD60A", "#FF375F", "#5E5CE6", "#AC8E68"];

export const EVENT_KINDS = [
  { value: "lecture", label: "Vorlesung" },
  { value: "exercise", label: "Übung" },
  { value: "seminar", label: "Seminar" },
  { value: "other", label: "Sonstiges" },
];
export const kindLabel = (k) => EVENT_KINDS.find((x) => x.value === k)?.label || k;

export const RECURRENCES = [
  { value: "weekly", label: "Jede Woche" },
  { value: "biweekly", label: "Alle 2 Wochen" },
  { value: "once", label: "Einmalig" },
];
