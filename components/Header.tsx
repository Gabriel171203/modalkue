"use client";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { Guide } from "./Guide";
import { ThemeToggle } from "./ThemeToggle";
import { Button, Modal, cn } from "./ui";

export type TabId = "ringkasan" | "bahan" | "resep" | "simulasi";

export const TABS: { id: TabId; label: string; desc: string }[] = [
  {
    id: "ringkasan",
    label: "Ringkasan",
    desc: "Kesehatan margin produk",
  },
  {
    id: "bahan",
    label: "Bahan Baku",
    desc: "Harga & stok bahan",
  },
  {
    id: "resep",
    label: "Resep",
    desc: "Komposisi dan HPP",
  },
  {
    id: "simulasi",
    label: "Simulasi",
    desc: "Dampak kenaikan harga",
  },
];

export function Header({
  active,
  onChange,
  onReset,
}: {
  active: TabId;
  onChange: (tab: TabId) => void;
  onReset: () => void;
}) {
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      setScrolled(window.scrollY > 10);
    };
    const onScroll = () => {
      if (!frame) frame = window.requestAnimationFrame(update);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    frame = window.requestAnimationFrame(update);
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <>
      <header
        className={cn(
          "sticky top-0 z-40 px-3 transition-[padding] duration-[320ms] ease-[cubic-bezier(0.32,0.72,0,1)] sm:px-4",
          scrolled ? "pt-2 sm:pt-2.5" : "pt-3 sm:pt-4",
        )}
      >
        <div className="mx-auto max-w-[1200px]">
          <div
            className={cn(
              "glass-nav flex items-center justify-between gap-2 rounded-full transition-[padding] duration-[320ms] ease-[cubic-bezier(0.32,0.72,0,1)]",
              scrolled
                ? "glass-nav-strong px-2 py-1.5 sm:px-2.5"
                : "px-2.5 py-2 sm:px-3",
            )}
          >
            <div className="flex min-w-0 items-center gap-2">
              <span
                role="img"
                aria-label="ModalKue"
                className={cn(
                  "logo-mark block shrink-0 rounded-lg bg-no-repeat transition-[height] duration-[320ms] ease-[cubic-bezier(0.32,0.72,0,1)]",
                  scrolled ? "h-6 sm:h-7" : "h-7 sm:h-8",
                )}
                style={{
                  aspectRatio: "532 / 130",
                  backgroundSize: "112% auto",
                  backgroundPosition: "50% 50%",
                }}
              />
            </div>

            <nav aria-label="Navigasi utama" className="hidden md:block">
              <TabNav
                active={active}
                onChange={onChange}
                variant="desktop"
                condensed={scrolled}
              />
            </nav>

            <div className="flex shrink-0 items-center gap-1">
              <ThemeToggle className={scrolled ? "size-8" : "size-9"} />
              <button
                type="button"
                onClick={() => setGuideOpen(true)}
                aria-label="Panduan penggunaan"
                title="Panduan penggunaan"
                className={cn(
                  "grid cursor-pointer place-items-center rounded-full text-muted transition-all duration-[320ms] ease-[cubic-bezier(0.32,0.72,0,1)] hover:bg-ink/[0.05] hover:text-ink active:scale-95",
                  scrolled ? "size-8" : "size-9",
                )}
              >
                <HelpIcon className="size-4" />
              </button>
              <button
                type="button"
                onClick={() => setConfirmOpen(true)}
                aria-label="Reset data"
                title="Reset data contoh"
                className={cn(
                  "grid cursor-pointer place-items-center rounded-full text-muted transition-all duration-[320ms] ease-[cubic-bezier(0.32,0.72,0,1)] hover:bg-danger-soft hover:text-danger active:scale-95",
                  scrolled ? "size-8" : "size-9",
                )}
              >
                <ResetIcon className="size-4" />
              </button>
            </div>
          </div>
        </div>
      </header>

      <nav
        aria-label="Navigasi utama"
        className="fixed inset-x-0 bottom-0 z-40 px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] md:hidden"
      >
        <div className="mx-auto w-full max-w-md">
          <TabNav active={active} onChange={onChange} variant="dock" />
        </div>
      </nav>

      <Modal
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        title="Reset data contoh?"
        description="Semua data yang telah Anda masukkan akan hilang dan digantikan data contoh bawaan."
        footer={
          <>
            <Button variant="ghost" onClick={() => setConfirmOpen(false)}>
              Batal
            </Button>
            <Button
              variant="danger"
              onClick={() => {
                setConfirmOpen(false);
                onReset();
              }}
            >
              Ya, reset sekarang
            </Button>
          </>
        }
      >
        <div className="rounded-[1.5rem] border border-warn/20 bg-warn-soft/70 px-4 py-3.5">
          <p className="text-[13px] font-semibold text-warn">
            Tindakan ini tidak dapat dibatalkan
          </p>
          <p className="mt-1 text-[12.5px] leading-5 text-warn/80">
            Resep dan bahan yang sudah Anda simpan di perangkat ini akan dihapus
            semua dan digantikan dengan data contoh home bakery.
          </p>
        </div>
      </Modal>

      <Guide
        open={guideOpen}
        onClose={() => setGuideOpen(false)}
        onNavigate={(tab) => {
          setGuideOpen(false);
          onChange(tab);
        }}
      />
    </>
  );
}

