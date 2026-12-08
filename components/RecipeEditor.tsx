"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import {
  baseUnitOf,
  computeRecipe,
  createId,
  pricePerBaseOf,
} from "@/lib/calc";
import {
  formatPercent,
  formatRupiah,
  formatRupiahPrecise,
} from "@/lib/format";
import { useApp } from "@/lib/store";
import type { Ingredient, Recipe } from "@/lib/types";
import {
  Button,
  Eyebrow,
  Field,
  Modal,
  StatusBadge,
  cn,
} from "./ui";

interface DraftItem {
  id: string;
  ingredientId: string;
  qty: string;
}

interface Draft {
  name: string;
  yieldQty: string;
  yieldUnit: string;
  yieldNote: string;
  targetMargin: string;
  sellingPrice: string;
  packagingPerUnit: string;
  energyCost: string;
  items: DraftItem[];
}

const newDraft: Draft = {
  name: "",
  yieldQty: "1",
  yieldUnit: "loyang",
  yieldNote: "",
  targetMargin: "35",
  sellingPrice: "",
  packagingPerUnit: "0",
  energyCost: "0",
  items: [],
};

function draftFrom(recipe: Recipe | null): Draft {
  if (!recipe) return { ...newDraft, items: [] };
  return {
    name: recipe.name,
    yieldQty: String(recipe.yieldQty),
    yieldUnit: recipe.yieldUnit,
    yieldNote: recipe.yieldNote,
    targetMargin: String(recipe.targetMargin),
    sellingPrice: String(recipe.sellingPrice),
    packagingPerUnit: String(recipe.packagingPerUnit),
    energyCost: String(recipe.energyCost),
    items: recipe.items.map((item) => ({
      id: item.id,
      ingredientId: item.ingredientId,
      qty: String(item.qty),
    })),
  };
}

function parseNumber(value: string): number {
  const parsed = Number(value.replace(",", "."));
  return Number.isFinite(parsed) ? parsed : 0;
}

