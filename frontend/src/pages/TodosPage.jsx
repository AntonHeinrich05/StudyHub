import { useMemo, useState } from "react";
import { Inbox, Plus, Repeat, Settings2 } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { PageHeader, IconButton } from "@/components/layout/PageHeader";
import { Group, EmptyRow } from "@/components/ios/Group";
import { DayPager } from "@/components/todos/DayPager";
import { TodoItem } from "@/components/todos/TodoItem";
import { TodoSheet } from "@/components/todos/TodoSheet";
import { useTodos } from "@/hooks/useData";
import { addDays, todayISO } from "@/lib/dates";

export default function TodosPage() {
  const navigate = useNavigate();
  const today = todayISO();
  const [active, setActive] = useState(today);
  const range = useMemo(() => ({ start: addDays(today, -30), end: addDays(today, 60) }), [today]);
  const { data: bundle } = useTodos(range.start, range.end);
  const [sheet, setSheet] = useState({ open: false, todo: null, defaults: null });

  const openNew = (date, extra = {}) => setSheet({ open: true, todo: null, defaults: { date, ...extra } });
  const openEdit = (todo) => setSheet({ open: true, todo, defaults: null });
  const openCount = (bundle?.items || []).filter((t) => t.date === today && !t.done).length;

  return (
    <div data-testid="todos-page">
      <PageHeader title="To-dos" subtitle={`${openCount} offen heute · ${bundle?.inbox?.length || 0} in der Sammelstelle`}
        right={<><IconButton onClick={() => navigate("/settings")} aria-label="Einstellungen" data-testid="todos-settings"><Settings2 size={18} /></IconButton><IconButton onClick={() => openNew(active)} aria-label="Neues To-do" data-testid="todos-add" className="bg-fg text-canvas"><Plus size={20} /></IconButton></>} />

      <DayPager bundle={bundle} onOpen={openEdit} onAdd={openNew} active={active} onActiveChange={setActive} />

      <div className="h-6" />
      <Group title="Sammelstelle" testId="inbox-group" action={<button type="button" onClick={() => openNew("", {})} className="grid h-9 w-9 place-items-center rounded-full text-tint" aria-label="In Sammelstelle" data-testid="inbox-add"><Plus size={20} /></button>}>
        <p className="flex items-center gap-2 border-b border-line px-4 py-2.5 text-xs text-fg2"><Inbox size={13} />Alles, was noch keinen Tag hat. Antippen → heute, morgen oder Datum + Uhrzeit festlegen.</p>
        {(bundle?.inbox || []).map((t) => <TodoItem key={t.id} todo={t} date={today} onOpen={openEdit} />)}
        {!bundle?.inbox?.length && <EmptyRow text="Sammelstelle ist leer." testId="inbox-empty" />}
      </Group>

      <Group title="Dailies" testId="dailies-group" action={<button type="button" onClick={() => openNew("", { repeat: "daily" })} className="grid h-9 w-9 place-items-center rounded-full text-tint" aria-label="Neue Daily" data-testid="dailies-add"><Plus size={20} /></button>}>
        <p className="flex items-center gap-2 border-b border-line px-4 py-2.5 text-xs text-fg2"><Repeat size={13} />Erscheinen jeden Tag (Haushalt, Routinen). Hier verwalten, im Tag abhaken.</p>
        {(bundle?.dailies || []).map((t) => <TodoItem key={t.id} todo={t} date={active} onOpen={openEdit} compact />)}
        {!bundle?.dailies?.length && <EmptyRow text="Noch keine Dailies." testId="dailies-empty" />}
      </Group>

      <TodoSheet open={sheet.open} onOpenChange={(o) => setSheet((s) => ({ ...s, open: o }))} todo={sheet.todo} defaults={sheet.defaults} />
    </div>
  );
}
