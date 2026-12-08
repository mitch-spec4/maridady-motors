"use client";

import { Moon, Sun } from "lucide-react";

/** Switches between light (default) and dark mode and remembers the choice on this device. */
export function ThemeToggle() {
  return (
    <button
      type="button"
      aria-label="Switch between light and dark mode"
      onClick={() => {
        const light = document.documentElement.classList.toggle("light");
        try {
          localStorage.setItem("theme", light ? "light" : "dark");
        } catch {}
      }}
      className="grid size-11 place-items-center rounded-md text-silver transition-colors hover:bg-white/5 hover:text-white"
    >
      <Moon aria-hidden className="size-4 [.light_&]:hidden" />
      <Sun aria-hidden className="hidden size-4 [.light_&]:block" />
    </button>
  );
}
