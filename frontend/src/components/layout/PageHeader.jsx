import { useNavigate } from "react-router-dom";
import { ChevronLeft, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

export function PageHeader({ title, subtitle, back, right, testId = "page-header" }) {
  const navigate = useNavigate();
  return <>
    <header className="page-header -mx-4 px-4 sm:-mx-6 sm:px-6" data-testid={testId}>
      <div className="page-header-row">
        {back && <button type="button" onClick={() => (window.history.length > 1 ? navigate(-1) : navigate("/"))} className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-surface text-fg transition-transform active:scale-90" aria-label="Zurück" data-testid="back-button"><ChevronLeft size={20} /></button>}
        <h1 className="page-header-title min-w-0 flex-1 truncate font-display font-extrabold tracking-tight" data-testid={`${testId}-title`}>{title}</h1>
        {right && <div className="flex shrink-0 items-center gap-2" data-testid={`${testId}-actions`}>{right}</div>}
      </div>
    </header>
    {subtitle && <p className="page-subtitle" data-testid={`${testId}-subtitle`}>{subtitle}</p>}
    <div className="h-3" aria-hidden="true" />
  </>;
}

export function IconButton({ children, className, ...props }) {
  return <button type="button" className={cn("grid h-10 w-10 place-items-center rounded-full bg-surface text-fg transition-transform active:scale-90", className)} {...props}>{children}</button>;
}

export function Splash() {
  return <div className="grid min-h-[60vh] place-items-center text-fg2" data-testid="splash"><Loader2 className="animate-spin" size={26} /></div>;
}
