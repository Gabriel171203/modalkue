"use client";

import { computeRecipe } from "@/lib/calc";
import { formatPercent, formatRupiah, formatTime } from "@/lib/format";
import { useApp } from "@/lib/store";
import type { MarginStatus, Recipe, RecipeCost } from "@/lib/types";
import { ReportMenu } from "./ReportMenu";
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

export function Dashboard({
  onOpenSimulation,
  onOpenRecipes,
}: {
  onOpenSimulation: () => void;
  onOpenRecipes: () => void;
}) {
  const { data, applySuggestedPrice, notify } = useApp();

  const rows = data.recipes
    .map((recipe) => ({
      recipe,
      cost: computeRecipe(recipe, data.ingredients),
    }))
    .sort((a, b) => {
      const byStatus = severity[a.cost.status] - severity[b.cost.status];
      if (byStatus !== 0) return byStatus;
      return a.cost.margin - b.cost.margin;
    });

  const averageMargin =
    rows.length > 0
      ? rows.reduce((total, row) => total + row.cost.margin, 0) / rows.length
      : 0;
  const needAdjust = rows.filter(
    (row) => row.cost.margin < row.recipe.targetMargin,
  ).length;
  const healthy = rows.filter(
    (row) => row.cost.margin >= row.recipe.targetMargin,
  ).length;
  const critical = rows.filter((row) => row.cost.status === "KRITIS").length;
  const averageStatus: MarginStatus =
    averageMargin >= 30 ? "AMAN" : averageMargin >= 15 ? "MENIPIS" : "KRITIS";

  function handleApply(recipe: Recipe) {
    const price = applySuggestedPrice(recipe.id);
    notify(
      `Harga jual ${recipe.name} menjadi ${formatRupiah(price)}.`,
      "success",
    );
  }

  return (
    <div className="space-y-8">
      <SectionHeading
        kicker="Ringkasan usaha"
        title="Apakah produk Anda masih untung?"
        description="HPP dihitung ulang otomatis dari harga bahan terbaru. Perbarui harga pasar di Master Bahan, lalu sesuaikan harga jual yang tertinggal."
        actions={
          <>
            <ReportMenu />
            <Button variant="secondary" onClick={onOpenRecipes}>
              Kelola resep
            </Button>
            <Button variant="primary" onClick={onOpenSimulation}>
              Simulasi kenaikan
              <span className="grid size-5 place-items-center rounded-full bg-panel/15">
                <ArrowUpRight className="size-3" />
              </span>
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <Bezel
          className="lg:col-span-8"
          innerClassName="relative overflow-hidden p-5 sm:p-7"
        >
          <div className="relative">
            <Eyebrow>Margin rata-rata</Eyebrow>
            <div className="mt-4 flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="font-display text-[clamp(3.6rem,8vw,6.4rem)] leading-[0.86] tracking-[-0.055em] text-ink">
                  {formatPercent(averageMargin)}
                </p>
                <p className="mt-4 max-w-md text-[13px] leading-6 text-muted">
                  Angka ini adalah rata-rata margin aktual seluruh resep aktif.
                  Target margin tiap produk tetap menjadi acuan utama.
                </p>
              </div>

              <div className="rounded-[1.5rem] bg-ink/[0.035] p-4 sm:min-w-[190px]">
                <div className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-muted">
                  <span
                    className={cn(
                      "size-1.5 rounded-full",
                      averageStatus === "AMAN"
                        ? "bg-accent"
                        : averageStatus === "MENIPIS"
                          ? "bg-warn"
                          : "bg-danger",
                    )}
                  />
                  Status portofolio
                </div>
                <p className="mt-3 font-display text-[2.2rem] leading-none text-ink">
                  {healthy}
                  <span className="text-[1.1rem] text-faint">/{rows.length}</span>
                </p>
                <p className="mt-1.5 text-[11px] leading-4 text-muted">
                  resep memenuhi target
                </p>
              </div>
            </div>

            {needAdjust > 0 ? (
              <div className="mt-7 flex flex-col gap-3 rounded-[1.5rem] border border-warn/20 bg-warn-soft/60 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-[12.5px] leading-5 text-warn">
                  <span className="font-semibold">{needAdjust} resep</span> berada
                  di bawah target margin. Harga bahan berubah atau harga jual
                  belum disesuaikan.
                </p>
                <button
                  type="button"
                  onClick={onOpenSimulation}
                  className="inline-flex cursor-pointer items-center gap-2 self-start whitespace-nowrap rounded-full border border-warn/20 bg-panel/60 px-3.5 py-2 text-[11.5px] font-semibold text-warn transition-all duration-[320ms] ease-[cubic-bezier(0.32,0.72,0,1)] hover:bg-panel active:scale-[0.98] sm:self-auto"
                >
                  Lihat dampak
                  <ArrowUpRight className="size-3.5" />
                </button>
              </div>
            ) : null}
          </div>
        </Bezel>

        <div className="grid gap-4 sm:grid-cols-2 lg:col-span-4 lg:grid-cols-1">
          <Bezel innerClassName="p-5">
            <Eyebrow>Perlu perhatian</Eyebrow>
            <p className="mt-4 font-display text-[2.6rem] leading-none tracking-[-0.04em] text-ink">
              {String(needAdjust).padStart(2, "0")}
            </p>
            <p className="mt-2 text-[12px] leading-5 text-muted">
              {needAdjust === 0
                ? "Semua resep sudah di atas target margin."
                : "Resep dengan margin aktual di bawah target."}
            </p>
            <div className="mt-4 h-px bg-ink/10" />
            <p className="mt-3 text-[11px] leading-4 text-faint">
              {critical > 0
                ? `${critical} resep berada di status kritis.`
                : "Tidak ada resep dengan HPP melebihi harga jual."}
            </p>
          </Bezel>

          <Bezel innerClassName="p-5">
            <Eyebrow>Total resep aktif</Eyebrow>
            <p className="mt-4 font-display text-[2.6rem] leading-none tracking-[-0.04em] text-ink">
              {String(rows.length).padStart(2, "0")}
            </p>
            <p className="mt-2 text-[12px] leading-5 text-muted">
              {rows.length === 1
                ? "1 produk terdaftar di kalkulator."
                : `${rows.length} produk terdaftar di kalkulator.`}
            </p>
            <button
              type="button"
              onClick={onOpenRecipes}
              className="mt-4 inline-flex cursor-pointer items-center gap-2 text-[11.5px] font-semibold text-accent transition-colors duration-[320ms] ease-[cubic-bezier(0.32,0.72,0,1)] hover:text-accent-mid"
            >
              Kelola resep
              <ArrowUpRight className="size-3.5" />
            </button>
          </Bezel>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <Bezel className="lg:col-span-8" innerClassName="overflow-hidden">
          <div className="flex flex-col gap-3 border-b border-ink/10 px-5 py-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <Eyebrow>Margin ledger</Eyebrow>
              <h2 className="mt-2 font-display text-[1.7rem] leading-tight tracking-[-0.03em] text-ink">
                Produk dan margin
              </h2>
            </div>
            <p className="max-w-[220px] text-[11px] leading-4 text-faint">
              Diurutkan dari status paling kritis. Terapkan harga saran hanya
              pada produk yang belum memenuhi target.
            </p>
          </div>

          {rows.length === 0 ? (
            <div className="p-5">
              <EmptyState
                title="Belum ada resep"
                description="Tambahkan resep pertama untuk mulai menghitung HPP dan margin."
                action={
                  <Button variant="primary" onClick={onOpenRecipes}>
                    Tambah resep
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
                      <Th className="w-[27%]">Nama kue</Th>
                      <Th className="w-[21%]">HPP / unit</Th>
                      <Th className="w-[15%] text-right">Harga jual / unit</Th>
                      <Th className="w-[14%] text-right">Margin aktual</Th>
                      <Th className="w-[12%]">Status</Th>
                      <Th className="w-[11%] text-right">Aksi</Th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map(({ recipe, cost }) => (
                      <tr
                        key={recipe.id}
                        className="border-b border-ink/10 transition-colors duration-[320ms] ease-[cubic-bezier(0.32,0.72,0,1)] last:border-0 hover:bg-ink/[0.025]"
                      >
                        <td className="px-3 py-3.5 align-top">
                          <p className="text-[13px] font-semibold leading-5 text-ink">
                            {recipe.name}
                          </p>
                          <p className="mt-0.5 text-[11.5px] leading-4 text-faint">
                            {recipe.yieldQty} {recipe.yieldUnit}
                            {recipe.yieldNote ? ` · ${recipe.yieldNote}` : ""}
                          </p>
                        </td>
                        <td className="px-3 py-3.5 align-top">
                          <HppCell recipe={recipe} cost={cost} />
                        </td>
                        <td className="px-3 py-3.5 text-right align-top">
                          <p className="tnum text-[13px] font-medium text-ink">
                            {formatRupiah(recipe.sellingPrice)}
                          </p>
                          <p className="tnum mt-0.5 text-[11px] text-faint">
                            per {recipe.yieldUnit}
                            {recipe.yieldQty > 1
                              ? ` · total ${formatRupiah(cost.revenueBatch)}`
                              : ""}
                          </p>
                        </td>
                        <td className="px-3 py-3.5 text-right align-top">
                          <p className="tnum text-[13px] font-semibold text-ink">
                            {formatPercent(cost.margin)}
                          </p>
                          <p className="tnum mt-0.5 text-[11px] text-faint">
                            target {formatPercent(recipe.targetMargin)}
                          </p>
                          <div className="mt-1.5 h-1 w-full overflow-hidden rounded-full bg-ink/10">
                            <div
                              className={cn(
                                "h-full rounded-full transition-all duration-[520ms] ease-[cubic-bezier(0.32,0.72,0,1)]",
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
                        </td>
                        <td className="px-3 py-3.5 align-top">
                          <StatusBadge status={cost.status} />
                        </td>
                        <td className="px-3 py-3.5 text-right align-top">
                          <PriceAction
                            recipe={recipe}
                            cost={cost}
                            onApply={() => handleApply(recipe)}
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="divide-y divide-ink/10 md:hidden">
                {rows.map(({ recipe, cost }) => (
                  <article key={recipe.id} className="px-4 py-4">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h3 className="text-[13.5px] font-semibold leading-5 text-ink">
                          {recipe.name}
                        </h3>
                        <p className="mt-0.5 text-[11.5px] leading-4 text-faint">
                          {recipe.yieldQty} {recipe.yieldUnit}
                          {recipe.yieldNote ? ` · ${recipe.yieldNote}` : ""}
                        </p>
                      </div>
                      <StatusBadge status={cost.status} />
                    </div>

                    <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-ink/10">
                      <div
                        className={cn(
                          "h-full rounded-full transition-all duration-[520ms] ease-[cubic-bezier(0.32,0.72,0,1)]",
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

                    <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2.5 border-t border-ink/10 pt-3">
                      <MobileStat
                        label="HPP terbaru"
                        value={formatRupiah(cost.hppPerUnit)}
                        sub={
                          recipe.prevHpp !== null &&
                          Math.round(recipe.prevHpp) !==
                            Math.round(cost.hppPerUnit)
                            ? `sebelumnya ${formatRupiah(recipe.prevHpp)}`
                            : recipe.yieldQty > 1
                              ? `total adonan ${formatRupiah(cost.hppBatch)}`
                              : `per ${recipe.yieldUnit}`
                        }
                      />
                      <MobileStat
                        label="Harga jual"
                        value={formatRupiah(recipe.sellingPrice)}
                        sub={`per ${recipe.yieldUnit}${
                          recipe.yieldQty > 1
                            ? ` · total ${formatRupiah(cost.revenueBatch)}`
                            : ""
                        }`}
                      />
                      <MobileStat
                        label="Margin aktual"
                        value={formatPercent(cost.margin)}
                        sub={`target ${formatPercent(recipe.targetMargin)}`}
                      />
                      <MobileStat
                        label="Saran harga"
                        value={formatRupiah(cost.suggestedPrice)}
                        sub={`per ${recipe.yieldUnit}`}
                      />
                    </dl>

                    {cost.margin < recipe.targetMargin ? (
                      <Button
                        variant="primary"
                        size="sm"
                        className="mt-3 w-full"
                        onClick={() => handleApply(recipe)}
                      >
                        Terapkan harga saran{" "}
                        <span className="tnum">
                          {formatRupiah(cost.suggestedPrice)}
                        </span>
                      </Button>
                    ) : (
                      <p className="mt-3 text-[11.5px] text-faint">
                        Harga jual sudah memenuhi target margin.
                      </p>
                    )}
                  </article>
                ))}
              </div>
            </>
          )}
        </Bezel>

        <aside className="space-y-4 lg:col-span-4">
          <Bezel innerClassName="p-5">
            <Eyebrow>Fokus hari ini</Eyebrow>
            <p className="mt-3 font-display text-[2rem] leading-[1.05] tracking-[-0.03em] text-ink">
              {needAdjust > 0
                ? `${needAdjust} harga perlu dicek`
                : "Semua harga aman"}
            </p>
            <p className="mt-2 text-[12px] leading-5 text-muted">
              {needAdjust > 0
                ? "Mulai dari produk dengan margin terendah, lalu bandingkan dampak kenaikan bahan sebelum menerapkannya."
                : "Tidak ada produk yang perlu disesuaikan saat ini. Anda bisa meninjau simulasi untuk bersiap."}
            </p>
            <div className="mt-5 flex flex-col gap-2">
              <Button
                variant="primary"
                className="w-full"
                onClick={onOpenSimulation}
              >
                Simulasi kenaikan
                <span className="grid size-5 place-items-center rounded-full bg-panel/15">
                  <ArrowUpRight className="size-3" />
                </span>
              </Button>
              <Button
                variant="secondary"
                className="w-full"
                onClick={onOpenRecipes}
              >
                Buka resep
              </Button>
            </div>
          </Bezel>

          <Bezel innerClassName="p-5">
            <Eyebrow>Cara baca status</Eyebrow>
            <div className="mt-4 space-y-3">
              <StatusLegend
                status="AMAN"
                text="Margin aktual memenuhi atau melewati target."
              />
              <StatusLegend
                status="MENIPIS"
                text="Masih untung, tetapi margin di bawah target."
              />
              <StatusLegend
                status="KRITIS"
                text="HPP melebihi harga jual. Produk berpotensi rugi."
              />
            </div>
          </Bezel>
        </aside>
      </div>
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
        "px-3 py-2.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-muted",
        className,
      )}
    >
      {children}
    </th>
  );
}

function HppCell({ recipe, cost }: { recipe: Recipe; cost: RecipeCost }) {
  const changed =
    recipe.prevHpp !== null &&
    Math.round(recipe.prevHpp) !== Math.round(cost.hppPerUnit);

  if (!changed) {
    return (
      <div>
        <p className="tnum text-[13px] font-medium text-ink">
          {formatRupiah(cost.hppPerUnit)}
        </p>
        <p className="mt-0.5 text-[11px] text-faint">
          {recipe.prevHpp === null
            ? `per ${recipe.yieldUnit}`
            : `Diperbarui ${formatTime(recipe.updatedAt)}`}
        </p>
      </div>
    );
  }

  const increased = cost.hppPerUnit > (recipe.prevHpp ?? 0);
  return (
    <div>
      <p className="tnum text-[11px] text-faint">
        Sebelum {formatRupiah(recipe.prevHpp ?? 0)}
      </p>
      <p
        className={cn(
          "tnum text-[13px] font-semibold",
          increased ? "text-danger" : "text-accent",
        )}
      >
        Sesudah {formatRupiah(cost.hppPerUnit)}
      </p>
      <p className="mt-0.5 text-[11px] text-faint">
        per {recipe.yieldUnit} · {formatTime(recipe.updatedAt)}
      </p>
    </div>
  );
}

function PriceAction({
  recipe,
  cost,
  onApply,
}: {
  recipe: Recipe;
  cost: RecipeCost;
  onApply: () => void;
}) {
  if (cost.margin >= recipe.targetMargin) {
    return (
      <p className="text-[11px] leading-4 text-faint">
        Sesuai target
        <br />
        <span className="tnum">saran {formatRupiah(cost.suggestedPrice)}</span>
      </p>
    );
  }

  return (
    <div className="flex flex-col items-end gap-1.5">
      <Button
        variant="primary"
        size="sm"
        className="whitespace-nowrap"
        onClick={onApply}
      >
        Sesuaikan
        <span className="grid size-4 place-items-center rounded-full bg-panel/15">
          <ArrowUpRight className="size-2.5" />
        </span>
      </Button>
      <span className="tnum text-[11px] text-faint">
        {formatRupiah(cost.suggestedPrice)}
      </span>
    </div>
  );
}

function MobileStat({
  label,
  value,
  sub,
}: {
  label: string;
  value: string;
  sub?: string;
}) {
  return (
    <div>
      <dt className="text-[10px] font-semibold uppercase tracking-[0.12em] text-muted">
        {label}
      </dt>
      <dd className="tnum mt-0.5 text-[13px] font-medium text-ink">{value}</dd>
      {sub ? (
        <dd className="tnum mt-0.5 text-[10.5px] text-faint">{sub}</dd>
      ) : null}
    </div>
  );
}

function StatusLegend({
  status,
  text,
}: {
  status: MarginStatus;
  text: string;
}) {
  return (
    <div className="flex items-start gap-2.5">
      <StatusBadge status={status} />
      <p className="pt-0.5 text-[11px] leading-4 text-muted">{text}</p>
    </div>
  );
}

function ArrowUpRight({ className }: { className?: string }) {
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
      <path d="M7 17 17 7" />
      <path d="M7 7h10v10" />
    </svg>
  );
}
