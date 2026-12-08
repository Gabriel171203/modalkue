"use client";

import { useState } from "react";
import { computeRecipe } from "@/lib/calc";
import { formatPercent, formatRupiah } from "@/lib/format";
import { useApp } from "@/lib/store";
import type { Recipe, RecipeCost } from "@/lib/types";
import { RecipeEditor } from "./RecipeEditor";
import {
  Bezel,
  Button,
  EmptyState,
  Eyebrow,
  Modal,
  SectionHeading,
  StatusBadge,
  cn,
} from "./ui";

export function Recipes() {
  const { data, deleteRecipe, notify } = useApp();
  const [editorOpen, setEditorOpen] = useState(false);
  const [editing, setEditing] = useState<Recipe | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Recipe | null>(null);

  const rows = data.recipes.map((recipe) => ({
    recipe,
    cost: computeRecipe(recipe, data.ingredients),
  }));

  function openAdd() {
    setEditing(null);
    setEditorOpen(true);
  }

  function openEdit(recipe: Recipe) {
    setEditing(recipe);
    setEditorOpen(true);
  }

  function confirmDelete() {
    if (!deleteTarget) return;
    deleteRecipe(deleteTarget.id);
    notify(`Resep ${deleteTarget.name} dihapus.`, "success");
    setDeleteTarget(null);
  }

  return (
    <div className="space-y-8">
      <SectionHeading
        kicker="Manajemen resep"
        title="Resep & kalkulator HPP"
        description="Satu resep mewakili satu kali adonan. Masukkan takaran pakai dalam satuan dasar agar biaya bahan dihitung otomatis dari harga pasar terbaru."
        actions={
          <Button variant="primary" onClick={openAdd}>
            Tambah resep
          </Button>
        }
      />

      {rows.length === 0 ? (
        <EmptyState
          title="Belum ada resep"
          description="Tambahkan produk pertama Anda, lalu isi komposisi bahan dan biaya kemasannya."
          action={
            <Button variant="primary" onClick={openAdd}>
              Tambah resep
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {rows.map(({ recipe, cost }, index) => (
            <RecipeCard
              key={recipe.id}
              recipe={recipe}
              cost={cost}
              featured={index === 0}
              onEdit={() => openEdit(recipe)}
              onDelete={() => setDeleteTarget(recipe)}
            />
          ))}
        </div>
      )}

      {editorOpen ? (
        <RecipeEditor
          key={editing?.id ?? "new"}
          recipe={editing}
          onClose={() => {
            setEditorOpen(false);
            setEditing(null);
          }}
        />
      ) : null}

      <Modal
        open={deleteTarget !== null}
        onClose={() => setDeleteTarget(null)}
        title="Hapus resep?"
        description={
          deleteTarget
            ? `${deleteTarget.name} akan dihapus dari daftar produk.`
            : undefined
        }
        footer={
          <>
            <Button variant="ghost" onClick={() => setDeleteTarget(null)}>
              Batal
            </Button>
            <Button variant="danger" onClick={confirmDelete}>
              Hapus resep
            </Button>
          </>
        }
      >
        <p className="text-[13px] leading-5 text-muted">
          Master bahan baku tidak ikut terhapus. Data resep yang dihapus tidak
          dapat dikembalikan kecuali dengan memuat ulang data contoh.
        </p>
      </Modal>
    </div>
  );
}

function RecipeCard({
  recipe,
  cost,
  featured,
  onEdit,
  onDelete,
}: {
  recipe: Recipe;
  cost: RecipeCost;
  featured: boolean;
  onEdit: () => void;
  onDelete: () => void;
}) {
  return (
    <Bezel
      className={cn(featured && "md:col-span-2")}
      innerClassName="flex h-full flex-col p-5 sm:p-6"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          {featured ? <Eyebrow>Resep utama</Eyebrow> : null}
          <h2
            className={cn(
              "font-display leading-tight tracking-[-0.03em] text-ink",
              featured
                ? "mt-2 text-[2rem] sm:text-[2.45rem]"
                : "text-[1.35rem]",
            )}
          >
            {recipe.name}
          </h2>
          <p className="mt-1 text-[11.5px] leading-4 text-faint">
            {recipe.yieldQty} {recipe.yieldUnit}
            {recipe.yieldNote ? ` · ${recipe.yieldNote}` : ""}
          </p>
        </div>
        <StatusBadge status={cost.status} />
      </div>

      <div
        className={cn(
          "mt-5",
          featured ? "grid gap-5 sm:grid-cols-2" : "",
        )}
      >
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted">
            HPP / unit
          </p>
          <p
            className={cn(
              "font-display leading-none tracking-[-0.04em] text-ink",
              featured ? "mt-2 text-[2.7rem]" : "mt-1.5 text-[1.8rem]",
            )}
          >
            {formatRupiah(cost.hppPerUnit)}
          </p>
          <p className="tnum mt-1.5 text-[11px] text-faint">
            {recipe.yieldQty > 1
              ? `total adonan ${formatRupiah(cost.hppBatch)}`
              : `per ${recipe.yieldUnit}`}
          </p>
        </div>

        <div className={featured ? "sm:text-right" : "mt-4"}>
          <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted">
            Margin aktual
          </p>
          <p
            className={cn(
              "font-display leading-none tracking-[-0.04em]",
              featured ? "mt-2 text-[2.7rem]" : "mt-1.5 text-[1.8rem]",
              cost.status === "AMAN"
                ? "text-accent"
                : cost.status === "MENIPIS"
                  ? "text-warn"
                  : "text-danger",
            )}
          >
            {formatPercent(cost.margin)}
          </p>
          <p className="tnum mt-1.5 text-[11px] text-faint">
            target {formatPercent(recipe.targetMargin)}
          </p>
        </div>
      </div>

      <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-ink/10">
        <div
          className={cn(
            "h-full rounded-full transition-all duration-[520ms] ease-[cubic-bezier(0.32,0.72,0,1)]",
            cost.status === "AMAN"
              ? "bg-accent"
              : cost.status === "MENIPIS"
                ? "bg-warn"
                : "bg-danger",
          )}
          style={{ width: `${Math.min(100, Math.max(0, cost.margin))}%` }}
        />
      </div>

      <dl
        className={cn(
          "mt-5 grid gap-3 border-t border-ink/10 pt-4",
          featured ? "grid-cols-2 sm:grid-cols-4" : "grid-cols-2",
        )}
      >
        <RecipeStat
          label="Harga jual"
          value={formatRupiah(recipe.sellingPrice)}
          sub={`per ${recipe.yieldUnit}`}
        />
        <RecipeStat
          label="Saran harga"
          value={formatRupiah(cost.suggestedPrice)}
          sub={`per ${recipe.yieldUnit}`}
        />
        <RecipeStat
          label="Bahan"
          value={`${recipe.items.length}`}
          sub="komposisi"
        />
        <RecipeStat
          label="Target margin"
          value={formatPercent(recipe.targetMargin)}
          sub="dari harga jual"
        />
      </dl>

      <div className="mt-auto flex gap-2 pt-5">
        <Button
          variant="secondary"
          size="sm"
          className="flex-1"
          onClick={onEdit}
        >
          Ubah resep
        </Button>
        <button
          type="button"
          onClick={onDelete}
          aria-label={`Hapus resep ${recipe.name}`}
          title={`Hapus resep ${recipe.name}`}
          className="grid size-8 cursor-pointer place-items-center rounded-full text-faint transition-all duration-[320ms] ease-[cubic-bezier(0.32,0.72,0,1)] hover:bg-danger-soft hover:text-danger active:scale-95"
        >
          <TrashIcon className="size-3.5" />
        </button>
      </div>
    </Bezel>
  );
}

function RecipeStat({
  label,
  value,
  sub,
}: {
  label: string;
  value: string;
  sub: string;
}) {
  return (
    <div>
      <dt className="text-[10px] font-semibold uppercase tracking-[0.12em] text-muted">
        {label}
      </dt>
      <dd className="tnum mt-0.5 text-[12.5px] font-medium text-ink">
        {value}
      </dd>
      <dd className="text-[10.5px] text-faint">{sub}</dd>
    </div>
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
