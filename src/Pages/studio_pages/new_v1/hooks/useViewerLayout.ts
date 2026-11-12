import { useCallback, useEffect, useState } from "react";

const STORAGE_KEY = "vls-studio-viewer-expanded";

/**
 * Where the 3D studio sits: inside the CRM layout (menu and header still visible) or expanded over the whole
 * window. The designer's last choice is remembered on this computer; Esc returns to the CRM layout.
 * Height inside the layout: 100vh minus the CRM header, set with the CSS variable --studio-top-offset (default 64px).
 */
export const useViewerLayout = () => {
  const [isExpanded, setIsExpanded] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem(STORAGE_KEY) === "true";
    } catch {
      return false;
    }
  });
  const setExpanded = useCallback((expanded: boolean) => {
    setIsExpanded(expanded);
    try {
      window.localStorage.setItem(STORAGE_KEY, String(expanded));
    } catch {
      // Private windows may refuse storage; the choice then lasts for this visit only.
    }
  }, []);
  useEffect(() => {
    if (!isExpanded) return;
    const leaveOnEscape = (keyboardEvent: KeyboardEvent) => {
      const isTyping = keyboardEvent.target instanceof HTMLInputElement || keyboardEvent.target instanceof HTMLTextAreaElement || keyboardEvent.target instanceof HTMLSelectElement;
      if (keyboardEvent.key === "Escape" && !isTyping && !document.querySelector("[aria-modal='true']")) setExpanded(false);
    };
    window.addEventListener("keydown", leaveOnEscape);
    return () => window.removeEventListener("keydown", leaveOnEscape);
  }, [isExpanded, setExpanded]);
  const containerClassName = isExpanded
    ? "fixed inset-0 z-40 flex flex-col bg-slate-50"
    : "relative flex h-[calc(100vh-var(--studio-top-offset,64px))] min-h-[560px] flex-col overflow-hidden rounded-xl border border-ash-light bg-slate-50";
  return { isExpanded, setExpanded, toggle: () => setExpanded(!isExpanded), containerClassName };
};
