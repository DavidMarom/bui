"use client";

import { useEffect, useState } from "react";

const messages = { idle: "Copy", copied: "Copied", failed: "Copy failed" };

export function CopyButton({ text, label }: { text: string; label: string }) {
  const [status, setStatus] = useState<keyof typeof messages>("idle");

  useEffect(() => {
    if (status === "idle") return;
    const timer = setTimeout(() => setStatus("idle"), 2000);
    return () => clearTimeout(timer);
  }, [status]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setStatus("copied");
    } catch {
      setStatus("failed");
    }
  }

  return (
    <button
      type="button"
      onClick={copy}
      className="h-9 rounded-full px-4 text-sm font-medium text-accent-text transition-colors hover:bg-line"
    >
      <span aria-live="polite">{messages[status]}</span>
      <span className="sr-only"> {label}</span>
    </button>
  );
}
