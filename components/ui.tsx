"use client";

import { useCallback, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import type { MarginStatus } from "@/lib/types";

export function cn(...classes: Array<string | false | null | undefined>) {
  return classes.filter(Boolean).join(" ");
}

export function Bezel({
  children,
  className,
  innerClassName,
}: {
  children: React.ReactNode;
  className?: string;
  innerClassName?: string;
}) {
  return (
    <div
      className={cn(
        "rounded-[2rem] bg-ink/[0.045] p-1.5 ring-1 ring-ink/[0.06]",
        className,
      )}
    >
      <div
        className={cn(
          "h-full rounded-[calc(2rem-0.375rem)] bg-panel shadow-[inset_0_1px_0_rgba(255,255,255,0.9)] dark:shadow-[inset_0_1px_0_rgba(255,248,238,0.06)]",
          innerClassName,
        )}
      >
        {children}
      </div>
    </div>
  );
}

export function Eyebrow({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center text-[10px] font-semibold uppercase tracking-[0.2em] text-muted",
        className,
      )}
    >
      {children}
    </span>
  );
}

type ButtonVariant =
  | "primary"
  | "secondary"
  | "ghost"
  | "danger"
  | "edit"
  | "dangerSolid";
type ButtonSize = "sm" | "md";

const buttonVariants: Record<ButtonVariant, string> = {
  primary:
    "border border-accent bg-accent text-panel shadow-[0_18px_36px_-24px_rgba(39,66,53,0.65)] hover:bg-accent-mid active:bg-[#1c3329] dark:active:bg-[#8fbc9f]",
  secondary:
    "border border-ink/10 bg-panel/80 text-ink hover:border-ink/15 hover:bg-panel active:bg-panel",
  ghost:
    "border border-transparent bg-transparent text-muted hover:bg-ink/[0.045] hover:text-ink active:bg-ink/[0.07]",
  danger:
    "border border-danger/20 bg-danger-soft/80 text-danger hover:bg-danger-soft active:bg-[#f0d9d2] dark:active:bg-[#4a2a23]",
  edit:
    "border border-accent/15 bg-accent-soft text-accent hover:bg-[#dbe7dd] active:bg-[#d1e0d5] dark:hover:bg-[#2a3a31] dark:active:bg-[#32463a]",
  dangerSolid:
    "border border-danger bg-danger text-panel hover:bg-[#873127] active:bg-[#742a21] dark:hover:bg-[#ea9f8e] dark:active:bg-[#d07f6e]",
};

const buttonSizes: Record<ButtonSize, string> = {
  sm: "h-8 px-3 text-[12px]",
  md: "h-10 px-5 text-[13px]",
};

export function Button({
  variant = "secondary",
  size = "md",
  className,
  type = "button",
  ...props
}: React.ComponentPropsWithRef<"button"> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
}) {
  return (
    <button
      type={type}
      className={cn(
        "inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-full font-medium transition-all duration-[320ms] ease-[cubic-bezier(0.32,0.72,0,1)] active:scale-[0.98] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:cursor-not-allowed disabled:opacity-40",
        buttonVariants[variant],
        buttonSizes[size],
        className,
      )}
      {...props}
    />
  );
}

/* ─── Status Badge ─────────────────────────────────────────────────────── */

const statusStyles: Record<MarginStatus, string> = {
  AMAN: "text-accent",
  MENIPIS: "text-warn",
  KRITIS: "text-danger",
};

const statusLabels: Record<MarginStatus, string> = {
  AMAN: "Aman",
  MENIPIS: "Menipis",
  KRITIS: "Kritis",
};

export function StatusBadge({ status }: { status: MarginStatus }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 whitespace-nowrap text-[10.5px] font-semibold",
        statusStyles[status],
      )}
    >
      <span aria-hidden className="size-1.5 rounded-full bg-current" />
      {statusLabels[status]}
    </span>
  );
}

/* ─── Field ────────────────────────────────────────────────────────────── */

