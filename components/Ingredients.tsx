"use client";

import { useMemo, useState } from "react";
import {
  baseUnitOf,
  pricePerBaseOf,
  PURCHASE_UNITS,
  recipesUsingIngredient,
  unitFactorOf,
} from "@/lib/calc";
import {
  formatDate,
  formatNumber,
  formatRupiah,
  formatRupiahPrecise,
  formatTime,
} from "@/lib/format";
import { localDateKey, type PriceSyncState } from "@/lib/prices";
import { useApp, type IngredientInput } from "@/lib/store";
import type { Category, Ingredient, Unit } from "@/lib/types";
import {
  Bezel,
  Button,
  EmptyState,
  Eyebrow,
  Field,
  Modal,
  SectionHeading,
  cn,
} from "./ui";

const CATEGORIES: Category[] = [
  "Bahan Utama",
  "Kemasan",
  "Energi/Operasional",
];

interface Draft {
  name: string;
  category: Category;
  purchaseQty: string;
  purchaseUnit: Unit;
  purchasePrice: string;
}

const emptyDraft: Draft = {
  name: "",
  category: "Bahan Utama",
  purchaseQty: "",
  purchaseUnit: "gram",
  purchasePrice: "",
};

function draftFrom(ingredient: Ingredient): Draft {
  return {
    name: ingredient.name,
    category: ingredient.category,
    purchaseQty: String(ingredient.purchaseQty),
    purchaseUnit: ingredient.purchaseUnit,
    purchasePrice: String(ingredient.purchasePrice),
  };
}

