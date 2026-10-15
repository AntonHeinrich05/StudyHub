import { useEffect } from "react";

/** Keyboard handling for iOS/Android PWA: exposes --kb and keeps focused inputs visible. */
export function useKeyboardViewport() {
  useEffect(() => {
    const vv = window.visualViewport;
    const root = document.documentElement;
    const update = () => {
      if (!vv) return;
      const kb = Math.max(0, Math.round(window.innerHeight - vv.height - vv.offsetTop));
      root.style.setProperty("--kb", `${kb < 60 ? 0 : kb}px`);
    };
    const onFocusIn = (e) => {
      const el = e.target;
      if (!(el instanceof HTMLElement) || !el.matches("input, textarea, select")) return;
      setTimeout(() => el.scrollIntoView({ block: "center", behavior: "smooth" }), 250);
    };
    const onFocusOut = () => setTimeout(() => {
      if (document.activeElement?.matches("input, textarea, select")) return;
      root.style.setProperty("--kb", "0px");
    }, 80);
    vv?.addEventListener("resize", update);
    vv?.addEventListener("scroll", update);
    document.addEventListener("focusin", onFocusIn);
    document.addEventListener("focusout", onFocusOut);
    update();
    return () => {
      vv?.removeEventListener("resize", update);
      vv?.removeEventListener("scroll", update);
      document.removeEventListener("focusin", onFocusIn);
      document.removeEventListener("focusout", onFocusOut);
    };
  }, []);
}