export function Field({
  label,
  hint,
  children,
  className,
}: {
  label: string;
  hint?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <label className={cn("block", className)}>
      <span className="mb-1.5 block text-[11.5px] font-semibold tracking-[0.01em] text-muted">
        {label}
      </span>
      {children}
      {hint ? (
        <span className="mt-1.5 block text-[11.5px] leading-4 text-faint">
          {hint}
        </span>
      ) : null}
    </label>
  );
}

/* ─── Section Heading ──────────────────────────────────────────────────── */

export function SectionHeading({
  kicker,
  title,
  description,
  actions,
}: {
  kicker?: string;
  title: string;
  description?: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
      <div>
        {kicker ? (
          <Eyebrow className="mb-3">{kicker}</Eyebrow>
        ) : null}
        <h1 className="font-display text-[clamp(2.35rem,4vw,3.8rem)] font-medium leading-[0.98] tracking-[-0.045em] text-ink">
          {title}
        </h1>
        {description ? (
          <p className="mt-3 max-w-2xl text-[13px] leading-6 text-muted">
            {description}
          </p>
        ) : null}
      </div>
      {actions ? (
        <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>
      ) : null}
    </div>
  );
}

/* ─── Empty State ──────────────────────────────────────────────────────── */

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="rounded-[1.5rem] border border-dashed border-ink/15 bg-ink/[0.025] px-6 py-14 text-center">
      <p className="font-display text-[1.35rem] leading-tight text-ink">{title}</p>
      <p className="mx-auto mt-2 max-w-sm text-[12.5px] leading-5 text-muted">
        {description}
      </p>
      {action ? <div className="mt-5 flex justify-center">{action}</div> : null}
    </div>
  );
}

/* ─── Modal ────────────────────────────────────────────────────────────── */

export function Modal({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  wide = false,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  wide?: boolean;
}) {
  const [closing, setClosing] = useState(false);

  const handleClose = useCallback(() => {
    setClosing(true);
    setTimeout(() => {
      setClosing(false);
      onClose();
    }, 180);
  }, [onClose]);

  useEffect(() => {
    if (!open) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") handleClose();
    }
    document.addEventListener("keydown", onKeyDown);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [open, handleClose]);

  if (!open) return null;

  const content = (
    <div
      className={cn(
        "fixed inset-0 z-50 flex items-end justify-center bg-black/45 backdrop-blur-md sm:items-center sm:p-6",
        closing ? "animate-backdrop-out" : "animate-backdrop-in",
      )}
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) handleClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={cn(
          "flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-[2rem] bg-panel ring-1 ring-ink/10 shadow-[0_40px_100px_-40px_rgba(33,27,22,0.55)] sm:max-h-[86dvh] sm:rounded-[2rem]",
          wide ? "sm:max-w-3xl" : "sm:max-w-lg",
          closing
            ? "animate-modal-out sm:animate-modal-out animate-modal-mobile-out"
            : "animate-modal-mobile-in sm:animate-modal-in",
        )}
      >
        {/* Header */}
        <div className="flex shrink-0 items-start justify-between gap-4 border-b border-ink/10 px-5 py-4">
          <div>
            <h2 className="font-display text-[1.35rem] leading-tight tracking-[-0.02em] text-ink">
              {title}
            </h2>
            {description ? (
              <p className="mt-1 text-[12px] leading-4 text-muted">
                {description}
              </p>
            ) : null}
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="shrink-0 cursor-pointer rounded-full px-3 py-1.5 text-[11.5px] font-medium text-muted transition-colors duration-[320ms] ease-[cubic-bezier(0.32,0.72,0,1)] hover:bg-ink/[0.05] hover:text-ink active:scale-95"
          >
            Tutup
          </button>
        </div>

        {/* Body */}
        <div className="scrollbar-thin min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-5">
          {children}
        </div>

        {/* Footer */}
        {footer ? (
          <div
            className="flex shrink-0 flex-col-reverse gap-2 border-t border-ink/10 bg-ink/[0.02] px-5 py-3 sm:flex-row sm:justify-end"
            style={{ paddingBottom: "calc(0.75rem + env(safe-area-inset-bottom))" }}
          >
            {footer}
          </div>
        ) : null}
      </div>
    </div>
  );

  return typeof document !== "undefined"
    ? createPortal(content, document.body)
    : content;
}