export function Ingredients() {
  const {
    data,
    updateIngredient,
    deleteIngredient,
    notify,
    priceSync,
    priceSyncing,
    autoPriceSync,
    setAutoPriceSync,
    syncPrices,
  } = useApp();
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<Category | "Semua">("Semua");
  const [editorOpen, setEditorOpen] = useState(false);
  const [editing, setEditing] = useState<Ingredient | null>(null);
  const [draft, setDraft] = useState<Draft>(emptyDraft);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [deleteTarget, setDeleteTarget] = useState<Ingredient | null>(null);

  const filtered = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    return data.ingredients.filter((ingredient) => {
      const matchQuery =
        normalized.length === 0 ||
        ingredient.name.toLowerCase().includes(normalized) ||
        ingredient.category.toLowerCase().includes(normalized);
      const matchCategory =
        category === "Semua" || ingredient.category === category;
      return matchQuery && matchCategory;
    });
  }, [data.ingredients, query, category]);

  const usage = useMemo(() => {
    const map = new Map<string, number>();
    for (const ingredient of data.ingredients) {
      map.set(
        ingredient.id,
        recipesUsingIngredient(data.recipes, ingredient.id).length,
      );
    }
    return map;
  }, [data.ingredients, data.recipes]);

  const categoryCounts = useMemo(() => {
    const counts = new Map<Category, number>();
    for (const ingredient of data.ingredients) {
      counts.set(ingredient.category, (counts.get(ingredient.category) ?? 0) + 1);
    }
    return counts;
  }, [data.ingredients]);

  function openAdd() {
    setEditing(null);
    setDraft(emptyDraft);
    setErrors({});
    setEditorOpen(true);
  }

  function openEdit(ingredient: Ingredient) {
    setEditing(ingredient);
    setDraft(draftFrom(ingredient));
    setErrors({});
    setEditorOpen(true);
  }

  function closeEditor() {
    setEditorOpen(false);
    setEditing(null);
    setErrors({});
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const qty = Number(draft.purchaseQty.replace(",", "."));
    const price = Number(draft.purchasePrice.replace(",", "."));
    const nextErrors: Record<string, string> = {};
    if (!draft.name.trim()) nextErrors.name = "Nama bahan wajib diisi.";
    if (!Number.isFinite(qty) || qty <= 0) {
      nextErrors.purchaseQty = "Jumlah beli harus lebih dari 0.";
    }
    if (!Number.isFinite(price) || price < 0) {
      nextErrors.purchasePrice = "Harga beli tidak boleh negatif.";
    }
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    const input: IngredientInput = {
      name: draft.name.trim(),
      category: draft.category,
      purchaseQty: qty,
      purchaseUnit: draft.purchaseUnit,
      purchasePrice: price,
    };
    const result = updateIngredient(input, editing?.id);

    if (!editing) {
      notify(`Bahan ${input.name} ditambahkan.`, "success");
    } else if (result.priceChanged && result.affected > 0) {
      notify(
        `Harga ${input.name} diperbarui. ${result.affected} resep terdampak.`,
        "warning",
      );
    } else if (result.priceChanged) {
      notify(`Harga ${input.name} diperbarui.`, "success");
    } else {
      notify(`Bahan ${input.name} diperbarui.`, "success");
    }

    closeEditor();
  }

  function confirmDelete() {
    if (!deleteTarget) return;
    const result = deleteIngredient(deleteTarget.id);
    if (!result.ok) {
      notify(result.reason ?? "Bahan tidak dapat dihapus.", "danger");
    } else {
      notify(`Bahan ${deleteTarget.name} dihapus.`, "success");
    }
    setDeleteTarget(null);
  }

  const previewQty = Number(draft.purchaseQty.replace(",", ".")) || 0;
  const previewPrice = Number(draft.purchasePrice.replace(",", ".")) || 0;
  const previewBaseQty = previewQty * unitFactorOf(draft.purchaseUnit);
  const previewPerBase = previewBaseQty > 0 ? previewPrice / previewBaseQty : 0;
  const previewUnit = baseUnitOf(draft.purchaseUnit);

  return (
    <div className="space-y-8">
      <SectionHeading
        kicker="Inventaris harga pasar"
        title="Master bahan baku"
        description="Catat harga kemasan yang Anda beli. Sistem mengonversi ke satuan dasar terkecil dan menghitung ulang semua resep yang memakai bahan ini."
        actions={
          <Button variant="primary" onClick={openAdd}>
            Tambah bahan
          </Button>
        }
      />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <Bezel className="lg:col-span-8" innerClassName="overflow-hidden">
          <div className="border-b border-ink/10 px-5 py-4">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <Eyebrow>Ledger bahan</Eyebrow>
                <h2 className="mt-2 font-display text-[1.7rem] leading-tight tracking-[-0.03em] text-ink">
                  Harga bahan baku
                </h2>
              </div>
              <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:items-center">
                <input
                  type="search"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Cari nama bahan…"
                  className="field h-10 w-full sm:w-60"
                  aria-label="Cari bahan"
                />
                <select
                  value={category}
                  onChange={(event) =>
                    setCategory(event.target.value as Category | "Semua")
                  }
                  className="field h-10 w-full sm:hidden"
                  aria-label="Filter kategori bahan"
                >
                  <option value="Semua">Semua kategori</option>
                  {CATEGORIES.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="mt-4 hidden items-center gap-1.5 sm:flex">
              {(["Semua", ...CATEGORIES] as Array<Category | "Semua">).map(
                (item) => (
                  <button
                    key={item}
                    type="button"
                    onClick={() => setCategory(item)}
                    className={cn(
                      "h-8 cursor-pointer whitespace-nowrap rounded-full px-3 text-[12px] font-semibold transition-all duration-[320ms] ease-[cubic-bezier(0.32,0.72,0,1)] active:scale-[0.97]",
                      category === item
                        ? "bg-accent text-panel"
                        : "text-muted hover:bg-ink/[0.045] hover:text-ink",
                    )}
                  >
                    {item}
                  </button>
                ),
              )}
            </div>
          </div>

          {filtered.length === 0 ? (
            <div className="p-5">
              <EmptyState
                title="Bahan tidak ditemukan"
                description="Ubah kata kunci atau tambahkan bahan baru ke master."
                action={
                  <Button variant="primary" onClick={openAdd}>
                    Tambah bahan
                  </Button>
                }
              />
            </div>
          ) : (
            <>
              <div className="hidden md:block">
                <table className="w-full border-collapse text-left">
                  <thead>
                    <tr className="border-b border-ink/10 bg-ink/[0.025]">
                      <Th className="w-[30%]">Bahan</Th>
                      <Th className="w-[15%]">Kemasan beli</Th>
                      <Th className="w-[15%] text-right">Harga beli</Th>
                      <Th className="w-[17%] text-right">
                        Harga / satuan dasar
                      </Th>
                      <Th className="w-[12%]">Dipakai</Th>
                      <Th className="w-[11%] text-right">Aksi</Th>
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.map((ingredient) => {
                      const perBase = pricePerBaseOf(ingredient);
                      const baseUnit = baseUnitOf(ingredient.purchaseUnit);
                      return (
                        <tr
                          key={ingredient.id}
                          className="border-b border-ink/10 transition-colors duration-[320ms] ease-[cubic-bezier(0.32,0.72,0,1)] last:border-0 hover:bg-ink/[0.025]"
                        >
                          <td className="px-4 py-4 align-top">
                            <p className="text-[13px] font-semibold leading-5 text-ink">
                              {ingredient.name}
                            </p>
                            <p className="mt-0.5 text-[11px] text-faint">
                              {ingredient.category}
                            </p>
                          </td>
                          <td className="tnum px-4 py-4 align-top text-[12.5px] text-muted">
                            {formatNumber(ingredient.purchaseQty)}{" "}
                            {ingredient.purchaseUnit}
                          </td>
                          <td className="tnum whitespace-nowrap px-4 py-4 text-right align-top text-[12.5px] text-ink">
                            {formatRupiah(ingredient.purchasePrice)}
                          </td>
                          <td className="whitespace-nowrap px-4 py-4 text-right align-top">
                            <p className="tnum text-[13px] font-semibold text-accent">
                              {formatRupiahPrecise(perBase)}
                              <span className="font-normal text-muted">
                                {" "}
                                / {baseUnit}
                              </span>
                            </p>
                            <p className="tnum mt-0.5 text-[10.5px] text-faint">
                              {formatTime(ingredient.updatedAt)}
                            </p>
                          </td>
                          <td className="tnum px-4 py-4 align-top text-[12.5px] text-muted">
                            {usage.get(ingredient.id) ?? 0} resep
                          </td>
                          <td className="px-4 py-4 align-top">
                            <div className="flex justify-end gap-1">
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => openEdit(ingredient)}
                              >
                                Ubah
                              </Button>
                              <button
                                type="button"
                                onClick={() => setDeleteTarget(ingredient)}
                                aria-label={`Hapus ${ingredient.name}`}
                                title={`Hapus ${ingredient.name}`}
                                className="grid size-8 cursor-pointer place-items-center rounded-full text-faint transition-all duration-[320ms] ease-[cubic-bezier(0.32,0.72,0,1)] hover:bg-danger-soft hover:text-danger active:scale-95"
                              >
                                <TrashIcon className="size-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div className="divide-y divide-ink/10 md:hidden">
                {filtered.map((ingredient) => {
                  const perBase = pricePerBaseOf(ingredient);
                  const baseUnit = baseUnitOf(ingredient.purchaseUnit);
                  return (
                    <article key={ingredient.id} className="px-4 py-4">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <h3 className="text-[13.5px] font-semibold leading-5 text-ink">
                            {ingredient.name}
                          </h3>
                          <p className="mt-0.5 text-[10.5px] text-faint">
                            {ingredient.category}
                          </p>
                        </div>
                        <div className="shrink-0 text-right">
                          <p className="tnum text-[13px] font-semibold text-accent">
                            {formatRupiahPrecise(perBase)}
                          </p>
                          <p className="text-[10.5px] font-normal text-muted">
                            / {baseUnit}
                          </p>
                        </div>
                      </div>

                      <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 border-t border-ink/10 pt-3">
                        <div>
                          <dt className="text-[10px] font-semibold uppercase tracking-[0.12em] text-muted">
                            Kemasan beli
                          </dt>
                          <dd className="tnum mt-0.5 text-[12.5px] text-ink">
                            {formatNumber(ingredient.purchaseQty)}{" "}
                            {ingredient.purchaseUnit}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-[10px] font-semibold uppercase tracking-[0.12em] text-muted">
                            Harga beli
                          </dt>
                          <dd className="tnum mt-0.5 text-[12.5px] text-ink">
                            {formatRupiah(ingredient.purchasePrice)}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-[10px] font-semibold uppercase tracking-[0.12em] text-muted">
                            Dipakai
                          </dt>
                          <dd className="tnum mt-0.5 text-[12.5px] text-ink">
                            {usage.get(ingredient.id) ?? 0} resep
                          </dd>
                        </div>
                        <div>
                          <dt className="text-[10px] font-semibold uppercase tracking-[0.12em] text-muted">
                            Diperbarui
                          </dt>
                          <dd className="mt-0.5 text-[11px] text-muted">
                            {formatTime(ingredient.updatedAt)}
                          </dd>
                        </div>
                      </dl>

                      <div className="mt-3 flex gap-2">
                        <Button
                          variant="secondary"
                          size="sm"
                          className="flex-1"
                          onClick={() => openEdit(ingredient)}
                        >
                          Perbarui harga
                        </Button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(ingredient)}
                          aria-label={`Hapus ${ingredient.name}`}
                          className="grid size-8 cursor-pointer place-items-center rounded-full text-faint transition-all duration-[320ms] ease-[cubic-bezier(0.32,0.72,0,1)] hover:bg-danger-soft hover:text-danger active:scale-95"
                        >
                          <TrashIcon className="size-3.5" />
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            </>
          )}
        </Bezel>

        <aside className="space-y-4 lg:col-span-4">
          <PriceSyncCard
            state={priceSync}
            syncing={priceSyncing}
            auto={autoPriceSync}
            onToggleAuto={setAutoPriceSync}
            onSync={() => void syncPrices({ manual: true })}
          />

          <Bezel innerClassName="p-5">
            <Eyebrow>Ringkasan kategori</Eyebrow>
            <div className="mt-4 space-y-3">
              {CATEGORIES.map((item) => (
                <div
                  key={item}
                  className="flex items-center justify-between gap-3 border-b border-ink/10 pb-2.5 last:border-0 last:pb-0"
                >
                  <span className="text-[12px] text-muted">{item}</span>
                  <span className="tnum text-[12px] font-semibold text-ink">
                    {categoryCounts.get(item) ?? 0}
                  </span>
                </div>
              ))}
            </div>
          </Bezel>

          <Bezel innerClassName="p-5">
            <Eyebrow>Catatan harga</Eyebrow>
            <p className="mt-3 font-display text-[1.45rem] leading-tight tracking-[-0.02em] text-ink">
              Harga per satuan dasar
            </p>
            <p className="mt-2 text-[12px] leading-5 text-muted">
              Semua resep memakai harga per gram, mililiter, atau pcs. Perbarui
              harga kemasan di sini, lalu HPP seluruh resep terkait dihitung
              ulang otomatis.
            </p>
          </Bezel>
        </aside>
      </div>

      <Modal
        open={editorOpen}
        onClose={closeEditor}
        title={editing ? "Perbarui bahan" : "Tambah bahan"}
        description={
          editing
            ? "Ubah harga beli saat belanja mingguan. Semua resep terkait dihitung ulang."
            : "Masukkan data kemasan yang biasa Anda beli di pasar atau toko bahan."
        }
        footer={
          <>
            <Button variant="ghost" onClick={closeEditor}>
              Batal
            </Button>
            <Button variant="primary" type="submit" form="ingredient-form">
              {editing ? "Simpan perubahan" : "Tambah bahan"}
            </Button>
          </>
        }
      >
        <form id="ingredient-form" onSubmit={handleSubmit} className="space-y-4">
          <Field label="Nama bahan">
            <input
              className="field"
              value={draft.name}
              onChange={(event) =>
                setDraft((current) => ({ ...current, name: event.target.value }))
              }
              placeholder="Contoh: Telur Ayam Negeri"
              autoFocus
            />
            {errors.name ? (
              <span className="mt-1 block text-[11.5px] text-danger">
                {errors.name}
              </span>
            ) : null}
          </Field>

          <Field label="Kategori">
            <select
              className="field"
              value={draft.category}
              onChange={(event) =>
                setDraft((current) => ({
                  ...current,
                  category: event.target.value as Category,
                }))
              }
            >
              {CATEGORIES.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </Field>

          <div className="grid grid-cols-2 gap-3">
            <Field label="Jumlah beli">
              <input
                className="field tnum"
                type="number"
                min="0"
                step="any"
                inputMode="decimal"
                value={draft.purchaseQty}
                onChange={(event) =>
                  setDraft((current) => ({
                    ...current,
                    purchaseQty: event.target.value,
                  }))
                }
                placeholder="1000"
              />
              {errors.purchaseQty ? (
                <span className="mt-1 block text-[11.5px] text-danger">
                  {errors.purchaseQty}
                </span>
              ) : null}
            </Field>
            <Field label="Satuan beli">
              <select
                className="field"
                value={draft.purchaseUnit}
                onChange={(event) =>
                  setDraft((current) => ({
                    ...current,
                    purchaseUnit: event.target.value as Unit,
                  }))
                }
              >
                {PURCHASE_UNITS.map((unit) => (
                  <option key={unit} value={unit}>
                    {unit}
                  </option>
                ))}
              </select>
            </Field>
          </div>

          <Field label="Harga beli total">
            <div className="relative">
              <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[12px] text-muted">
                Rp
              </span>
              <input
                className="field tnum pl-9"
                type="number"
                min="0"
                step="any"
                inputMode="decimal"
                value={draft.purchasePrice}
                onChange={(event) =>
                  setDraft((current) => ({
                    ...current,
                    purchasePrice: event.target.value,
                  }))
                }
                placeholder="28000"
              />
            </div>
            {errors.purchasePrice ? (
              <span className="mt-1 block text-[11.5px] text-danger">
                {errors.purchasePrice}
              </span>
            ) : null}
          </Field>

          <div className="rounded-[1.5rem] bg-accent-soft/70 px-4 py-3.5">
            <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-accent/70">
              Hasil konversi otomatis
            </p>
            <p className="tnum mt-2 text-[22px] font-semibold text-accent">
              {formatRupiahPrecise(previewPerBase)}
              <span className="text-[13px] font-normal text-accent/60">
                {" "}
                / {previewUnit}
              </span>
            </p>
            <p className="tnum mt-1.5 text-[11.5px] leading-4 text-accent/70">
              {formatNumber(previewQty)} {draft.purchaseUnit} ={" "}
              {formatNumber(previewBaseQty)} {previewUnit}
              {editing ? (
                <>
                  {" "}
                  · dipakai di{" "}
                  {recipesUsingIngredient(data.recipes, editing.id).length}{" "}
                  resep
                </>
              ) : null}
            </p>
          </div>
        </form>
      </Modal>

      <Modal
        open={deleteTarget !== null}
        onClose={() => setDeleteTarget(null)}
        title="Hapus bahan?"
        description={
          deleteTarget
            ? `${deleteTarget.name} akan dihapus dari master bahan.`
            : undefined
        }
        footer={
          <>
            <Button variant="ghost" onClick={() => setDeleteTarget(null)}>
              Batal
            </Button>
            <Button variant="danger" onClick={confirmDelete}>
              Hapus bahan
            </Button>
          </>
        }
      >
        <p className="text-[13px] leading-5 text-muted">
          Bahan yang masih dipakai resep tidak bisa dihapus. Hapus dulu dari
          komposisi resep terkait agar riwayat HPP tetap konsisten.
        </p>
      </Modal>
    </div>
  );
}

function Th({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <th
      className={cn(
        "px-4 py-2.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-muted",
        className,
      )}
    >
      {children}
    </th>
  );
}

function PriceSyncCard({
  state,
  syncing,
  auto,
  onToggleAuto,
  onSync,
}: {
  state: PriceSyncState | null;
  syncing: boolean;
  auto: boolean;
  onToggleAuto: (value: boolean) => void;
  onSync: () => void;
}) {
  const isToday = state?.lastSyncDate === localDateKey();
  const sourceLabel =
    state?.source === "api" ? "API harga pasar" : "Simulasi harian";
  const detail = state
    ? `${sourceLabel} · ${state.changed} bahan disesuaikan`
    : auto
      ? "Akan dicek otomatis setiap hari"
      : "Pengecekan otomatis sedang nonaktif";

  return (
    <Bezel innerClassName="p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <Eyebrow>Market pulse</Eyebrow>
          <p className="mt-3 font-display text-[1.55rem] leading-tight tracking-[-0.02em] text-ink">
            {state
              ? `Harga ${isToday ? "hari ini" : formatDate(state.syncedAt)}`
              : "Belum disinkronkan"}
          </p>
        </div>
        <span
          className={cn(
            "grid size-10 shrink-0 place-items-center rounded-full",
            state?.error
              ? "bg-danger-soft text-danger"
              : "bg-accent-soft text-accent",
          )}
        >
          <SyncIcon className={cn("size-5", syncing && "animate-spin")} />
        </span>
      </div>

      <p className="mt-2 text-[12px] leading-5 text-muted">
        {state?.error ? state.error : detail}
      </p>

      <div className="mt-5 flex items-center justify-between gap-3 rounded-[1.25rem] bg-ink/[0.035] px-3.5 py-3">
        <div>
          <p className="text-[12px] font-semibold text-ink">
            Sinkronisasi otomatis
          </p>
          <p className="text-[10.5px] text-faint">
            {auto ? "Setiap hari" : "Nonaktif"}
          </p>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={auto}
          aria-label={
            auto
              ? "Matikan sinkronisasi harga otomatis"
              : "Aktifkan sinkronisasi harga otomatis"
          }
          onClick={() => onToggleAuto(!auto)}
          className={cn(
            "relative h-5 w-9 cursor-pointer rounded-full border transition-colors duration-[320ms] ease-[cubic-bezier(0.32,0.72,0,1)]",
            auto
              ? "border-accent/30 bg-accent"
              : "border-line-strong bg-ink/10",
          )}
        >
          <span
            className={cn(
              "absolute left-0.5 top-[3px] size-3.5 rounded-full bg-panel shadow-sm transition-transform duration-[320ms] ease-[cubic-bezier(0.32,0.72,0,1)]",
              auto ? "translate-x-[18px]" : "translate-x-0",
            )}
          />
        </button>
      </div>

      <Button
        variant="secondary"
        size="sm"
        className="mt-3 w-full"
        onClick={onSync}
        disabled={syncing}
      >
        {syncing ? "Memperbarui…" : "Perbarui sekarang"}
      </Button>
    </Bezel>
  );
}

function SyncIcon({ className }: { className?: string }) {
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
      <path d="M21 12a9 9 0 0 1-15.5 6.2L3 16" />
      <path d="M3 21v-5h5" />
      <path d="M3 12A9 9 0 0 1 18.5 5.8L21 8" />
      <path d="M21 3v5h-5" />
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
