import { ChevronsUpDown } from "lucide-react";
import { cn } from "@/lib/utils";

export const SectionLabel = ({ children }) => <p className="mb-2 mt-6 px-1 text-xs font-bold uppercase tracking-[0.18em] text-fg3">{children}</p>;

export const FormGroup = ({ children, className }) => <div className={cn("divide-y divide-line overflow-hidden rounded-2xl bg-surface", className)}>{children}</div>;

export const FormRow = ({ label, children, testId, className }) => (
  <div className={cn("flex min-h-[52px] items-center justify-between gap-4 px-4 py-2", className)} data-testid={testId}>
    {label && <span className="shrink-0 text-[16px] text-fg2">{label}</span>}
    <div className="flex min-w-0 flex-1 items-center justify-end">{children}</div>
  </div>
);

export const TextInput = ({ className, ...props }) => (
  <input {...props} className={cn("w-full bg-transparent text-right text-[16px] text-fg outline-none placeholder:text-fg3", className)} />
);

export const TextArea = ({ className, ...props }) => (
  <textarea {...props} className={cn("w-full resize-none bg-transparent text-[16px] text-fg outline-none placeholder:text-fg3", className)} />
);

export const NativeSelect = ({ value, onChange, options, placeholder, testId }) => (
  <div className="relative inline-flex items-center text-fg">
    <select value={value ?? ""} onChange={(e) => onChange(e.target.value || null)} data-testid={testId} className="max-w-[220px] cursor-pointer appearance-none truncate bg-transparent pr-6 text-right text-[16px] font-medium outline-none">
      {placeholder && <option value="">{placeholder}</option>}
      {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
    </select>
    <ChevronsUpDown size={15} className="pointer-events-none absolute right-0 text-fg2" />
  </div>
);

export const Segmented = ({ value, onChange, options, testId, className }) => (
  <div className={cn("inline-flex rounded-full bg-surface2 p-1", className)} data-testid={testId}>
    {options.map((o) => (
      <button key={o.value} type="button" onClick={() => onChange(o.value)} data-testid={testId ? `${testId}-${o.value}` : undefined}
        className={cn("rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors duration-200", value === o.value ? "bg-fg text-canvas" : "text-fg2")}>
        {o.label}
      </button>
    ))}
  </div>
);

export const PillButton = ({ className, children, variant = "primary", ...props }) => (
  <button type="button" {...props}
    className={cn("flex h-12 w-full items-center justify-center gap-2 rounded-full px-6 text-[16px] font-semibold transition-transform active:scale-[0.98] disabled:opacity-50",
      variant === "primary" && "bg-accent text-accent-foreground", variant === "secondary" && "bg-surface2 text-fg", variant === "danger" && "bg-danger/15 text-danger", className)}>
    {children}
  </button>
);

export const Toggle = ({ checked, onChange, testId }) => (
  <button type="button" role="switch" aria-checked={checked} onClick={() => onChange(!checked)} data-testid={testId}
    className={cn("relative h-[31px] w-[51px] shrink-0 rounded-full transition-colors duration-200", checked ? "bg-ok" : "bg-surface3")}>
    <span className={cn("absolute top-[2px] h-[27px] w-[27px] rounded-full bg-white shadow transition-transform duration-200", checked ? "translate-x-[22px]" : "translate-x-[2px]")} />
  </button>
);

export const ColorDots = ({ colors, value, onChange, testId }) => (
  <div className="flex flex-wrap justify-end gap-2" data-testid={testId}>
    {colors.map((c) => (
      <button key={c} type="button" onClick={() => onChange(c)} aria-label={c} style={{ background: c }}
        className={cn("h-7 w-7 rounded-full transition-transform active:scale-90", value === c && "ring-2 ring-fg ring-offset-2 ring-offset-surface")} />
    ))}
  </div>
);
