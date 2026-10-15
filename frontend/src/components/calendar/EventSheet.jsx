import { useEffect, useState } from "react";
import { Trash2 } from "lucide-react";
import { Sheet } from "@/components/ios/Sheet";
import { ColorDots, FormGroup, FormRow, NativeSelect, PillButton, SectionLabel, Segmented, TextArea, TextInput } from "@/components/ios/Form";
import { EVENT_KINDS, RECURRENCES, SUBJECT_COLORS } from "@/lib/constants";
import { WEEKDAYS_LONG, weekdayIndex, todayISO } from "@/lib/dates";
import { useEventMutations, useSubjects } from "@/hooks/useData";

const empty = (d) => ({ title: "", subject_id: null, kind: "lecture", start: "09:00", end: "11:00", room: "", mode: "presence", recurrence: "weekly", anchor_date: d || todayISO(), until: "", color: "", notes: "" });

/** Create / edit an event series (lecture, exercise, …). */
export function EventSheet({ open, onOpenChange, event, defaultDate }) {
  const { data: subjects = [] } = useSubjects();
  const { create, update, remove } = useEventMutations();
  const [form, setForm] = useState(empty(defaultDate));
  useEffect(() => { if (open) setForm(event ? { ...empty(), ...event, room: event.room || "", until: event.until || "", color: event.color || "", notes: event.notes || "" } : empty(defaultDate)); }, [open, event, defaultDate]);
  const set = (k) => (v) => setForm((f) => ({ ...f, [k]: v }));
  const pickSubject = (id) => { const s = subjects.find((x) => x.id === id); setForm((f) => ({ ...f, subject_id: id, title: f.title || s?.name || "", color: f.color || s?.color || "" })); };

  const submit = async () => {
    const payload = { title: form.title.trim(), subject_id: form.subject_id || null, kind: form.kind, start: form.start, end: form.end, room: form.room.trim() || null, mode: form.mode, recurrence: form.recurrence, anchor_date: form.anchor_date, until: form.until || null, color: form.color || null, notes: form.notes || null, weekday: weekdayIndex(form.anchor_date) };
    if (event) await update.mutateAsync({ id: event.id, ...payload }); else await create.mutateAsync(payload);
    onOpenChange(false);
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange} title={event ? "Termin bearbeiten" : "Neuer Termin"} testId="event-sheet"
      footer={<div className="flex gap-2">
        {event && <PillButton variant="danger" className="w-14 shrink-0 px-0" aria-label="Serie löschen" data-testid="event-delete" onClick={async () => { if (window.confirm("Diesen Termin (ganze Serie) löschen?")) { await remove.mutateAsync(event.id); onOpenChange(false); } }}><Trash2 size={18} /></PillButton>}
        <PillButton onClick={submit} disabled={!form.title.trim() || form.end <= form.start} data-testid="event-save">{event ? "Speichern" : "Anlegen"}</PillButton>
      </div>}>
      <FormGroup>
        <FormRow label="Fach"><NativeSelect value={form.subject_id} onChange={pickSubject} placeholder="Kein Fach" options={subjects.map((s) => ({ value: s.id, label: s.name }))} testId="event-subject-select" /></FormRow>
        <FormRow label="Titel"><TextInput placeholder="z. B. Datenbanken VL" value={form.title} onChange={(e) => set("title")(e.target.value)} data-testid="event-title-input" /></FormRow>
        <FormRow label="Art"><NativeSelect value={form.kind} onChange={set("kind")} options={EVENT_KINDS} testId="event-kind-select" /></FormRow>
        <FormRow label="Ort"><Segmented value={form.mode} onChange={set("mode")} options={[{ value: "presence", label: "Präsenz" }, { value: "online", label: "Online" }]} testId="event-mode" /></FormRow>
        <FormRow label="Raum"><TextInput placeholder="G29-307" value={form.room} onChange={(e) => set("room")(e.target.value)} data-testid="event-room-input" /></FormRow>
      </FormGroup>
      <SectionLabel>Zeit</SectionLabel>
      <FormGroup>
        <FormRow label="Wiederholung"><Segmented value={form.recurrence} onChange={set("recurrence")} options={RECURRENCES} testId="event-recurrence" /></FormRow>
        <FormRow label={form.recurrence === "once" ? "Datum" : "Erster Termin"}><input type="date" value={form.anchor_date} onChange={(e) => set("anchor_date")(e.target.value)} className="bg-transparent text-right text-[16px] outline-none" data-testid="event-anchor-input" /></FormRow>
        {form.recurrence !== "once" && <p className="px-4 py-2 text-xs text-fg2">Immer {WEEKDAYS_LONG[weekdayIndex(form.anchor_date)]}s{form.recurrence === "biweekly" && ", alle zwei Wochen ab diesem Datum"}.</p>}
        <FormRow label="Von"><input type="time" value={form.start} onChange={(e) => set("start")(e.target.value)} className="bg-transparent text-right text-[16px] outline-none" data-testid="event-start-input" /></FormRow>
        <FormRow label="Bis"><input type="time" value={form.end} onChange={(e) => set("end")(e.target.value)} className="bg-transparent text-right text-[16px] outline-none" data-testid="event-end-input" /></FormRow>
        {form.recurrence !== "once" && <FormRow label="Letzter Termin (optional)"><input type="date" value={form.until} onChange={(e) => set("until")(e.target.value)} className="bg-transparent text-right text-[16px] outline-none" data-testid="event-until-input" /></FormRow>}
      </FormGroup>
      <SectionLabel>Darstellung</SectionLabel>
      <FormGroup>
        <FormRow label="Farbe"><ColorDots colors={SUBJECT_COLORS} value={form.color} onChange={set("color")} testId="event-color" /></FormRow>
        <div className="px-4 py-3"><TextArea rows={2} placeholder="Notiz (Prof, Link zum Meeting…)" value={form.notes} onChange={(e) => set("notes")(e.target.value)} data-testid="event-notes-input" /></div>
      </FormGroup>
    </Sheet>
  );
}
