import { NavLink } from "react-router-dom";
import { CalendarDays, CheckSquare, GraduationCap, ListTodo, Sun } from "lucide-react";
import { cn } from "@/lib/utils";

const TABS = [
  { to: "/", label: "Heute", icon: Sun, id: "tab-today" },
  { to: "/uni", label: "Uni", icon: GraduationCap, id: "tab-uni" },
  { to: "/calendar", label: "Kalender", icon: CalendarDays, id: "tab-calendar" },
  { to: "/todos", label: "To-dos", icon: CheckSquare, id: "tab-todos" },
  { to: "/planner", label: "Planer", icon: ListTodo, id: "tab-planner" },
];

export function TabBar() {
  return (
    <nav className="app-nav inset-x-0 z-40 flex justify-center px-3 pointer-events-none" data-testid="tab-bar">
      <div className="pointer-events-auto flex items-center gap-0.5 rounded-full border border-line bg-surface/90 p-1 shadow-[0_4px_20px_rgba(0,0,0,0.3)] backdrop-blur-xl">
        {TABS.map(({ to, label, icon: Icon, id }) => (
          <NavLink key={to} to={to} end={to === "/"} data-testid={id}
            className={({ isActive }) => cn("flex min-w-[60px] flex-col items-center justify-center gap-0.5 rounded-full px-2.5 py-2 transition-colors duration-200 active:scale-95 sm:min-w-[72px] sm:px-3", isActive ? "bg-surface2 text-fg" : "text-fg2 hover:text-fg")}>
            <Icon size={20} strokeWidth={2} />
            <span className="text-[11px] font-medium">{label}</span>
          </NavLink>
        ))}
      </div>
    </nav>
  );
}
