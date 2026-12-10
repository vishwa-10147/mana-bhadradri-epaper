"use client";

import { useState } from "react";

export type Slot = "lead" | "top" | "section";

// A small picture of the home page: tap the place where this story should appear.
// Sends form fields "slot" (radio) and "breaking" (checkbox).
export default function PlacePicker({ slot: initial, breaking: initialBreaking, title, section, hasVideo }: {
  slot: Slot; breaking: boolean; title: string; section: string; hasVideo: boolean;
}) {
  const [slot, setSlot] = useState<Slot>(initial);
  const [breaking, setBreaking] = useState(initialBreaking);
  const headline = title.trim() || "Your story";

  const box = (on: boolean) =>
    `relative flex cursor-pointer flex-col justify-center rounded border-2 p-2 text-center text-xs leading-tight ${
      on ? "border-red-600 bg-red-50 font-semibold text-red-800" : "border-dashed border-gray-300 bg-white text-gray-500"
    }`;
  const pick = (value: Slot, label: string, className: string, extra?: React.ReactNode) => (
    <label className={`${box(slot === value)} ${className}`}>
      <input type="radio" name="slot" value={value} checked={slot === value} onChange={() => setSlot(value)} className="sr-only" />
      <span>{slot === value ? "✓ " : ""}{label}</span>
      {slot === value && <span className="mt-1 line-clamp-2 font-normal">{headline}</span>}
      {extra}
    </label>
  );
  const auto = (label: string, on: boolean, className = "") => (
    <div className={`rounded border p-2 text-center text-xs leading-tight ${on ? "border-green-600 bg-green-50 text-green-800" : "border-gray-200 bg-gray-50 text-gray-400"} ${className}`}>
      {on ? "✓ " : ""}{label}
    </div>
  );

  return (
    <fieldset className="flex min-w-0 flex-col gap-2 rounded border p-3">
      <legend className="px-1 font-medium">Where should this story appear? Tap a box.</legend>
      <div className="flex flex-col gap-1.5 rounded bg-gray-100 p-2" aria-label="Home page layout">
        <div className="rounded bg-blue-900 px-2 py-1 text-xs text-white">Home page · logo and menu</div>
        <label className={`${box(breaking)} !flex-row !justify-start gap-2 !bg-yellow-200`}>
          <input type="checkbox" name="breaking" checked={breaking} onChange={(e) => setBreaking(e.target.checked)} className="h-4 w-4 shrink-0" />
          <span className="text-left">BREAKING NEWS ticker {breaking ? "(your story scrolls here)" : "(tap to add)"}</span>
        </label>
        <div className="grid grid-cols-3 gap-1.5">
          {pick("lead", "Main headline", "col-span-2 row-span-2 min-h-24")}
          {pick("top", "Top stories", "min-h-11")}
          {auto("Latest news list (every story)", true, "min-h-11 flex items-center justify-center")}
        </div>
        {auto(hasVideo ? "Videos strip (because it has a YouTube link)" : "Videos strip (only if you add a YouTube link)", hasVideo)}
        {pick("section", `Only in the “${section}” block`, "min-h-11")}
      </div>
      <p className="text-xs text-gray-500">
        Every story also shows in its section (“{section}”) and in the latest news list. Only one story is the main headline: the newest one you put there.
      </p>
    </fieldset>
  );
}
