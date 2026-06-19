"use client";

import { useEffect, type ReactNode } from "react";

type AppDialogProps = {
  open: boolean;
  title: string;
  children: ReactNode;
  footer?: ReactNode;
  maxWidthClassName?: string;
  onClose: () => void;
};

export function AppDialog({
  open,
  title,
  children,
  footer,
  maxWidthClassName = "max-w-lg",
  onClose,
}: AppDialogProps) {
  useEffect(() => {
    if (!open) {
      return;
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        onClose();
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [onClose, open]);

  if (!open) {
    return null;
  }

  return (
    <div
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-6"
      onMouseDown={onClose}
      role="dialog"
    >
      <section
        className={`w-full overflow-hidden rounded-2xl border border-white/10 bg-zinc-900 text-zinc-100 shadow-2xl shadow-black/50 ${maxWidthClassName}`}
        onMouseDown={(event) => event.stopPropagation()}
      >
        <header className="flex items-center justify-between border-b border-white/10 bg-zinc-950/70 px-4 py-3">
          <h2 className="text-sm font-semibold tracking-tight text-zinc-100">
            {title}
          </h2>
          <button
            aria-label="Close dialog"
            className="flex size-7 items-center justify-center rounded-md border border-white/10 text-zinc-500 hover:bg-white/5 hover:text-zinc-100"
            onClick={onClose}
            type="button"
          >
            x
          </button>
        </header>
        <div className="max-h-[72vh] overflow-auto px-4 py-4 text-sm leading-6 text-zinc-400">
          {children}
        </div>
        <footer className="flex items-center justify-end gap-2 border-t border-white/10 bg-zinc-950/45 px-4 py-3">
          {footer ?? (
            <button
              className="rounded-lg border border-white/10 bg-zinc-100 px-3 py-2 text-xs font-semibold text-zinc-950 hover:bg-white"
              onClick={onClose}
              type="button"
            >
              OK
            </button>
          )}
        </footer>
      </section>
    </div>
  );
}