function TabNav({
  active,
  onChange,
  variant,
  condensed = false,
}: {
  active: TabId;
  onChange: (tab: TabId) => void;
  variant: "desktop" | "dock";
  condensed?: boolean;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [indicator, setIndicator] = useState<{
    left: number;
    top: number;
    width: number;
    height: number;
  } | null>(null);

  const measure = useCallback(() => {
    const container = containerRef.current;
    if (!container) return;
    const el = container.querySelector<HTMLButtonElement>(
      `[data-tab="${active}"]`,
    );
    if (!el) return;
    setIndicator({
      left: el.offsetLeft,
      top: el.offsetTop,
      width: el.offsetWidth,
      height: el.offsetHeight,
    });
  }, [active]);

  useLayoutEffect(() => {
    measure();
  }, [measure, condensed]);

  useEffect(() => {
    window.addEventListener("resize", measure);
    const observer = new ResizeObserver(measure);
    if (containerRef.current) observer.observe(containerRef.current);
    document.fonts?.ready.then(measure).catch(() => {});
    return () => {
      window.removeEventListener("resize", measure);
      observer.disconnect();
    };
  }, [measure]);

  const isDock = variant === "dock";

  return (
    <div
      ref={containerRef}
      className={cn(
        "relative flex",
        isDock
          ? "glass-nav w-full items-stretch gap-1 rounded-[1.4rem] p-1.5"
          : "items-center gap-1",
      )}
    >
      {indicator ? (
        <span
          aria-hidden="true"
          className={cn(
            "pointer-events-none absolute z-0 bg-accent shadow-[0_14px_28px_-18px_rgba(0,0,0,0.6)]",
            isDock ? "rounded-[1.05rem]" : "rounded-full",
            "transition-[transform,width,height] duration-[420ms] ease-[cubic-bezier(0.32,0.72,0,1)] motion-reduce:transition-none",
          )}
          style={{
            transform: `translate3d(${indicator.left}px, ${indicator.top}px, 0)`,
            width: indicator.width,
            height: indicator.height,
          }}
        />
      ) : null}

      {TABS.map((tab) => {
        const isActive = active === tab.id;
        return (
          <button
            key={tab.id}
            type="button"
            data-tab={tab.id}
            onClick={() => onChange(tab.id)}
            aria-current={isActive ? "page" : undefined}
            title={tab.desc}
            className={cn(
              "relative z-10 cursor-pointer font-semibold transition-colors duration-[320ms] ease-[cubic-bezier(0.32,0.72,0,1)] active:scale-[0.97]",
              isDock
                ? "flex flex-1 flex-col items-center justify-center gap-1 rounded-[1.05rem] px-1 py-2 text-[10.5px] leading-none"
                : cn(
                    "whitespace-nowrap rounded-full text-[12.5px]",
                    condensed ? "px-3 py-1.5 text-[12px]" : "px-3.5 py-2",
                  ),
              isActive ? "text-panel" : "text-muted hover:text-ink",
            )}
          >
            {isDock ? <NavIcon tab={tab.id} className="size-[18px]" /> : null}
            <span className="max-w-full truncate">{tab.label}</span>
          </button>
        );
      })}
    </div>
  );
}

/* ─── Nav icons ─────────────────────────────────────────────────────────── */

function NavIcon({ tab, className }: { tab: TabId; className?: string }) {
  const common = {
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.6,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true,
    className,
  };

  switch (tab) {
    case "ringkasan":
      return (
        <svg {...common}>
          <rect x="3" y="3" width="7" height="9" rx="1.5" />
          <rect x="14" y="3" width="7" height="5" rx="1.5" />
          <rect x="14" y="11" width="7" height="10" rx="1.5" />
          <rect x="3" y="15" width="7" height="6" rx="1.5" />
        </svg>
      );
    case "bahan":
      return (
        <svg {...common}>
          <path d="M21 8l-9-5-9 5 9 5 9-5z" />
          <path d="M3 8v8l9 5 9-5V8" />
          <path d="M12 13v8" />
        </svg>
      );
    case "resep":
      return (
        <svg {...common}>
          <path d="M6 3h13a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z" />
          <path d="M4 17a2 2 0 0 1 2-2h14" />
          <path d="M9 7h6" />
          <path d="M9 11h6" />
        </svg>
      );
    case "simulasi":
      return (
        <svg {...common}>
          <path d="M3 17l6-6 4 4 7-7" />
          <path d="M14 8h6v6" />
        </svg>
      );
  }
}

/* ─── Icons ─────────────────────────────────────────────────────────────── */

function HelpIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      className={className}
    >
      <circle cx="12" cy="12" r="9" />
      <path d="M9.5 9.2a2.5 2.5 0 1 1 3.4 2.3c-.6.3-.9.8-.9 1.5v.5" />
      <path d="M12 17h.01" />
    </svg>
  );
}

function ResetIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      className={className}
    >
      <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
      <path d="M3 3v5h5" />
    </svg>
  );
}
