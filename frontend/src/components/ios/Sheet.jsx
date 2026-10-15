import { Drawer } from "vaul";
import { X } from "lucide-react";

/** Bottom sheet (mobile) / centered-ish sheet (desktop) built on vaul. */
export function Sheet({ open, onOpenChange, title, children, footer, testId = "sheet" }) {
  return (
    <Drawer.Root open={open} onOpenChange={onOpenChange} repositionInputs={false}>
      <Drawer.Portal>
        <Drawer.Overlay className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm" />
        <Drawer.Content data-testid={testId} className="fixed inset-x-0 bottom-0 z-50 mx-auto flex max-h-[92vh] w-full max-w-lg flex-col rounded-t-3xl bg-canvas text-fg outline-none md:max-w-xl">
          <div className="mx-auto mt-2.5 h-1.5 w-10 shrink-0 rounded-full bg-surface3" />
          <div className="flex items-center justify-between px-5 pb-2 pt-3">
            <Drawer.Title className="font-display text-xl font-bold tracking-tight">{title}</Drawer.Title>
            <button type="button" onClick={() => onOpenChange(false)} className="grid h-9 w-9 place-items-center rounded-full bg-surface text-fg2" aria-label="Schließen" data-testid={`${testId}-close`}><X size={18} /></button>
          </div>
          <div className="kb-pad min-h-0 flex-1 overflow-y-auto px-5 pb-4">{children}</div>
          {footer && <div className="shrink-0 border-t border-line px-5 pb-[max(16px,env(safe-area-inset-bottom))] pt-3">{footer}</div>}
        </Drawer.Content>
      </Drawer.Portal>
    </Drawer.Root>
  );
}