export function RecipeEditor({
  recipe,
  onClose,
}: {
  recipe: Recipe | null;
  onClose: () => void;
}) {
  const { data, saveRecipe, notify } = useApp();
  const [draft, setDraft] = useState<Draft>(() => draftFrom(recipe));
  const [errors, setErrors] = useState<Record<string, string>>({});

  const parsedRecipe = useMemo<Recipe>(() => {
    const now = new Date().toISOString();
    return {
      id: recipe?.id ?? "draft",
      name: draft.name,
      yieldQty: parseNumber(draft.yieldQty),
      yieldUnit: draft.yieldUnit,
      yieldNote: draft.yieldNote,
      targetMargin: parseNumber(draft.targetMargin),
      sellingPrice: parseNumber(draft.sellingPrice),
      packagingPerUnit: parseNumber(draft.packagingPerUnit),
      energyCost: parseNumber(draft.energyCost),
      items: draft.items.map((item) => ({
        id: item.id,
        ingredientId: item.ingredientId,
        qty: parseNumber(item.qty),
      })),
      prevHpp: recipe?.prevHpp ?? null,
      createdAt: recipe?.createdAt ?? now,
      updatedAt: now,
    };
  }, [draft, recipe]);

  const cost = useMemo(
    () => computeRecipe(parsedRecipe, data.ingredients),
    [parsedRecipe, data.ingredients],
  );

  const ingredientMap = useMemo(
    () =>
      new Map(
        data.ingredients.map((ingredient) => [ingredient.id, ingredient]),
      ),
    [data.ingredients],
  );

  function updateDraft(patch: Partial<Draft>) {
    setDraft((current) => ({ ...current, ...patch }));
  }

  function updateItem(id: string, patch: Partial<DraftItem>) {
    setDraft((current) => ({
      ...current,
      items: current.items.map((item) =>
        item.id === id ? { ...item, ...patch } : item,
      ),
    }));
  }

  function removeItem(id: string) {
    setDraft((current) => ({
      ...current,
      items: current.items.filter((item) => item.id !== id),
    }));
  }

  function addItem() {
    const used = new Set(draft.items.map((item) => item.ingredientId));
    const next = data.ingredients.find((ingredient) => !used.has(ingredient.id));
    if (!next) {
      notify("Semua bahan sudah masuk ke komposisi.", "warning");
      return;
    }
    setDraft((current) => ({
      ...current,
      items: [
        ...current.items,
        { id: createId("item"), ingredientId: next.id, qty: "" },
      ],
    }));
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextErrors: Record<string, string> = {};
    const yieldQty = parseNumber(draft.yieldQty);
    const targetMargin = parseNumber(draft.targetMargin);
    const sellingPrice = parseNumber(draft.sellingPrice);

    if (!draft.name.trim()) nextErrors.name = "Nama produk wajib diisi.";
    if (yieldQty <= 0) nextErrors.yieldQty = "Hasil jadi harus lebih dari 0.";
    if (!draft.yieldUnit.trim()) nextErrors.yieldUnit = "Satuan jual wajib diisi.";
    if (targetMargin <= 0 || targetMargin >= 100) {
      nextErrors.targetMargin = "Target margin harus antara 1–99%.";
    }
    if (sellingPrice < 0) {
      nextErrors.sellingPrice = "Harga jual tidak boleh negatif.";
    }

    const validItems = draft.items.filter(
      (item) => item.ingredientId && parseNumber(item.qty) > 0,
    );
    if (validItems.length === 0) {
      nextErrors.items = "Isi minimal satu bahan dengan takaran di atas 0.";
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    const now = new Date().toISOString();
    const next: Recipe = {
      id: recipe?.id ?? createId("rec"),
      name: draft.name.trim(),
      yieldQty,
      yieldUnit: draft.yieldUnit.trim(),
      yieldNote: draft.yieldNote.trim(),
      targetMargin,
      sellingPrice,
      packagingPerUnit: Math.max(0, parseNumber(draft.packagingPerUnit)),
      energyCost: Math.max(0, parseNumber(draft.energyCost)),
      items: validItems.map((item) => ({
        id: item.id,
        ingredientId: item.ingredientId,
        qty: parseNumber(item.qty),
      })),
      prevHpp: recipe?.prevHpp ?? null,
      createdAt: recipe?.createdAt ?? now,
      updatedAt: now,
    };

    saveRecipe(next);
    notify(`Resep ${next.name} disimpan.`, "success");
    onClose();
  }

  return (
    <Modal
      open
      onClose={onClose}
      wide
      title={recipe ? "Ubah resep" : "Tambah resep"}
      description="Susun komposisi per satu kali adonan. HPP dan saran harga dihitung langsung saat Anda mengetik."
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Batal
          </Button>
          <Button variant="primary" type="submit" form="recipe-form">
            Simpan resep
          </Button>
        </>
      }
    >
      <form id="recipe-form" onSubmit={handleSubmit} className="space-y-6">
        {Object.keys(errors).length > 0 ? (
          <p className="rounded-[1.25rem] border border-danger/20 bg-danger-soft/70 px-3.5 py-2.5 text-[12px] leading-5 text-danger">
            Periksa kembali isian yang ditandai.
          </p>
        ) : null}

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_250px]">
          <div className="space-y-6">
            <section className="space-y-4">
              <Eyebrow>Identitas produk</Eyebrow>

              <Field label="Nama produk">
                <input
                  className="field"
                  value={draft.name}
                  onChange={(event) => updateDraft({ name: event.target.value })}
                  placeholder="Contoh: Brownies Panggang Sekat 20x20"
                  autoFocus
                />
                {errors.name ? (
                  <span className="mt-1 block text-[11.5px] text-danger">
                    {errors.name}
                  </span>
                ) : null}
              </Field>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <Field label="Jumlah unit jual">
                  <input
                    className="field tnum"
                    type="number"
                    min="0"
                    step="any"
                    inputMode="decimal"
                    value={draft.yieldQty}
                    onChange={(event) =>
                      updateDraft({ yieldQty: event.target.value })
                    }
                  />
                  {errors.yieldQty ? (
                    <span className="mt-1 block text-[11.5px] text-danger">
                      {errors.yieldQty}
                    </span>
                  ) : null}
                </Field>
                <Field label="Satuan jual">
                  <input
                    className="field"
                    value={draft.yieldUnit}
                    onChange={(event) =>
                      updateDraft({ yieldUnit: event.target.value })
                    }
                    placeholder="loyang / box / pcs"
                  />
                  {errors.yieldUnit ? (
                    <span className="mt-1 block text-[11.5px] text-danger">
                      {errors.yieldUnit}
                    </span>
                  ) : null}
                </Field>
                <Field label="Target margin (%)">
                  <input
                    className="field tnum"
                    type="number"
                    min="1"
                    max="99"
                    step="any"
                    inputMode="decimal"
                    value={draft.targetMargin}
                    onChange={(event) =>
                      updateDraft({ targetMargin: event.target.value })
                    }
                  />
                  {errors.targetMargin ? (
                    <span className="mt-1 block text-[11.5px] text-danger">
                      {errors.targetMargin}
                    </span>
                  ) : null}
                </Field>
                <Field label={`Harga jual / ${draft.yieldUnit || "unit"}`}>
                  <input
                    className="field tnum"
                    type="number"
                    min="0"
                    step="any"
                    inputMode="decimal"
                    value={draft.sellingPrice}
                    onChange={(event) =>
                      updateDraft({ sellingPrice: event.target.value })
                    }
                    placeholder="65000"
                  />
                  {errors.sellingPrice ? (
                    <span className="mt-1 block text-[11.5px] text-danger">
                      {errors.sellingPrice}
                    </span>
                  ) : null}
                </Field>
              </div>

              <Field
                label="Catatan hasil (opsional)"
                hint="Contoh: 25 potong, 1 loyang tulban, isi 3 kue + air."
              >
                <input
                  className="field"
                  value={draft.yieldNote}
                  onChange={(event) =>
                    updateDraft({ yieldNote: event.target.value })
                  }
                  placeholder="25 potong"
                />
              </Field>
            </section>

            <section className="space-y-4 border-t border-ink/10 pt-5">
              <Eyebrow>Biaya tambahan</Eyebrow>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Field
                  label={`Biaya kemasan / ${draft.yieldUnit || "unit"}`}
                  hint="Dus, mika, dan stiker. Dikalikan jumlah hasil jadi."
                >
                  <input
                    className="field tnum"
                    type="number"
                    min="0"
                    step="any"
                    inputMode="decimal"
                    value={draft.packagingPerUnit}
                    onChange={(event) =>
                      updateDraft({ packagingPerUnit: event.target.value })
                    }
                  />
                </Field>
                <Field
                  label="Gas / listrik per adonan"
                  hint="Biaya tambahan di luar bahan. Kosongkan jika gas sudah masuk komposisi."
                >
                  <input
                    className="field tnum"
                    type="number"
                    min="0"
                    step="any"
                    inputMode="decimal"
                    value={draft.energyCost}
                    onChange={(event) =>
                      updateDraft({ energyCost: event.target.value })
                    }
                  />
                </Field>
              </div>
            </section>

            <section className="space-y-3 border-t border-ink/10 pt-5">
              <div className="flex items-end justify-between gap-3">
                <div>
                  <Eyebrow>Komposisi bahan</Eyebrow>
                  <p className="mt-1 text-[11.5px] text-faint">
                    Takaran memakai satuan dasar: gram, mililiter, atau pcs.
                  </p>
                </div>
                <Button variant="secondary" size="sm" onClick={addItem}>
                  Tambah bahan
                </Button>
              </div>

              {draft.items.length === 0 ? (
                <div className="rounded-[1.5rem] border border-dashed border-ink/15 bg-ink/[0.025] px-4 py-8 text-center">
                  <p className="text-[12.5px] leading-5 text-muted">
                    Belum ada bahan. Tambahkan bahan dari master untuk
                    menghitung HPP.
                  </p>
                </div>
              ) : (
                <div className="space-y-2">
                  {draft.items.map((item) => {
                    const ingredient = ingredientMap.get(item.ingredientId);
                    const baseUnit = ingredient
                      ? baseUnitOf(ingredient.purchaseUnit)
                      : "gram";
                    const qty = parseNumber(item.qty);
                    const lineCost =
                      ingredient && qty > 0
                        ? qty * pricePerBaseOf(ingredient)
                        : 0;
                    const usedElsewhere = new Set(
                      draft.items
                        .filter((other) => other.id !== item.id)
                        .map((other) => other.ingredientId),
                    );
                    return (
                      <div
                        key={item.id}
                        className="animate-slide-up rounded-[1.35rem] border border-ink/10 bg-panel px-3 py-3"
                      >
                        <div className="flex items-center gap-2">
                          <IngredientSelect
                            options={data.ingredients}
                            value={item.ingredientId}
                            disabledIds={usedElsewhere}
                            onChange={(ingredientId) =>
                              updateItem(item.id, { ingredientId })
                            }
                          />
                          <button
                            type="button"
                            onClick={() => removeItem(item.id)}
                            aria-label="Hapus bahan dari komposisi"
                            title="Hapus bahan dari komposisi"
                            className="grid size-8 shrink-0 cursor-pointer place-items-center rounded-full text-faint transition-all duration-[320ms] ease-[cubic-bezier(0.32,0.72,0,1)] hover:bg-danger-soft hover:text-danger active:scale-95"
                          >
                            <TrashIcon className="size-3.5" />
                          </button>
                        </div>

                        <div className="mt-2 flex items-center gap-2">
                          <input
                            className="field tnum h-9 w-24"
                            type="number"
                            min="0"
                            step="any"
                            inputMode="decimal"
                            value={item.qty}
                            onChange={(event) =>
                              updateItem(item.id, { qty: event.target.value })
                            }
                            placeholder="0"
                            aria-label="Takaran pakai"
                          />
                          <span className="text-[11.5px] text-muted">
                            {baseUnit}
                          </span>
                          <span className="tnum ml-auto text-[12.5px] font-semibold text-ink">
                            {formatRupiah(lineCost)}
                          </span>
                        </div>

                        {ingredient ? (
                          <p className="tnum mt-1 text-[10.5px] text-faint">
                            {formatRupiahPrecise(pricePerBaseOf(ingredient))} /{" "}
                            {baseUnit} · {ingredient.category}
                          </p>
                        ) : null}
                      </div>
                    );
                  })}
                </div>
              )}

              {errors.items ? (
                <p className="mt-1.5 text-[11.5px] text-danger">
                  {errors.items}
                </p>
              ) : null}
            </section>
          </div>

          <aside className="lg:sticky lg:top-0 lg:self-start">
            <div className="rounded-[1.75rem] bg-ink/[0.035] p-4 ring-1 ring-ink/[0.05]">
              <div className="flex items-start justify-between gap-2">
                <Eyebrow>Ringkasan HPP</Eyebrow>
                <StatusBadge status={cost.status} />
              </div>

              <p className="mt-4 text-[10px] font-semibold uppercase tracking-[0.14em] text-muted">
                HPP per {draft.yieldUnit || "unit"}
              </p>
              <p
                key={cost.hppPerUnit}
                className="animate-highlight tnum mt-1 font-display text-[2.35rem] leading-none tracking-[-0.04em] text-ink"
              >
                {formatRupiah(cost.hppPerUnit)}
              </p>
              {parsedRecipe.yieldQty > 1 ? (
                <p className="tnum mt-1.5 text-[10.5px] text-faint">
                  total adonan {formatRupiah(cost.hppBatch)}
                </p>
              ) : null}

              <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-ink/10">
                <div
                  className={cn(
                    "h-full rounded-full transition-all duration-500",
                    cost.status === "AMAN"
                      ? "bg-accent"
                      : cost.status === "MENIPIS"
                        ? "bg-warn"
                        : "bg-danger",
                  )}
                  style={{
                    width: `${Math.min(100, Math.max(0, cost.margin))}%`,
                  }}
                />
              </div>
              <div className="mt-2 flex items-center justify-between gap-2">
                <span className="text-[11px] text-muted">Margin aktual</span>
                <span className="tnum text-[12.5px] font-semibold text-ink">
                  {formatPercent(cost.margin)}
                </span>
              </div>
              <p className="tnum mt-0.5 text-right text-[10px] text-faint">
                target {formatPercent(parsedRecipe.targetMargin)}
              </p>

              <dl className="mt-4 divide-y divide-ink/10 border-t border-ink/10">
                <SummaryRow
                  label="Biaya bahan"
                  value={formatRupiah(cost.ingredientCost)}
                />
                <SummaryRow
                  label="Gas / listrik"
                  value={formatRupiah(parsedRecipe.energyCost)}
                />
                <SummaryRow
                  label={`Kemasan (${parsedRecipe.yieldQty || 0} unit)`}
                  value={formatRupiah(cost.packagingTotal)}
                />
                <SummaryRow
                  label="Total modal adonan"
                  value={formatRupiah(cost.hppBatch)}
                  bold
                />
                <SummaryRow
                  label="Pendapatan / adonan"
                  value={formatRupiah(cost.revenueBatch)}
                />
                <SummaryRow
                  label="Laba / adonan"
                  value={formatRupiah(cost.profitBatch)}
                  valueClass={
                    cost.profitBatch < 0 ? "text-danger" : "text-accent"
                  }
                />
              </dl>

              <div className="mt-4 rounded-[1.25rem] bg-accent-soft/70 px-3.5 py-3">
                <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-accent/70">
                  Saran harga jual
                </p>
                <p className="tnum mt-1 text-[20px] font-semibold leading-none tracking-[-0.02em] text-accent">
                  {formatRupiah(cost.suggestedPrice)}
                </p>
                <p className="mt-1 text-[10px] leading-4 text-accent/60">
                  per {draft.yieldUnit || "unit"} · target{" "}
                  {formatPercent(parsedRecipe.targetMargin)}, dibulatkan ke
                  kelipatan Rp 500
                </p>
              </div>

              {parsedRecipe.sellingPrice > 0 &&
              parsedRecipe.sellingPrice < cost.hppPerUnit ? (
                <div className="mt-3 rounded-[1.25rem] border border-danger/20 bg-danger-soft/70 px-3 py-2.5">
                  <p className="text-[10.5px] leading-4 text-danger">
                    Harga jual saat ini di bawah HPP. Produk berpotensi rugi.
                  </p>
                </div>
              ) : null}
            </div>
          </aside>
        </div>
      </form>
    </Modal>
  );
}

