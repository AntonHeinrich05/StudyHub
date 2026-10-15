import { useEffect, useState } from "react";
import { Trash2 } from "lucide-react";
import { Sheet } from "@/components/ios/Sheet";
import { ColorDots, FormGroup, FormRow, NativeSelect, PillButton, SectionLabel, Segmented, TextArea, TextInput } from "@/components/ios/Form";
import { SUBJECT_COLORS } from "@/lib/constants";
import { useSubjectMutations } from "@/hooks/useData";

const empty = { name: "", short: "", color: SUBJECT_COLORS[0], elearning_url: "", lectures_per_week: 2, exercise_mode: "percent", exercise_total: 4, notes: "" };

export function SubjectSheet({ open, onOpenChange, subject }) {
  const { create, update, remove } = useSubjectMutations();
  const [form, setForm] = useState(empty);
  useEffect(() => { if (open) setForm(subject ? { ...empty, ...subject, short: subject.short || "", elearning_url: subject.elearning_url || "", notes: subject.notes || "" } : empty); }, [open, subject]);
  const set = (k) => (v) => setForm((f) => ({ ...f, [k]: v }));

  const submit = async () => {
    const payload = { name: form.name.trim(), short: form.short.trim() || null, color: form.color, elearning_url: form.elearning_url.trim() || null, lectures_per_week: Number(form.lectures_per_week), exercise_mode: form.exercise_mode, exercise_total: Number(form.exercise_total), notes: form.notes || null };
    if (subject) await update.mutateAsync({ id: subject.id, ...payload }); else await create.mutateAsync(payload);
    onOpenChange(false);
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange} title={subject ? "Fach bearbeiten" : "Neues Fach"} testId="subject-sheet"
      footer={<div className="flex gap-2">
        {subject && <PillButton variant="danger" className="w-14 shrink-0 px-0" aria-label="Fach löschen" data-testid="subject-delete" onClick={async () => { if (window.confirm(`„${subject.name}“ samt Wochen-Daten und Terminen löschen?`)) { await remove.mutateAsync(subject.id); onOpenChange(false); } }}><Trash2 size={18} /></PillButton>}
        <PillButton onClick={submit} disabled={!form.name.trim()} data-testid="subject-save">{subject ? "Speichern" : "Anlegen"}</PillButton>
      </div>}>
      <FormGroup>
        <FormRow label="Name"><TextInput autoFocus={!subject} placeholder="z. B. Datenbanken" value={form.name} onChange={(e) => set("name")(e.target.value)} data-testid="subject-name-input" /></FormRow>
        <FormRow label="Kürzel"><TextInput placeholder="DB" maxLength={12} value={form.short} onChange={(e) => set("short")(e.target.value)} data-testid="subject-short-input" /></FormRow>
        <FormRow label="Farbe"><ColorDots colors={SUBJECT_COLORS} value={form.color} onChange={set("color")} testId="subject-color" /></FormRow>
        <FormRow label="E-Learning-Link"><TextInput type="url" placeholder="https://elearning.ovgu.de/…" value={form.elearning_url} onChange={(e) => set("elearning_url")(e.target.value)} data-testid="subject-link-input" /></FormRow>
      </FormGroup>
      <SectionLabel>Wochen-Tabelle</SectionLabel>
      <FormGroup>
        <FormRow label="Vorlesungen pro Woche"><NativeSelect value={String(form.lectures_per_week)} onChange={(v) => set("lectures_per_week")(Number(v))} options={[0, 1, 2, 3, 4, 5, 6].map((n) => ({ value: String(n), label: n === 0 ? "Keine" : `${n} (V1–V${n})` }))} testId="subject-lectures-select" /></FormRow>
        <FormRow label="Übung messen als"><Segmented value={form.exercise_mode} onChange={set("exercise_mode")} options={[{ value: "percent", label: "Prozent" }, { value: "count", label: "Aufgaben x/y" }]} testId="subject-exercise-mode" /></FormRow>
        {form.exercise_mode === "count" && <FormRow label="Aufgaben pro Übung"><TextInput type="number" min={1} max={50} value={form.exercise_total} onChange={(e) => set("exercise_total")(e.target.value)} data-testid="subject-exercise-total" /></FormRow>}
      </FormGroup>
      <SectionLabel>Allgemeine Notiz</SectionLabel>
      <FormGroup><div className="px-4 py-3"><TextArea rows={3} placeholder="Prof, Raum, Prüfungsform…" value={form.notes} onChange={(e) => set("notes")(e.target.value)} data-testid="subject-notes-input" /></div></FormGroup>
    </Sheet>
  );
}
