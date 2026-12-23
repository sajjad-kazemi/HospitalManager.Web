"use client";

import { Moon, Sun } from "lucide-react";
import { useEffect, useState } from "react";

export function ThemeSwitch() {
  const [dark, setDark] = useState(false);
  useEffect(() => {
    const sync = () => {
      const active = document.documentElement.dataset.theme === "dark";
      setDark(active);
      document.querySelector('meta[name="theme-color"]')?.setAttribute("content", active ? "#0e191e" : "#f4f8f7");
    };
    sync();
    const observer = new MutationObserver(sync);
    observer.observe(document.documentElement, { attributeFilter: ["data-theme"] });
    return () => observer.disconnect();
  }, []);

  function toggle() {
    const theme = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = theme;
    try { localStorage.setItem("hospital.theme", theme); } catch { /* Use this page only. */ }
  }

  return <button type="button" className="theme-switch" role="switch" aria-label="حالت تاریک"
    aria-checked={dark} title={dark ? "تغییر به حالت روشن" : "تغییر به حالت تاریک"} onClick={toggle}>
    <Sun size={17} aria-hidden /><Moon size={17} aria-hidden />
  </button>;
}
