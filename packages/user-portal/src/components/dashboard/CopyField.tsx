"use client";
import { useState } from "react";

export default function CopyField({ value }: { value: string }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      /* ignore */
    }
  }

  return (
    <div className="flex items-stretch gap-2">
      <code
        dir="ltr"
        className="flex-1 truncate rounded-lg bg-black/40 border border-white/10 px-3 py-2.5 font-mono text-xs text-neon-cyan"
      >
        {value}
      </code>
      <button
        onClick={() => void copy()}
        className={`shrink-0 rounded-lg px-4 text-sm font-medium transition ${
          copied
            ? "bg-neon-lime/20 text-neon-lime border border-neon-lime/40"
            : "btn-ghost"
        }`}
      >
        {copied ? "✓ نُسخ" : "نسخ"}
      </button>
    </div>
  );
}
