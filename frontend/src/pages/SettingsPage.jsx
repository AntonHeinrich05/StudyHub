import { useState } from "react";
import { toast } from "sonner";
import { Bell, BellOff, LogOut, Moon, Plus, Sun, Trash2 } from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { FormGroup, FormRow, NativeSelect, PillButton, SectionLabel, TextInput, Toggle, ColorDots } from "@/components/ios/Form";
import { useAuth } from "@/context/AuthContext";
import { useTheme } from "@/context/ThemeContext";
import { useSettings, useUpdateSettings } from "@/hooks/useData";
import { usePushNotifications } from "@/hooks/usePushNotifications";
import { SUBJECT_COLORS } from "@/lib/constants";

export default function SettingsPage() {
  const { user, logout } = useAuth();
  const { theme, setTheme } = useTheme();
  const { data: s } = useSettings();
  const update = useUpdateSettings();
  const push = usePushNotifications();
  const [link, setLink] = useState({ label: "", url: "" });
  const [cat, setCat] = useState({ name: "", color: SUBJECT_COLORS[3] });
  if (!s) return null;
  const save = (patch) => update.mutate(patch, { onSuccess: () => toast.success("Gespeichert") });

  const addLink = () => { if (!link.label || !link.url) return; save({ quick_links: [...s.quick_links, { label: link.label, url: link.url.startsWith("http") ? link.url : `https://${link.url}` }] }); setLink({ label: "", url: "" }); };
  const addCat = () => { if (!cat.name) return; save({ categories: [...s.categories, cat] }); setCat({ name: "", color: SUBJECT_COLORS[3] }); };

  const togglePush = async () => {
    try {
      if (push.subscribed) { await push.unsubscribe(); toast.success("Benachrichtigungen aus"); }
      else { await push.subscribe(); toast.success("Benachrichtigungen aktiv"); }
    } catch (e) { toast.error(e.message || "Fehler"); }
  };

  return (
    <div data-testid="settings-page">
      <PageHeader title="Einstellungen" back subtitle={user?.email} />

      <SectionLabel>Darstellung</SectionLabel>
      <FormGroup>
        <FormRow label="Design">
          <div className="inline-flex rounded-full bg-surface2 p-1" data-testid="theme-toggle">
            {[["dark", Moon, "Dunkel"], ["light", Sun, "Hell"]].map(([t, Icon, label]) => (
              <button key={t} type="button" onClick={() => setTheme(t)} data-testid={`theme-${t}`} className={`flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors ${theme === t ? "bg-fg text-canvas" : "text-fg2"}`}><Icon size={14} />{label}</button>
            ))}
          </div>
        </FormRow>
      </FormGroup>

      <SectionLabel>Semester</SectionLabel>
      <FormGroup>
        <FormRow label="Semesterstart"><input type="date" value={s.semester_start || ""} onChange={(e) => save({ semester_start: e.target.value })} className="bg-transparent text-right text-[16px] outline-none" data-testid="semester-start-input" /></FormRow>
        <FormRow label="Erste Woche zählt als"><NativeSelect value={String(s.first_week_number)} onChange={(v) => save({ first_week_number: Number(v) })} options={[{ value: "0", label: "Woche 0" }, { value: "1", label: "Woche 1" }]} testId="first-week-select" /></FormRow>
        <FormRow label="Kalender von"><NativeSelect value={String(s.day_start_hour)} onChange={(v) => save({ day_start_hour: Number(v) })} options={[6, 7, 8, 9].map((h) => ({ value: String(h), label: `${h}:00` }))} testId="day-start-select" /></FormRow>
        <FormRow label="Kalender bis"><NativeSelect value={String(s.day_end_hour)} onChange={(v) => save({ day_end_hour: Number(v) })} options={[16, 18, 20, 22].map((h) => ({ value: String(h), label: `${h}:00` }))} testId="day-end-select" /></FormRow>
      </FormGroup>

      <SectionLabel>To-dos</SectionLabel>
      <FormGroup>
        <FormRow label="Unerledigtes auf morgen schieben"><Toggle checked={s.auto_rollover} onChange={(v) => save({ auto_rollover: v })} testId="rollover-toggle" /></FormRow>
        <FormRow label="Push-Benachrichtigungen">
          <PillButton variant="secondary" className="h-10 w-auto px-4 text-sm" onClick={togglePush} disabled={push.busy} data-testid="push-toggle">{push.subscribed ? <><BellOff size={15} />Deaktivieren</> : <><Bell size={15} />Aktivieren</>}</PillButton>
        </FormRow>
        {push.subscribed && <div className="px-4 py-2"><button type="button" onClick={async () => { const r = await push.test(); toast.success(`Test gesendet (${r.sent})`); }} className="text-sm text-tint" data-testid="push-test">Testbenachrichtigung senden</button></div>}
        <p className="px-4 py-2.5 text-xs text-fg2">Erinnerungen kommen auch, wenn die App geschlossen ist – auf iPhone/iPad nur, wenn die App zum Home-Bildschirm hinzugefügt wurde (Teilen → „Zum Home-Bildschirm“).</p>
      </FormGroup>

      <SectionLabel>Kategorien</SectionLabel>
      <FormGroup>
        {s.categories.map((c) => (
          <FormRow key={c.id} testId={`category-${c.id}`}>
            <div className="flex flex-1 items-center gap-3"><span className="h-3.5 w-3.5 rounded-full" style={{ background: c.color }} /><span className="flex-1 text-[16px]">{c.name}</span>
              <button type="button" onClick={() => save({ categories: s.categories.filter((x) => x.id !== c.id) })} className="text-fg3 hover:text-danger" aria-label="Kategorie löschen" data-testid={`category-remove-${c.id}`}><Trash2 size={16} /></button></div>
          </FormRow>
        ))}
        <FormRow label="Neu"><TextInput placeholder="Name" value={cat.name} onChange={(e) => setCat({ ...cat, name: e.target.value })} data-testid="category-name-input" /></FormRow>
        <FormRow label="Farbe"><ColorDots colors={SUBJECT_COLORS} value={cat.color} onChange={(c) => setCat({ ...cat, color: c })} testId="category-color" /></FormRow>
        <div className="p-3"><PillButton variant="secondary" onClick={addCat} disabled={!cat.name} data-testid="category-add"><Plus size={16} />Kategorie hinzufügen</PillButton></div>
      </FormGroup>

      <SectionLabel>Schnellzugriff-Links</SectionLabel>
      <FormGroup>
        {s.quick_links.map((l) => (
          <FormRow key={l.id} testId={`link-${l.id}`}>
            <div className="flex flex-1 items-center gap-3"><div className="min-w-0 flex-1"><p className="truncate text-[16px]">{l.label}</p><p className="truncate text-xs text-fg2">{l.url}</p></div>
              <button type="button" onClick={() => save({ quick_links: s.quick_links.filter((x) => x.id !== l.id) })} className="text-fg3 hover:text-danger" aria-label="Link löschen" data-testid={`link-remove-${l.id}`}><Trash2 size={16} /></button></div>
          </FormRow>
        ))}
        <FormRow label="Name"><TextInput placeholder="z. B. Mensa-Plan" value={link.label} onChange={(e) => setLink({ ...link, label: e.target.value })} data-testid="link-label-input" /></FormRow>
        <FormRow label="URL"><TextInput placeholder="https://…" value={link.url} onChange={(e) => setLink({ ...link, url: e.target.value })} data-testid="link-url-input" /></FormRow>
        <div className="p-3"><PillButton variant="secondary" onClick={addLink} disabled={!link.label || !link.url} data-testid="link-add"><Plus size={16} />Link hinzufügen</PillButton></div>
      </FormGroup>

      <SectionLabel>Konto</SectionLabel>
      <FormGroup>
        <FormRow label="Angemeldet als"><span className="truncate text-[16px]">{user?.name}</span></FormRow>
        <div className="p-3"><PillButton variant="danger" onClick={logout} data-testid="logout-button"><LogOut size={16} />Abmelden</PillButton></div>
      </FormGroup>
      <div className="h-6" />
    </div>
  );
}
