import { useEffect, useState } from "react";
import { Ban, Pencil, RotateCcw, Wifi } from "lucide-react";
import { Sheet } from "@/components/ios/Sheet";
import { FormGroup, FormRow, PillButton, SectionLabel, TextInput } from "@/components/ios/Form";
import { kindLabel } from "@/lib/constants";
import { fmtLong } from "@/lib/dates";
import { useEventMutations } from "@/hooks/useData";

/** Details of one occurrence + per-date overrides (cancel / online / change time & room). */
export function OccurrenceSheet({ occ, onClose, onEditSeries }) {
  const { override, clearOverride } = useEventMutations();
  const [edit, setEdit] = useState(false);
  const [form, setForm] = useState({ start: "", end: "", room: "", note: "" });
  useEffect(() => { if (occ) { setEdit(false); setForm({ start: occ.start, end: occ.end, room: occ.room || "", note: occ.note || "" }); } }, [occ]);
  if (!occ) return null;

  const apply = async (status, extra = {}) => { await override.mutateAsync({ id: occ.event_id, date: occ.date, status, ...extra }); onClose(); };
  const reset = async () => { await clearOverride.mutateAsync({ id: occ.event_id, date: occ.date }); onClose(); };

  return (
    <Sheet open={!!occ} onOpenChange={(o) => !o && onClose()} title={occ.title} testId="occurrence-sheet">
      <p className="text-sm text-fg2" data-testid="occ-subtitle">{kindLabel(occ.kind)} · {fmtLong(occ.date)} · {occ.start}–{occ.end}{occ.room ? ` · ${occ.room}` : ""}{occ.mode === "online" ? " · Online" : ""}</p>
      {occ.status && <p className="mt-2 rounded-xl bg-surface px-3 py-2 text-sm" data-testid="occ-status">{occ.status === "cancelled" ? "Dieser Termin fällt aus." : occ.status === "online" ? "Dieser Termin findet online statt." : "Dieser Termin wurde geändert."}{occ.note && ` – ${occ.note}`}</p>}
      {occ.notes && <p className="mt-2 text-sm text-fg2">{occ.notes}</p>}

      <SectionLabel>Nur dieser Termin ({fmtLong(occ.date).split(",")[0]})</SectionLabel>
      <div className="grid grid-cols-2 gap-2">
        <PillButton variant="secondary" onClick={() => apply("cancelled")} data-testid="occ-cancel"><Ban size={16} />Fällt aus</PillButton>
        <PillButton variant="secondary" onClick={() => apply("online")} data-testid="occ-online"><Wifi size={16} />Online</PillButton>
        <PillButton variant="secondary" onClick={() => setEdit((e) => !e)} data-testid="occ-change"><Pencil size={16} />Zeit/Raum</PillButton>
        <PillButton variant="secondary" onClick={reset} disabled={!occ.status} data-testid="occ-reset"><RotateCcw size={16} />Zurücksetzen</PillButton>
      </div>
      {edit && (
        <FormGroup className="mt-3" >
          <FormRow label="Von"><input type="time" value={form.start} onChange={(e) => setForm((f) => ({ ...f, start: e.target.value }))} className="bg-transparent text-right text-[16px] outline-none" data-testid="occ-start-input" /></FormRow>
          <FormRow label="Bis"><input type="time" value={form.end} onChange={(e) => setForm((f) => ({ ...f, end: e.target.value }))} className="bg-transparent text-right text-[16px] outline-none" data-testid="occ-end-input" /></FormRow>
          <FormRow label="Raum"><TextInput value={form.room} onChange={(e) => setForm((f) => ({ ...f, room: e.target.value }))} placeholder="Raum" data-testid="occ-room-input" /></FormRow>
          <FormRow label="Notiz"><TextInput value={form.note} onChange={(e) => setForm((f) => ({ ...f, note: e.target.value }))} placeholder="z. B. Mail vom Prof" data-testid="occ-note-input" /></FormRow>
          <div className="p-3"><PillButton onClick={() => apply("changed", { start: form.start, end: form.end, room: form.room || null, note: form.note || null })} data-testid="occ-change-save">Änderung speichern</PillButton></div>
        </FormGroup>
      )}

      <SectionLabel>Ganze Serie</SectionLabel>
      <PillButton variant="secondary" onClick={() => onEditSeries(occ.event_id)} data-testid="occ-edit-series"><Pencil size={16} />Serie bearbeiten / löschen</PillButton>
      <div className="h-6" />
    </Sheet>
  );
}
