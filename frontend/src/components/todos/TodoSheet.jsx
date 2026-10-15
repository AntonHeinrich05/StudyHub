import { useEffect, useMemo, useState } from "react";
import { Trash2 } from "lucide-react";
import { Sheet } from "@/components/ios/Sheet";
import { FormGroup, FormRow, NativeSelect, PillButton, SectionLabel, Segmented, TextArea, TextInput, Toggle } from "@/components/ios/Form";
import { PRIORITIES } from "@/lib/constants";
import { addDays, fmtReminder, localDateTimeToISO, todayISO } from "@/lib/dates";
import { useSettings, useSubjects, useTodoMutations } from "@/hooks/useData";

const REMINDERS = [
  { value: "none", label: "Keine" },
  { value: "start", label: "Zur Startzeit" },
  { value: "15", label: "15 Min. vorher" },
  { value: "60", label: "1 Std. vorher" },
  { value: "custom", label: "Eigene Zeit" },
];

const empty = (defaults) => ({ title: "", notes: "", date: todayISO(), start: "", end: "", priority: "low", category_id: null, subject_id: null, repeat: "none", reminder: "none", customReminder: "", ...defaults });

/** Create / edit / schedule a to-do. `todo` = existing item, `defaults` = prefill for new items. */
export function TodoSheet({ open, onOpenChange, todo, defaults }) {
  const { data: settings } = useSettings();
  const { data: subjects = [] } = useSubjects();
  const { create, update, remove } = useTodoMutations();
  const [form, setForm] = useState(empty(defaults));
  const today = todayISO();

  useEffect(() => {
    if (!open) return;
    if (todo) {
      let reminder = "none", customReminder = "";
      if (todo.reminder_at) {
        reminder = "custom";
        const d = new Date(todo.reminder_at);
        const pad = (n) => String(n).padStart(2, "0");
        customReminder = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
      }
      setForm({ title: todo.title, notes: todo.notes || "", date: todo.date || "", start: todo.start || "", end: todo.end || "", priority: todo.priority, category_id: todo.category_id, subject_id: todo.subject_id, repeat: todo.repeat, reminder, customReminder });
    } else setForm(empty(defaults));
  }, [open, todo, defaults]);

  const set = (k) => (v) => setForm((f) => ({ ...f, [k]: v }));
  const dateMode = form.repeat === "daily" ? "daily" : !form.date ? "inbox" : form.date === today ? "today" : form.date === addDays(today, 1) ? "tomorrow" : "custom";

  const reminderAt = useMemo(() => {
    if (form.reminder === "none") return null;
    if (form.reminder === "custom") return form.customReminder ? new Date(form.customReminder).toISOString() : null;
    if (!form.date || !form.start) return null;
    const base = new Date(localDateTimeToISO(form.date, form.start));
    base.setMinutes(base.getMinutes() - (form.reminder === "start" ? 0 : Number(form.reminder)));
    return base.toISOString();
  }, [form]);

  const submit = async () => {
    if (!form.title.trim()) return;
    const payload = {
      title: form.title.trim(), notes: form.notes || null, priority: form.priority, category_id: form.category_id || null, subject_id: form.subject_id || null,
      repeat: form.repeat, start: form.start || null, end: form.end || null, reminder_at: reminderAt,
    };
    if (todo) {
      const patch = { ...payload };
      if (form.repeat === "daily" || !form.date) { patch.clear_date = true; } else patch.date = form.date;
      if (!form.start) patch.clear_time = true;
      if (!reminderAt) patch.clear_reminder = true;
      delete patch.reminder_at; if (reminderAt) patch.reminder_at = reminderAt;
      await update.mutateAsync({ id: todo.id, ...patch });
    } else {
      await create.mutateAsync({ ...payload, date: form.repeat === "daily" || !form.date ? null : form.date });
    }
    onOpenChange(false);
  };

  const categories = settings?.categories || [];
  return (
    <Sheet open={open} onOpenChange={onOpenChange} title={todo ? "To-do bearbeiten" : "Neues To-do"} testId="todo-sheet"
      footer={<div className="flex gap-2">
        {todo && <PillButton variant="danger" className="w-14 shrink-0 px-0" onClick={async () => { await remove.mutateAsync(todo.id); onOpenChange(false); }} aria-label="Löschen" data-testid="todo-delete"><Trash2 size={18} /></PillButton>}
        <PillButton onClick={submit} disabled={!form.title.trim() || create.isPending || update.isPending} data-testid="todo-save">{todo ? "Speichern" : "Hinzufügen"}</PillButton>
      </div>}>
      <FormGroup>
        <div className="px-4 py-3"><TextInput autoFocus={!todo} className="text-left text-[17px] font-medium" placeholder="Was ist zu tun?" value={form.title} onChange={(e) => set("title")(e.target.value)} data-testid="todo-title-input" /></div>
        <div className="px-4 py-3"><TextArea rows={2} placeholder="Notizen (optional)" value={form.notes} onChange={(e) => set("notes")(e.target.value)} data-testid="todo-notes-input" /></div>
      </FormGroup>

      <SectionLabel>Wann</SectionLabel>
      <FormGroup>
        <FormRow label="Tag" testId="todo-date-row">
          <Segmented testId="todo-date-mode" value={dateMode} options={[{ value: "today", label: "Heute" }, { value: "tomorrow", label: "Morgen" }, { value: "custom", label: "Datum" }, { value: "inbox", label: "Offen" }]}
            onChange={(v) => setForm((f) => ({ ...f, repeat: "none", date: v === "today" ? today : v === "tomorrow" ? addDays(today, 1) : v === "inbox" ? "" : f.date || today }))} />
        </FormRow>
        {dateMode === "custom" && <FormRow label="Datum"><input type="date" value={form.date} onChange={(e) => set("date")(e.target.value)} className="bg-transparent text-right text-[16px] outline-none" data-testid="todo-date-input" /></FormRow>}
        <FormRow label="Von"><input type="time" value={form.start} onChange={(e) => set("start")(e.target.value)} className="bg-transparent text-right text-[16px] outline-none" data-testid="todo-start-input" /></FormRow>
        <FormRow label="Bis"><input type="time" value={form.end} onChange={(e) => set("end")(e.target.value)} className="bg-transparent text-right text-[16px] outline-none" data-testid="todo-end-input" /></FormRow>
        <FormRow label="Jeden Tag (Daily)"><Toggle checked={form.repeat === "daily"} onChange={(v) => set("repeat")(v ? "daily" : "none")} testId="todo-daily-toggle" /></FormRow>
      </FormGroup>

      <SectionLabel>Einordnung</SectionLabel>
      <FormGroup>
        <FormRow label="Wichtigkeit">
          <div className="flex gap-2" data-testid="todo-priority">
            {PRIORITIES.map((p) => <button key={p.value} type="button" onClick={() => set("priority")(p.value)} data-testid={`todo-priority-${p.value}`} className="flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-medium transition-colors" style={{ background: form.priority === p.value ? p.color : "var(--c-surface2)", color: form.priority === p.value ? "#000" : "var(--c-fg2)" }}><span className="h-2.5 w-2.5 rounded-full" style={{ background: p.color }} />{p.label}</button>)}
          </div>
        </FormRow>
        <FormRow label="Kategorie"><NativeSelect value={form.category_id} onChange={set("category_id")} placeholder="Keine" options={categories.map((c) => ({ value: c.id, label: c.name }))} testId="todo-category-select" /></FormRow>
        <FormRow label="Fach"><NativeSelect value={form.subject_id} onChange={set("subject_id")} placeholder="Keins" options={subjects.map((s) => ({ value: s.id, label: s.name }))} testId="todo-subject-select" /></FormRow>
      </FormGroup>

      {form.repeat !== "daily" && <>
        <SectionLabel>Erinnerung</SectionLabel>
        <FormGroup>
          <FormRow label="Benachrichtigung"><NativeSelect value={form.reminder} onChange={set("reminder")} options={REMINDERS} testId="todo-reminder-select" /></FormRow>
          {form.reminder === "custom" && <FormRow label="Zeitpunkt"><input type="datetime-local" value={form.customReminder} onChange={(e) => set("customReminder")(e.target.value)} className="bg-transparent text-right text-[16px] outline-none" data-testid="todo-reminder-custom" /></FormRow>}
          {form.reminder !== "none" && form.reminder !== "custom" && !form.start && <p className="px-4 py-2 text-xs text-warn">Bitte eine Startzeit setzen, damit die Erinnerung berechnet werden kann.</p>}
          {reminderAt && <p className="px-4 py-2 text-xs text-fg2" data-testid="todo-reminder-preview">Erinnerung am {fmtReminder(reminderAt)}</p>}
        </FormGroup>
      </>}
    </Sheet>
  );
}
