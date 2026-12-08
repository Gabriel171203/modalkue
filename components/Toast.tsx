"use client";

import { useEffect, useState } from "react";
import { useApp, type ToastState } from "@/lib/store";

const toneStyles: Record<
  ToastState["tone"],
  { bar: string; label: string; labelColor: string }
> = {
  default: {
    bar: "bg-on-dark/40",
    label: "Info",
    labelColor: "text-on-dark-muted",
  },
  success: {
    bar: "bg-on-dark-accent",
    label: "Berhasil",
    labelColor: "text-on-dark-accent",
  },
  warning: {
    bar: "bg-on-dark-warn",
    label: "Perhatian",
    labelColor: "text-on-dark-warn",
  },
  danger: {
    bar: "bg-on-dark-danger",
    label: "Gagal",
    labelColor: "text-on-dark-danger",
  },
};

const TOAST_DURATION = 5000;

export function Toast() {
  const { toast, dismissToast } = useApp();
  if (!toast) return null;
  return (
    <ToastItem
      key={toast.id}
      toast={toast}
      onDismiss={dismissToast}
    />
  );
}

function ToastItem({
  toast,
  onDismiss,
}: {
  toast: ToastState;
  onDismiss: () => void;
}) {
  const [exiting, setExiting] = useState(false);

  useEffect(() => {
    const exitTimer = window.setTimeout(() => {
      setExiting(true);
    }, TOAST_DURATION);
    const removeTimer = window.setTimeout(() => {
      onDismiss();
    }, TOAST_DURATION + 240);
    return () => {
      window.clearTimeout(exitTimer);
      window.clearTimeout(removeTimer);
    };
  }, [onDismiss]);

  const style = toneStyles[toast.tone];

  function handleDismiss() {
    setExiting(true);
    setTimeout(onDismiss, 240);
  }

  return (
    <div
      className="pointer-events-none fixed inset-x-0 bottom-24 z-50 flex justify-center px-4 sm:bottom-6"
      role="status"
      aria-live="polite"
    >
      <div
        className={`glass-dark pointer-events-auto w-full max-w-sm overflow-hidden rounded-[1.35rem] shadow-[0_28px_70px_-30px_rgba(33,27,22,0.65)] ${
          exiting ? "animate-toast-out" : "animate-toast-in"
        }`}
      >
        <div
          className={`h-[3px] w-full ${style.bar} animate-countdown opacity-70`}
          style={{ animationDuration: `${TOAST_DURATION}ms` }}
        />

        <div className="flex items-start gap-3 px-4 py-3">
          <div className="flex-1">
            <p
              className={`text-[10px] font-semibold uppercase tracking-[0.14em] ${style.labelColor}`}
            >
              {style.label}
            </p>
            <p className="mt-0.5 text-[12.5px] leading-5 text-on-dark">
              {toast.message}
            </p>
          </div>

          <button
            type="button"
            onClick={handleDismiss}
            aria-label="Tutup notifikasi"
            className="shrink-0 cursor-pointer rounded-full px-2 py-1 text-[11px] font-medium text-on-dark-muted transition-colors duration-[320ms] ease-[cubic-bezier(0.32,0.72,0,1)] hover:bg-on-dark/10 hover:text-on-dark active:scale-95"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
}
