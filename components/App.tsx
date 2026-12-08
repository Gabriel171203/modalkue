"use client";

import { useState } from "react";
import { useApp } from "@/lib/store";
import { Dashboard } from "./Dashboard";
import { Header, type TabId } from "./Header";
import { Ingredients } from "./Ingredients";
import { Recipes } from "./Recipes";
import { Simulation } from "./Simulation";
import { Toast } from "./Toast";

export function App() {
  const { resetData } = useApp();
  const [tab, setTab] = useState<TabId>("ringkasan");
  const [animKey, setAnimKey] = useState(0);

  function handleTabChange(next: TabId) {
    if (next === tab) return;
    setTab(next);
    setAnimKey((k) => k + 1);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  return (
    <div className="flex min-h-dvh flex-col">
      <Header
        active={tab}
        onChange={handleTabChange}
        onReset={resetData}
      />

      <main className="mx-auto w-full max-w-[1200px] flex-1 px-4 pb-28 pt-8 sm:px-6 sm:pt-12 md:pb-16">
        <div key={animKey} className="animate-tab-in">
          {tab === "ringkasan" ? (
            <Dashboard
              onOpenSimulation={() => handleTabChange("simulasi")}
              onOpenRecipes={() => handleTabChange("resep")}
            />
          ) : null}
          {tab === "bahan" ? <Ingredients /> : null}
          {tab === "resep" ? <Recipes /> : null}
          {tab === "simulasi" ? <Simulation /> : null}
        </div>
      </main>

      <footer className="px-4 pb-28 md:pb-8">
        <div className="mx-auto flex max-w-[1200px] flex-col gap-1.5 border-t border-ink/10 pt-5 text-[11px] leading-5 text-faint sm:flex-row sm:items-center sm:justify-between">
          <p>
            ModalKue — kalkulator HPP untuk home bakery, snack box, dan katering
            harian.
          </p>
          <p>Data disimpan di localStorage peramban ini.</p>
        </div>
      </footer>

      <Toast />
    </div>
  );
}
