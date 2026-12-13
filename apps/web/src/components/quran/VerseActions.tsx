"use client";

import { useEffect, useRef, useState } from "react";

/** Copy link / copy verse for the single-verse page, with a polite status message. */
export function VerseActions({ copyText, path }: Readonly<{ copyText: string; path: string }>) {
  const [message, setMessage] = useState("");
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  async function copy(text: string, done: string) {
    try {
      await navigator.clipboard.writeText(text);
      setMessage(done);
    } catch {
      setMessage("Copy is unavailable in this browser");
    }
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setMessage(""), 2500);
  }

  return (
    <div className="qv-actions">
      <button className="qr-pill" onClick={() => void copy(`${window.location.origin}${path}`, "Link copied")} type="button">
        Copy link
      </button>
      <button className="qr-pill" onClick={() => void copy(copyText, "Verse copied")} type="button">
        Copy verse
      </button>
      <span aria-live="polite" className="qv-status" role="status">
        {message}
      </span>
    </div>
  );
}
