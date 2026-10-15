import { Outlet } from "react-router-dom";
import { createPortal } from "react-dom";
import { TabBar } from "./TabBar";
import { useKeyboardViewport } from "@/hooks/useKeyboardViewport";

export default function AppShell() {
  useKeyboardViewport();
  const overlay = document.getElementById("app-overlay");
  return (
    <div className="min-h-full bg-canvas text-fg" data-testid="app-shell">
      <main className="pb-tabbar mx-auto w-full max-w-lg px-4 sm:px-6 md:max-w-3xl lg:max-w-6xl">
        <Outlet />
      </main>
      {overlay && createPortal(<TabBar />, overlay)}
    </div>
  );
}
