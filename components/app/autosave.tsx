"use client";

import { useEffect, useRef, useState } from "react";
import { Textarea } from "@/components/ui/textarea";

/**
 * Text box that saves shortly after typing stops, on blur, and on unmount.
 * While there are unsaved edits, incoming values never overwrite them.
 */
export function AutosaveText({ value, onSave, ...props }: Omit<React.ComponentProps<typeof Textarea>, "value" | "onChange"> & {
  value: string; onSave: (v: string) => Promise<boolean>;
}) {
  const [draft, setDraft] = useState<string | null>(null);
  const [status, setStatus] = useState<"idle" | "saving" | "saved" | "failed">("idle");
  const pending = useRef<string | null>(null);
  const queue = useRef<Promise<void>>(Promise.resolve());
  const save = useRef(onSave);
  useEffect(() => { save.current = onSave; });

  // Saves run one at a time: overlapping first saves would insert twice.
  function flush() {
    queue.current = queue.current.then(write);
  }

  async function write() {
    const text = pending.current;
    if (text === null) return;
    pending.current = null;
    setStatus("saving");
    const ok = await save.current(text);
    // on failure keep the draft on screen so nothing typed is lost
    if (pending.current === null && ok) setDraft(null);
    if (!ok && pending.current === null) pending.current = text;
    setStatus(ok ? "saved" : "failed");
  }

  useEffect(() => {
    if (draft === null) return;
    const id = setTimeout(() => flush(), 800);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- flush only reads refs
  }, [draft]);

  useEffect(() => () => {
    if (pending.current !== null) void save.current(pending.current);
  }, []);

  return (
    <div>
      <Textarea
        {...props} value={draft ?? value} onBlur={() => flush()}
        onChange={(e) => { pending.current = e.target.value; setDraft(e.target.value); }}
      />
      <p aria-live="polite" className="mt-1 h-4 text-xs text-muted-foreground">
        {status === "saving" ? "Saving…" : status === "saved" && draft === null ? "Saved" : status === "failed" ? "Not saved. Edit or click away to retry." : ""}
      </p>
    </div>
  );
}
