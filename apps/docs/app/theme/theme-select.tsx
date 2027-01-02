"use client";

import { Monitor, Moon, Sun } from "lucide-react";
import { useSyncExternalStore } from "react";

import {
  readThemePreference,
  setThemePreference,
  subscribeToTheme,
  themePreferences,
  type ThemePreference,
} from "./theme";

const options = {
  light: { icon: Sun, label: "Light" },
  dark: { icon: Moon, label: "Dark" },
  system: { icon: Monitor, label: "System" },
} as const;

/**
 * A native select laid over its own label. The server cannot know the choice, so it sends a label
 * for each and CSS shows the one named on `<html>`, which is right before React starts.
 */
export function ThemeSelect() {
  const preference = useSyncExternalStore<ThemePreference>(
    subscribeToTheme,
    readThemePreference,
    () => "system",
  );

  return (
    <span className="theme-select">
      <select
        aria-label="Theme"
        autoComplete="off"
        onChange={({ target }) => {
          const next = themePreferences.find((option) => option === target.value);
          if (next) setThemePreference(next);
        }}
        value={preference}
      >
        {themePreferences.map((option) => (
          <option key={option} value={option}>
            {options[option].label}
          </option>
        ))}
      </select>
      {themePreferences.map((option) => {
        const { icon: Icon, label } = options[option];
        return (
          <span aria-hidden="true" data-option={option} key={option}>
            <Icon size={18} />
            <span>{label}</span>
          </span>
        );
      })}
    </span>
  );
}
