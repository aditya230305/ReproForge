"use client";

import { Moon, Sun } from "lucide-react";
import { useTheme } from "./ThemeProvider";

export function ThemeToggle({ className = "" }) {
  const { theme, toggleTheme } = useTheme();
  const next = theme === "light" ? "dark" : "light";
  return (
    <button type="button" onClick={toggleTheme} aria-label={`Switch to ${next} mode`} title={`Switch to ${next} mode`} className={`rf-theme-button grid h-9 w-9 place-items-center rounded-md border ${className}`}>
      {theme === "light" ? <Moon size={16} /> : <Sun size={16} />}
    </button>
  );
}
