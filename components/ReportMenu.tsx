"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { downloadReportPdf, downloadReportXlsx } from "@/lib/report";
import { useApp } from "@/lib/store";
import { Button, cn } from "./ui";

type ReportFormat = "pdf" | "xlsx";

const formats: Array<{
  id: ReportFormat;
  label: string;
  description: string;
  badge: string;
}> = [
  {
    id: "pdf",
    label: "Laporan PDF",
    description: "Ringkasan, resep, bahan, dan komposisi siap cetak.",
    badge: "PDF",
  },
  {
    id: "xlsx",
    label: "Data Excel",
    description: "Empat lembar kerja terpisah untuk diolah lagi.",
    badge: "XLSX",
  },
];

export function ReportMenu() {
  const { data, notify } = useApp();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState<ReportFormat | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;

    function handlePointer(event: MouseEvent) {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }

    function handleKey(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
        triggerRef.current?.focus();
      }
    }

    document.addEventListener("mousedown", handlePointer);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handlePointer);
      document.removeEventListener("keydown", handleKey);
    };
  }, [open]);

  const run = useCallback(
    async (format: ReportFormat) => {
      if (busy) return;
      setBusy(format);
      setOpen(false);
      try {
        if (format === "pdf") {
          await downloadReportPdf(data);
        } else {
          await downloadReportXlsx(data);
        }
        notify(
          format === "pdf"
            ? "Laporan PDF berhasil diunduh."
            : "Laporan Excel berhasil diunduh.",
          "success",
        );
      } catch (error) {
        notify(
          error instanceof Error
            ? `Gagal membuat laporan: ${error.message}`
            : "Gagal membuat laporan. Coba lagi.",
          "danger",
        );
      } finally {
        setBusy(null);
      }
    },
    [busy, data, notify],
  );

  return (
    <div ref={rootRef} className="relative">
      <Button
        ref={triggerRef}
        variant="secondary"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-controls="report-menu"
        disabled={busy !== null}
        className="gap-1.5"
      >
        {busy ? "Menyiapkan..." : "Ekspor laporan"}
        <svg
          viewBox="0 0 16 16"
          fill="none"
          aria-hidden="true"
          className={cn(
            "h-3 w-3 transition-transform duration-150",
            open && "rotate-180",
          )}
        >
          <path
            d="m4 6 4 4 4-4"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </Button>

      {open ? (
        <div
          id="report-menu"
          role="menu"
          aria-label="Pilih format laporan"
          className="absolute left-0 top-[calc(100%+0.55rem)] z-50 w-72 max-w-[calc(100vw-2rem)] overflow-hidden rounded-[1.5rem] border border-ink/10 bg-panel p-1.5 shadow-[0_28px_70px_-38px_rgba(33,27,22,0.5)] sm:left-auto sm:right-0"
        >
          <p className="px-3 pb-1.5 pt-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-faint">
            Unduh laporan lengkap
          </p>
          {formats.map((format) => (
            <button
              key={format.id}
              type="button"
              role="menuitem"
              disabled={busy !== null}
              onClick={() => void run(format.id)}
              className="flex w-full cursor-pointer items-start gap-3 rounded-[1.1rem] px-3 py-2.5 text-left transition-colors duration-[320ms] ease-[cubic-bezier(0.32,0.72,0,1)] hover:bg-accent-soft focus-visible:bg-accent-soft focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50"
            >
              <span className="mt-0.5 inline-flex h-7 w-11 shrink-0 items-center justify-center text-[9px] font-bold tracking-[0.12em] text-accent">
                {format.badge}
              </span>
              <span className="min-w-0">
                <span className="block text-[13px] font-semibold text-ink">
                  {format.label}
                </span>
                <span className="mt-0.5 block text-[11.5px] leading-4 text-muted">
                  {format.description}
                </span>
              </span>
            </button>
          ))}
          <p className="border-t border-ink/10 px-3 pb-1.5 pt-2 text-[10.5px] leading-4 text-faint">
            Data diproses di perangkat ini dan tidak dikirim ke server.
          </p>
        </div>
      ) : null}
    </div>
  );
}
