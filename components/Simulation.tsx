"use client";

import { useMemo, useState, type CSSProperties } from "react";
import { baseUnitOf, computeRecipe, pricePerBaseOf } from "@/lib/calc";
import {
  formatPercent,
  formatRupiah,
  formatRupiahPrecise,
} from "@/lib/format";
import { useApp } from "@/lib/store";
import type { Ingredient, MarginStatus } from "@/lib/types";
import {
  Bezel,
  Button,
  EmptyState,
  Eyebrow,
  SectionHeading,
  StatusBadge,
  cn,
} from "./ui";

const severity: Record<MarginStatus, number> = {
  KRITIS: 0,
  MENIPIS: 1,
  AMAN: 2,
};

export function Simulation() {
  const { data, applyPriceIncreases, notify } = useApp();
  const [increases, setIncreases] = useState<Record<string, number>>({});

  const orderedIngredients = useMemo(() => {
    const usage = new Map<string, number>();
    for (const ingredient of data.ingredients) {
      usage.set(
        ingredient.id,
        data.recipes.filter((recipe) =>
          recipe.items.some((item) => item.ingredientId === ingredient.id),
        ).length,
      );
    }
    return [...data.ingredients].sort((a, b) => {
      const byUsage = (usage.get(b.id) ?? 0) - (usage.get(a.id) ?? 0);
      if (byUsage !== 0) return byUsage;
      return a.name.localeCompare(b.name, "id");
    });
  }, [data.ingredients, data.recipes]);

  const overrides = useMemo(() => {
    const map: Record<string, number> = {};
    for (const ingredient of data.ingredients) {
      const percent = increases[ingredient.id] ?? 0;
      if (percent > 0) {
        map[ingredient.id] = pricePerBaseOf(ingredient) * (1 + percent / 100);
      }
    }
    return map;
  }, [data.ingredients, increases]);

  const rows = useMemo(
    () =>
      data.recipes
        .map((recipe) => {
          const before = computeRecipe(recipe, data.ingredients);
          const after = computeRecipe(recipe, data.ingredients, overrides);
          return { recipe, before, after };
        })
        .sort((a, b) => {
          const byStatus = severity[a.after.status] - severity[b.after.status];
          if (byStatus !== 0) return byStatus;
          const deltaA = a.after.hppPerUnit - a.before.hppPerUnit;
          const deltaB = b.after.hppPerUnit - b.before.hppPerUnit;
          return deltaB - deltaA;
        }),
    [data.recipes, data.ingredients, overrides],
  );

  const activeIngredients = orderedIngredients.filter(
    (ingredient) => (increases[ingredient.id] ?? 0) > 0,
  );
  const affectedRecipes = rows.filter(
    (row) => row.after.hppPerUnit - row.before.hppPerUnit > 0.5,
  );
  const averageHppIncrease =
    affectedRecipes.length > 0
      ? affectedRecipes.reduce(
          (total, row) =>
            total +
            ((row.after.hppPerUnit - row.before.hppPerUnit) /
              row.before.hppPerUnit) *
              100,
          0,
        ) / affectedRecipes.length
      : 0;
  const criticalCount = rows.filter(
    (row) => row.after.status === "KRITIS",
  ).length;
  const biggestImpact =
    affectedRecipes.length > 0
      ? affectedRecipes.reduce((max, row) => {
          const delta = row.after.hppPerUnit - row.before.hppPerUnit;
          const maxDelta = max.after.hppPerUnit - max.before.hppPerUnit;
          return delta > maxDelta ? row : max;
        })
      : null;
  const hasImpact = activeIngredients.length > 0 && affectedRecipes.length > 0;

  function setPercent(id: string, value: number) {
    const clamped = Math.max(0, Math.min(100, value));
    setIncreases((current) => ({ ...current, [id]: clamped }));
  }

  function applyPreset() {
    const next: Record<string, number> = {};
    for (const ingredient of data.ingredients) {
      const name = ingredient.name.toLowerCase();
      if (name.includes("telur")) next[ingredient.id] = 20;
      else if (name.includes("mentega") || name.includes("butter")) {
        next[ingredient.id] = 15;
      }
    }
    setIncreases(next);
  }

  function reset() {
    setIncreases({});
  }

  function apply() {
    const result = applyPriceIncreases(increases);
    if (result.changedIngredients === 0) return;
    notify(
      `Harga ${result.changedIngredients} bahan diperbarui. ${result.affected} resep terdampak.`,
      "warning",
    );
    setIncreases({});
  }

  return (
    <div className="space-y-8">
      <SectionHeading
        kicker="Mode simulasi"
        title="Bagaimana jika harga naik?"
        description="Naikkan harga bahan pokok dan lihat dampaknya ke HPP, laba, dan margin setiap resep. Semua nilai dihitung per unit jual. Simulasi tidak mengubah data sampai Anda menerapkannya."
        actions={
          <>
            <Button variant="ghost" onClick={reset}>
              Reset slider
            </Button>
            <Button variant="secondary" onClick={applyPreset}>
              Preset telur +20%, mentega +15%
            </Button>
            <Button
              variant="primary"
              onClick={apply}
              disabled={activeIngredients.length === 0}
            >
              Terapkan ke master
            </Button>
          </>
        }
      />

      {data.ingredients.length === 0 ? (
        <EmptyState
          title="Belum ada bahan di master"
          description="Tambahkan bahan baku terlebih dahulu di tab Bahan Baku, lalu kembali ke simulasi ini."
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <Bezel className="lg:col-span-8" innerClassName="overflow-hidden">
            <div className="border-b border-ink/10 px-5 py-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <Eyebrow>Skenario harga</Eyebrow>
                  <h2 className="mt-2 font-display text-[1.7rem] leading-tight tracking-[-0.03em] text-ink">
                    Atur kenaikan harga
                  </h2>
                </div>
                <p className="max-w-[24ch] text-[11.5px] leading-5 text-muted sm:text-right">
                  Persentase dihitung dari harga beli kemasan saat ini.
                </p>
              </div>

              <div className="tnum mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-muted">
                <span>
                  <span className="font-semibold text-ink">
                    {activeIngredients.length}
                  </span>{" "}
                  bahan disesuaikan
                </span>
                <span>
                  <span className="font-semibold text-ink">
                    {affectedRecipes.length}
                  </span>{" "}
                  resep terdampak
                </span>
                {averageHppIncrease > 0 ? (
                  <span>
                    rata-rata HPP{" "}
                    <span className="font-semibold text-danger">
                      +{formatPercent(averageHppIncrease)}
                    </span>
                  </span>
                ) : null}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2">
              {orderedIngredients.map((ingredient) => {
                const percent = increases[ingredient.id] ?? 0;
                return (
                  <IngredientSlider
                    key={ingredient.id}
                    ingredient={ingredient}
                    percent={percent}
                    onChange={(value) => setPercent(ingredient.id, value)}
                  />
                );
              })}
            </div>
          </Bezel>

          <aside className="space-y-4 lg:col-span-4">
            <Bezel innerClassName="p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <Eyebrow>Dampak simulasi</Eyebrow>
                  <p className="mt-3 font-display text-[1.7rem] leading-tight tracking-[-0.03em] text-ink">
                    {hasImpact
                      ? `HPP +${formatPercent(averageHppIncrease)}`
                      : "Belum ada perubahan"}
                  </p>
                  <p className="mt-2 text-[12px] leading-5 text-muted">
                    {hasImpact
                      ? `Rata-rata kenaikan HPP dari ${affectedRecipes.length} resep yang terdampak.`
                      : "Geser slider atau pakai preset untuk melihat dampak kenaikan harga."}
                  </p>
                </div>
                <span className="grid size-10 shrink-0 place-items-center rounded-full bg-accent-soft text-accent">
                  <TrendIcon className="size-5" />
                </span>
              </div>

              <dl className="mt-5 divide-y divide-ink/10 border-t border-ink/10">
                <SummaryStat
                  label="Bahan disesuaikan"
                  value={`${activeIngredients.length}`}
                />
                <SummaryStat
                  label="Resep terdampak"
                  value={`${affectedRecipes.length} / ${rows.length}`}
                />
                <SummaryStat
                  label="Status kritis"
                  value={`${criticalCount}`}
                  valueClass={criticalCount > 0 ? "text-danger" : "text-ink"}
                />
              </dl>

              {biggestImpact ? (
                <div className="mt-4 rounded-[1.25rem] bg-danger-soft/60 px-3.5 py-3">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-danger/70">
                    Dampak terbesar
                  </p>
                  <p className="mt-1 text-[12.5px] font-semibold leading-5 text-ink">
                    {biggestImpact.recipe.name}
                  </p>
                  <p className="tnum mt-0.5 text-[11px] text-danger">
                    +
                    {formatRupiah(
                      biggestImpact.after.hppPerUnit -
                        biggestImpact.before.hppPerUnit,
                    )}{" "}
                    / unit
                  </p>
                </div>
              ) : null}
            </Bezel>

            <Bezel innerClassName="p-5">
              <Eyebrow>Catatan</Eyebrow>
              <p className="mt-3 font-display text-[1.35rem] leading-tight tracking-[-0.02em] text-ink">
                Simulasi tidak mengubah data
              </p>
              <p className="mt-2 text-[12px] leading-5 text-muted">
                Tekan Terapkan ke master untuk menyimpan kenaikan dan memicu
                pembaruan berantai ke seluruh resep. Setelah diterapkan, slider
                kembali ke 0%.
              </p>
            </Bezel>
          </aside>
        </div>
      )}

      {rows.length === 0 ? (
        <EmptyState
          title="Belum ada resep untuk disimulasikan"
          description="Tambahkan resep terlebih dahulu, lalu kembali ke panel simulasi ini."
        />
      ) : (
        <div className="space-y-3">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <Eyebrow>Dampak per resep</Eyebrow>
              <h2 className="mt-2 font-display text-[1.8rem] leading-tight tracking-[-0.03em] text-ink">
                Perbandingan HPP
              </h2>
            </div>
            <p className="text-[11.5px] text-faint">
              Diurutkan dari status paling kritis.
            </p>
          </div>

          <Bezel innerClassName="overflow-hidden">
            <div className="hidden md:block">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="border-b border-ink/10 bg-ink/[0.025]">
                    <Th className="w-[25%]">Produk</Th>
                    <Th className="w-[13%] text-right">HPP sebelum</Th>
                    <Th className="w-[15%] text-right">HPP sesudah</Th>
                    <Th className="w-[13%] text-right">Laba sebelum</Th>
                    <Th className="w-[15%] text-right">Laba sesudah</Th>
                    <Th className="w-[10%] text-right">Margin</Th>
                    <Th className="w-[9%]">Status</Th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map(({ recipe, before, after }) => {
                    const hppDelta = after.hppPerUnit - before.hppPerUnit;
                    const profitDelta =
                      after.profitPerUnit - before.profitPerUnit;
                    const isCritical = after.status === "KRITIS";
                    return (
                      <tr
                        key={recipe.id}
                        className={cn(
                          "border-b border-ink/10 transition-colors duration-[320ms] ease-[cubic-bezier(0.32,0.72,0,1)] last:border-0",
                          isCritical
                            ? "bg-danger-soft/20 hover:bg-danger-soft/35"
                            : "hover:bg-ink/[0.025]",
                        )}
                      >
                        <td className="px-4 py-4 align-top">
                          <p className="text-[13px] font-semibold leading-5 text-ink">
                            {recipe.name}
                          </p>
                          <p className="tnum mt-0.5 text-[11px] text-faint">
                            {recipe.yieldQty} {recipe.yieldUnit}
                            {recipe.yieldNote ? ` · ${recipe.yieldNote}` : ""}
                          </p>
                        </td>
                        <td className="tnum px-4 py-4 text-right align-top text-[12.5px] text-muted">
                          {formatRupiah(before.hppPerUnit)}
                        </td>
                        <td className="px-4 py-4 text-right align-top">
                          <p className="tnum text-[13px] font-semibold text-ink">
                            {formatRupiah(after.hppPerUnit)}
                          </p>
                          <p
                            className={cn(
                              "tnum mt-0.5 text-[11px]",
                              hppDelta > 0.5
                                ? "font-medium text-danger"
                                : "text-faint",
                            )}
                          >
                            {hppDelta > 0.5
                              ? `+${formatRupiah(hppDelta)}`
                              : "tidak berubah"}
                          </p>
                        </td>
                        <td className="tnum px-4 py-4 text-right align-top text-[12.5px] text-muted">
                          {formatRupiah(before.profitPerUnit)}
                        </td>
                        <td className="px-4 py-4 text-right align-top">
                          <p
                            className={cn(
                              "tnum text-[13px] font-semibold",
                              after.profitPerUnit < 0
                                ? "text-danger"
                                : "text-ink",
                            )}
                          >
                            {formatRupiah(after.profitPerUnit)}
                          </p>
                          <p
                            className={cn(
                              "tnum mt-0.5 text-[11px]",
                              profitDelta < -0.5
                                ? "font-medium text-danger"
                                : "text-faint",
                            )}
                          >
                            {Math.abs(profitDelta) < 0.5
                              ? "tidak berubah"
                              : `${profitDelta < 0 ? "−" : "+"}${formatRupiah(
                                  Math.abs(profitDelta),
                                )}`}
                          </p>
                        </td>
                        <td className="px-4 py-4 text-right align-top">
                          <p className="tnum text-[13px] font-semibold text-ink">
                            {formatPercent(after.margin)}
                          </p>
                          <p className="tnum mt-0.5 text-[11px] text-faint">
                            target {formatPercent(recipe.targetMargin)}
                          </p>
                        </td>
                        <td className="px-4 py-4 align-top">
                          <StatusBadge status={after.status} />
                          {before.status !== after.status ? (
                            <p className="mt-1 text-[10px] leading-3 text-faint">
                              dari {before.status.toLowerCase()}
                            </p>
                          ) : null}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="divide-y divide-ink/10 md:hidden">
              {rows.map(({ recipe, before, after }) => {
                const hppDelta = after.hppPerUnit - before.hppPerUnit;
                const profitDelta =
                  after.profitPerUnit - before.profitPerUnit;
                return (
                  <article key={recipe.id} className="px-4 py-4">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h3 className="text-[13.5px] font-semibold leading-5 text-ink">
                          {recipe.name}
                        </h3>
                        <p className="tnum mt-0.5 text-[11px] text-faint">
                          {recipe.yieldQty} {recipe.yieldUnit}
                        </p>
                      </div>
                      <StatusBadge status={after.status} />
                    </div>

                    <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2.5 border-t border-ink/10 pt-3">
                      <div>
                        <dt className="text-[10px] font-semibold uppercase tracking-[0.12em] text-muted">
                          HPP sesudah
                        </dt>
                        <dd className="tnum mt-0.5 text-[13px] font-medium text-ink">
                          {formatRupiah(after.hppPerUnit)}
                        </dd>
                        <dd
                          className={cn(
                            "tnum mt-0.5 text-[10.5px]",
                            hppDelta > 0.5 ? "text-danger" : "text-faint",
                          )}
                        >
                          {hppDelta > 0.5
                            ? `+${formatRupiah(hppDelta)} dari ${formatRupiah(
                                before.hppPerUnit,
                              )}`
                            : "tidak berubah"}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-[10px] font-semibold uppercase tracking-[0.12em] text-muted">
                          Laba sesudah
                        </dt>
                        <dd
                          className={cn(
                            "tnum mt-0.5 text-[13px] font-medium",
                            after.profitPerUnit < 0
                              ? "text-danger"
                              : "text-ink",
                          )}
                        >
                          {formatRupiah(after.profitPerUnit)}
                        </dd>
                        <dd
                          className={cn(
                            "tnum mt-0.5 text-[10.5px]",
                            profitDelta < -0.5 ? "text-danger" : "text-faint",
                          )}
                        >
                          {Math.abs(profitDelta) < 0.5
                            ? "tidak berubah"
                            : `${profitDelta < 0 ? "−" : "+"}${formatRupiah(
                                Math.abs(profitDelta),
                              )} dari ${formatRupiah(before.profitPerUnit)}`}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-[10px] font-semibold uppercase tracking-[0.12em] text-muted">
                          Margin sesudah
                        </dt>
                        <dd className="tnum mt-0.5 text-[13px] font-medium text-ink">
                          {formatPercent(after.margin)}
                        </dd>
                        <dd className="tnum mt-0.5 text-[10.5px] text-faint">
                          target {formatPercent(recipe.targetMargin)}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-[10px] font-semibold uppercase tracking-[0.12em] text-muted">
                          Status
                        </dt>
                        <dd className="mt-1">
                          <StatusBadge status={after.status} />
                          {before.status !== after.status ? (
                            <span className="ml-1.5 text-[10px] text-faint">
                              dari {before.status.toLowerCase()}
                            </span>
                          ) : null}
                        </dd>
                      </div>
                    </dl>
                  </article>
                );
              })}
            </div>
          </Bezel>
        </div>
      )}

      <p className="text-[11.5px] leading-5 text-faint">
        Tekan <span className="font-semibold text-ink">Terapkan ke master</span>{" "}
        untuk menyimpan kenaikan harga bahan dan memicu pembaruan berantai ke
        seluruh resep. Setelah diterapkan, slider dikembalikan ke 0%.
      </p>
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

function SummaryStat({
  label,
  value,
  valueClass,
}: {
  label: string;
  value: string;
  valueClass?: string;
}) {
  return (
    <div className="flex items-center justify-between gap-2 py-2">
      <dt className="text-[11.5px] text-muted">{label}</dt>
      <dd
        className={cn(
          "tnum text-[12px] font-semibold text-ink",
          valueClass,
        )}
      >
        {value}
      </dd>
    </div>
  );
}

function IngredientSlider({
  ingredient,
  percent,
  onChange,
}: {
  ingredient: Ingredient;
  percent: number;
  onChange: (value: number) => void;
}) {
  const baseUnit = baseUnitOf(ingredient.purchaseUnit);
  const current = pricePerBaseOf(ingredient);
  const next = current * (1 + percent / 100);
  const id = `sim_${ingredient.id}`;

  return (
    <div
      className={cn(
        "border-b border-ink/10 px-5 py-4 transition-colors duration-[320ms] ease-[cubic-bezier(0.32,0.72,0,1)] sm:border-r sm:even:border-r-0",
        percent > 0 && "bg-accent-soft/25",
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <label htmlFor={id} className="min-w-0 cursor-pointer">
          <span className="block truncate text-[12.5px] font-semibold text-ink">
            {ingredient.name}
          </span>
          <span className="tnum mt-0.5 block text-[10.5px] text-faint">
            {formatRupiahPrecise(current)} / {baseUnit}
            {percent > 0 ? (
              <>
                {" "}
                →{" "}
                <span className="font-semibold text-danger">
                  {formatRupiahPrecise(next)}
                </span>
              </>
            ) : null}
          </span>
        </label>
        <div className="flex shrink-0 items-center gap-1.5">
          <input
            type="number"
            min="0"
            max="100"
            step="1"
            value={percent === 0 ? "" : percent}
            placeholder="0"
            onChange={(event) => onChange(Number(event.target.value) || 0)}
            className="field tnum h-8 w-14 px-2 text-right text-[12px]"
            aria-label={`Kenaikan harga ${ingredient.name} dalam persen`}
          />
          <span className="text-[11px] text-muted">%</span>
        </div>
      </div>
      <input
        id={id}
        type="range"
        min="0"
        max="100"
        step="1"
        value={percent}
        onChange={(event) => onChange(Number(event.target.value))}
        className="mt-3 h-1.5 w-full cursor-pointer"
        style={
          {
            "--range-progress": `${percent}%`,
            "--range-fill":
              percent === 0
                ? "var(--color-accent)"
                : percent <= 15
                  ? "var(--color-warn)"
                  : "var(--color-danger)",
          } as CSSProperties
        }
      />
      <div className="mt-1 flex items-center justify-between gap-2">
        <span className="text-[10px] text-faint">
          {percent > 0 ? `+${percent}% dari harga saat ini` : "Harga saat ini"}
        </span>
        {percent > 0 ? (
          <span
            className={cn(
              "tnum text-[10px] font-semibold",
              percent <= 15 ? "text-warn" : "text-danger",
            )}
          >
            +{formatRupiah(next - current)} / {baseUnit}
          </span>
        ) : null}
      </div>
    </div>
  );
}

function TrendIcon({ className }: { className?: string }) {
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
      <path d="M3 17l6-6 4 4 8-8" />
      <path d="M14 7h7v7" />
    </svg>
  );
}