function IngredientSelect({
  options,
  value,
  disabledIds,
  onChange,
}: {
  options: Ingredient[];
  value: string;
  disabledIds: Set<string>;
  onChange: (ingredientId: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const listId = useId();
  const selected = options.find((option) => option.id === value) ?? null;

  useEffect(() => {
    if (!open) return;
    function onPointerDown(event: PointerEvent) {
      if (!rootRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
        triggerRef.current?.focus();
      }
    }
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  return (
    <div ref={rootRef} className="relative min-w-0 flex-1">
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen((current) => !current)}
        onKeyDown={(event) => {
          if (event.key === "ArrowDown") {
            event.preventDefault();
            setOpen(true);
          }
        }}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        className="field flex h-9 w-full cursor-pointer items-center justify-between gap-2 text-left"
      >
        <span
          className={cn(
            "truncate text-[12.5px]",
            selected ? "text-ink" : "text-faint",
          )}
        >
          {selected?.name ?? "Pilih bahan"}
        </span>
        <ChevronDownIcon
          className={cn(
            "size-3.5 shrink-0 text-muted transition-transform duration-[320ms] ease-[cubic-bezier(0.32,0.72,0,1)]",
            open && "rotate-180",
          )}
        />
      </button>

      {open ? (
        <div className="absolute left-0 right-0 top-[calc(100%+0.35rem)] z-30 overflow-hidden rounded-[1.25rem] border border-ink/10 bg-panel shadow-[0_24px_60px_-30px_rgba(33,27,22,0.45)] ring-1 ring-ink/[0.04]">
          <div
            id={listId}
            role="listbox"
            aria-label="Pilih bahan"
            className="scrollbar-thin max-h-64 overflow-y-auto p-1.5"
          >
            {options.length === 0 ? (
              <p className="px-3 py-4 text-center text-[11.5px] text-faint">
                Belum ada bahan di master.
              </p>
            ) : (
              options.map((option) => {
                const isSelected = option.id === value;
                const isDisabled = disabledIds.has(option.id);
                return (
                  <button
                    key={option.id}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    aria-disabled={isDisabled}
                    disabled={isDisabled}
                    onClick={() => {
                      if (isDisabled) return;
                      onChange(option.id);
                      setOpen(false);
                      triggerRef.current?.focus();
                    }}
                    className={cn(
                      "flex w-full items-center justify-between gap-3 rounded-[0.9rem] px-3 py-2 text-left transition-colors duration-[240ms] ease-[cubic-bezier(0.32,0.72,0,1)]",
                      isSelected
                        ? "bg-accent-soft text-accent"
                        : "text-ink hover:bg-ink/[0.045]",
                      isDisabled &&
                        "cursor-not-allowed opacity-35 hover:bg-transparent",
                    )}
                  >
                    <span className="min-w-0">
                      <span className="block truncate text-[12px] font-medium">
                        {option.name}
                      </span>
                      <span
                        className={cn(
                          "tnum mt-0.5 block text-[10px]",
                          isSelected ? "text-accent/60" : "text-faint",
                        )}
                      >
                        {formatRupiahPrecise(pricePerBaseOf(option))} /{" "}
                        {baseUnitOf(option.purchaseUnit)} · {option.category}
                        {isDisabled ? " · sudah dipakai" : ""}
                      </span>
                    </span>
                    {isSelected ? (
                      <CheckIcon className="size-3.5 shrink-0" />
                    ) : null}
                  </button>
                );
              })
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}

function SummaryRow({
  label,
  value,
  bold,
  valueClass,
}: {
  label: string;
  value: string;
  bold?: boolean;
  valueClass?: string;
}) {
  return (
    <div className="flex items-center justify-between gap-2 py-1.5">
      <dt
        className={cn(
          "text-[11px]",
          bold ? "font-semibold text-ink" : "text-muted",
        )}
      >
        {label}
      </dt>
      <dd
        className={cn(
          "tnum text-[11.5px] font-medium",
          valueClass ?? "text-ink",
        )}
      >
        {value}
      </dd>
    </div>
  );
}

function ChevronDownIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      className={className}
    >
      <path d="m6 9 6 6 6-6" />
    </svg>
  );
}

function CheckIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      className={className}
    >
      <path d="m5 12 4.5 4.5L19 7" />
    </svg>
  );
}

function TrashIcon({ className }: { className?: string }) {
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
      <path d="M4 7h16" />
      <path d="M10 11v6" />
      <path d="M14 11v6" />
      <path d="M6 7l1 12h10l1-12" />
      <path d="M9 7V5h6v2" />
    </svg>
  );
}
