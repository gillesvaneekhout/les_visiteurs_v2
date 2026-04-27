/**
 * GrimoireBrowser — client component for /grimoire.
 *
 * Three tabs:
 *   1. CITATIONS — all 96 quotes, filter by film + character + free text
 *   2. VOCABULAIRE — 51 Charabia entries as a glossary
 *   3. ANACHRONISMES — 10 medieval-renaming → modern-object pairs
 *
 * No interactivity beyond filtering — this is browse-mode, not a quiz.
 * Each card surfaces enough info that the user can confirm "yes that's
 * the line" or "yes that's what the word means" without needing a
 * separate exercise.
 *
 * Layout decisions:
 *   - Tabs across the top, sticky under the brand bar so the user
 *     never loses navigation when scrolling a long list.
 *   - Filter chips below the tabs (only on Citations) — they're the
 *     densest tab.
 *   - Cards are tap-to-expand for long quotes (some Visiteurs lines
 *     are long). Wave 7b ships expanded-by-default; collapse-by-tap
 *     can come later if the visual density complaint shows up.
 */

"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Sigil } from "@/components/Sigil";
import { quotes, type CharacterKey, type FilmId } from "@/lib/seed/quotes";
import { charabiaData } from "@/lib/seed/charabia-data";
import { anachronismEntries } from "@/lib/seed/anachronism-data";
import { carnetCategories } from "@/lib/seed/carnet-data";

type Tab = "citations" | "vocabulaire" | "anachronismes" | "carnet";

const FILMS: { id: FilmId; label: string; year: number }[] = [
  { id: "v1", label: "I", year: 1993 },
  { id: "v2", label: "II", year: 1998 },
  { id: "v3", label: "III", year: 2016 },
];

const CHARACTERS_ORDER: CharacterKey[] = [
  "Godefroy",
  "Jacquouille",
  "Jacquart",
  "Béatrice",
  "Frenegonde",
  "Dame Ginette",
  "Enfant",
  "Descendant",
];

export function GrimoireBrowser() {
  const [tab, setTab] = useState<Tab>("citations");

  return (
    <main
      className="tx-night grain relative mx-auto flex min-h-dvh max-w-md flex-col overflow-hidden"
    >
      {/* Brand bar — same wordmark as home for spatial continuity. */}
      <div
        className="flex items-center justify-between border-b border-gr-gold/10 bg-gr-coal px-4 py-1.5"
      >
        <Link
          href="/"
          aria-label="Retour à l'accueil"
          className="font-display text-[10px] font-black uppercase tracking-rune-wide text-gr-vellum-dim hover:text-gr-gold-bright"
        >
          ⚜ Le Grimoire
        </Link>
        <Link
          href="/"
          aria-label="Retour"
          className="text-[16px] text-gr-vellum-dim hover:text-gr-gold-bright"
        >
          ✕
        </Link>
      </div>

      {/* Page heading — same scale as the homepage hero copy. */}
      <header className="border-b border-gr-gold/15 bg-gradient-to-b from-gr-ink-2 to-gr-coal px-4 py-3">
        <div className="font-display text-[10px] uppercase tracking-rune-wide text-gr-vellum-dim">
          ◆ Bibliothèque
        </div>
        <div className="t-quote mt-0.5 text-2xl uppercase leading-none text-gr-gold-bright">
          Le Grimoire
        </div>
        <div className="mt-1.5 text-[12px] italic text-gr-vellum-dim">
          Toutes les répliques, le vocabulaire et les anachronismes
          de la trilogie — à parcourir hors ration.
        </div>
      </header>

      {/* Tab strip — sticky so it survives long-list scrolling.
          Wave-7c shipped 4 tabs but the original `flex-1 + long
          labels` combo made the 4th tab clip past the parent's
          `overflow-hidden`, so users only saw 3. Fix: shorter
          labels ("Lexique" / "Anachro.") + remove counts from
          tabs (they're noisy) + horizontal-scroll fallback in
          case the device is narrower than expected. The tab
          buttons keep `flex-1` so they distribute equally on
          phones that fit all four; the `overflow-x-auto` only
          kicks in if labels still overflow. */}
      <nav
        className="no-scrollbar sticky top-0 z-10 flex gap-1 overflow-x-auto border-b border-gr-gold/10 bg-gr-coal/95 px-3 py-2 backdrop-blur"
        role="tablist"
      >
        <TabButton
          id="citations"
          active={tab === "citations"}
          onClick={() => setTab("citations")}
          label="Citations"
        />
        <TabButton
          id="vocabulaire"
          active={tab === "vocabulaire"}
          onClick={() => setTab("vocabulaire")}
          label="Lexique"
        />
        <TabButton
          id="anachronismes"
          active={tab === "anachronismes"}
          onClick={() => setTab("anachronismes")}
          label="Anachro."
        />
        <TabButton
          id="carnet"
          active={tab === "carnet"}
          onClick={() => setTab("carnet")}
          label="Carnet"
        />
      </nav>

      {/* Body — scrolls under sticky tabs */}
      <div className="no-scrollbar flex-1 overflow-y-auto px-4 pb-8 pt-3">
        {tab === "citations" && <CitationsTab />}
        {tab === "vocabulaire" && <VocabulaireTab />}
        {tab === "anachronismes" && <AnachronismesTab />}
        {tab === "carnet" && <CarnetTab />}
      </div>
    </main>
  );
}

// ─────────────────────────────────────────────────────────────────
// Tab button
// ─────────────────────────────────────────────────────────────────

function TabButton({
  id,
  active,
  onClick,
  label,
}: {
  id: string;
  active: boolean;
  onClick: () => void;
  label: string;
}) {
  return (
    <button
      type="button"
      role="tab"
      id={`tab-${id}`}
      aria-selected={active}
      onClick={onClick}
      // flex-1 + min-w-0 lets the buttons distribute evenly when
      // they fit, and shrink past their text content when they
      // don't (text truncates with the white-space + overflow).
      // whitespace-nowrap prevents "Anachro." from wrapping to two
      // lines on the narrowest phones.
      className="flex-1 shrink-0 whitespace-nowrap rounded-sharp border px-2 py-1.5 font-display text-[10.5px] font-black uppercase tracking-rune transition"
      style={{
        background: active
          ? "rgba(255,214,107,0.12)"
          : "rgba(232,215,166,0.04)",
        borderColor: active ? "#FFD66B" : "rgba(233,185,73,0.18)",
        color: active ? "#FFD66B" : "#9C8B5F",
      }}
    >
      {label}
    </button>
  );
}

// ─────────────────────────────────────────────────────────────────
// Tab 1 — Citations
// ─────────────────────────────────────────────────────────────────

function CitationsTab() {
  const [filmFilter, setFilmFilter] = useState<FilmId | "all">("all");
  const [charFilter, setCharFilter] = useState<CharacterKey | "all">("all");
  const [search, setSearch] = useState("");

  const filtered = useMemo(() => {
    const norm = (s: string) =>
      s
        .normalize("NFD")
        .replace(/[̀-ͯ]/g, "")
        .toLowerCase();
    const needle = norm(search.trim());
    return quotes.filter((q) => {
      if (filmFilter !== "all" && q.m !== filmFilter) return false;
      if (charFilter !== "all" && q.chr !== charFilter) return false;
      if (needle && !norm(q.text).includes(needle)) return false;
      return true;
    });
  }, [filmFilter, charFilter, search]);

  return (
    <>
      {/* Film filter row */}
      <div className="mb-2 flex gap-1.5">
        <FilterChip
          active={filmFilter === "all"}
          onClick={() => setFilmFilter("all")}
          label="Tous"
        />
        {FILMS.map((f) => (
          <FilterChip
            key={f.id}
            active={filmFilter === f.id}
            onClick={() => setFilmFilter(f.id)}
            label={`${f.label} · ${f.year}`}
          />
        ))}
      </div>

      {/* Character filter row */}
      <div className="mb-2 flex flex-wrap gap-1.5">
        <FilterChip
          active={charFilter === "all"}
          onClick={() => setCharFilter("all")}
          label="Tous"
          small
        />
        {CHARACTERS_ORDER.map((c) => (
          <FilterChip
            key={c}
            active={charFilter === c}
            onClick={() => setCharFilter(c)}
            label={c}
            small
          />
        ))}
      </div>

      {/* Search input */}
      <input
        type="search"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder="Chercher dans les répliques…"
        className="mb-3 w-full rounded-sharp border border-gr-gold/20 bg-gr-coal px-3 py-2 text-sm text-gr-vellum placeholder:text-gr-vellum-dim/50 focus:border-gr-gold-bright focus:outline-none"
      />

      <div className="mb-2 text-[11px] italic text-gr-vellum-dim">
        {filtered.length} citation{filtered.length === 1 ? "" : "s"}
        {filtered.length === 0 && " — affine tes filtres."}
      </div>

      <ul className="flex flex-col gap-2">
        {filtered.map((q) => (
          <li
            key={q.id}
            className="rounded-sharp border border-gr-gold/15 bg-gr-coal/60 p-3"
          >
            {/* Header row — speaker + film */}
            <div className="mb-1.5 flex items-center justify-between gap-2 text-[10px] uppercase tracking-rune text-gr-vellum-dim">
              <div className="flex items-center gap-1.5">
                <Sigil name={q.chr} size={16} />
                <span>{q.chr}</span>
              </div>
              <span className="text-gr-vellum-dim/70">
                {q.m === "v1" ? "I" : q.m === "v2" ? "II" : "III"} ·{" "}
                {q.scene}
              </span>
            </div>
            <p className="t-quote text-[15px] leading-snug text-gr-vellum">
              {q.text}
            </p>
          </li>
        ))}
      </ul>
    </>
  );
}

// ─────────────────────────────────────────────────────────────────
// Tab 2 — Vocabulaire (Charabia glossary)
// ─────────────────────────────────────────────────────────────────

function VocabulaireTab() {
  const [search, setSearch] = useState("");

  const entries = useMemo(() => {
    const norm = (s: string) =>
      s
        .normalize("NFD")
        .replace(/[̀-ͯ]/g, "")
        .toLowerCase();
    const needle = norm(search.trim());
    return Object.values(charabiaData)
      .filter((entry) => {
        if (!needle) return true;
        return (
          norm(entry.word).includes(needle) ||
          norm(entry.real).includes(needle)
        );
      })
      .sort((a, b) => a.word.localeCompare(b.word, "fr"));
  }, [search]);

  return (
    <>
      <input
        type="search"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder="Chercher un mot ou une définition…"
        className="mb-3 w-full rounded-sharp border border-gr-gold/20 bg-gr-coal px-3 py-2 text-sm text-gr-vellum placeholder:text-gr-vellum-dim/50 focus:border-gr-gold-bright focus:outline-none"
      />

      <div className="mb-2 text-[11px] italic text-gr-vellum-dim">
        {entries.length} mot{entries.length === 1 ? "" : "s"}
        {entries.length === 0 && " — rien à cette enseigne."}
      </div>

      <ul className="flex flex-col gap-2">
        {entries.map((entry) => (
          <li
            key={entry.word}
            className="rounded-sharp border border-gr-gold/15 bg-gr-coal/60 p-3"
          >
            <div className="font-display text-[18px] font-black text-gr-gold-bright">
              {entry.word}
            </div>
            <p className="mt-1 text-[13px] leading-snug text-gr-vellum">
              {entry.real}
            </p>
          </li>
        ))}
      </ul>
    </>
  );
}

// ─────────────────────────────────────────────────────────────────
// Tab 3 — Anachronismes
// ─────────────────────────────────────────────────────────────────

function AnachronismesTab() {
  return (
    <ul className="flex flex-col gap-2">
      {anachronismEntries.map((entry) => (
        <li
          key={entry.id}
          className="rounded-sharp border border-gr-gold/15 bg-gr-coal/60 p-3"
        >
          <div className="mb-1 flex items-center gap-1.5 text-[10px] uppercase tracking-rune text-gr-vellum-dim">
            <Sigil name={entry.speaker} size={14} />
            <span>{entry.speaker}</span>
          </div>
          {/* Renaming → modern object: medieval term in gold (the
              "puzzle"), arrow, modern object in vellum. Reads as a
              dictionary entry. */}
          <div className="flex items-baseline gap-2">
            <span className="font-display text-[16px] font-black text-gr-gold-bright">
              « {entry.medievalName} »
            </span>
          </div>
          <div className="mt-1 flex items-baseline gap-2 text-[13px] text-gr-vellum">
            <span className="text-gr-vellum-dim">→</span>
            <span>{entry.modernObject}</span>
          </div>
          {entry.scene && (
            <div className="mt-1.5 text-[11px] italic leading-snug text-gr-vellum-dim">
              {entry.scene}
            </div>
          )}
        </li>
      ))}
    </ul>
  );
}

// ─────────────────────────────────────────────────────────────────
// Tab 4 — Carnet (categorised content)
// ─────────────────────────────────────────────────────────────────

function CarnetTab() {
  return (
    <div className="flex flex-col gap-5">
      {carnetCategories.map((cat) => (
        <section key={cat.id}>
          <div className="mb-1 font-display text-[11px] font-black uppercase tracking-rune-wide text-gr-gold">
            ◆ {cat.title}
          </div>
          <div className="mb-2 text-[11px] italic leading-snug text-gr-vellum-dim">
            {cat.subtitle}
          </div>
          <ul className="flex flex-col gap-1.5">
            {cat.entries.map((entry, i) => (
              <li
                key={i}
                className="rounded-sharp border border-gr-gold/12 bg-gr-coal/40 p-2.5"
              >
                <div className="font-display text-[14px] font-bold text-gr-gold-bright">
                  {entry.term}
                </div>
                <div className="mt-0.5 text-[12.5px] leading-snug text-gr-vellum">
                  {entry.definition}
                </div>
                {entry.example && (
                  <div className="mt-1 text-[11px] italic leading-snug text-gr-vellum-dim">
                    {entry.example}
                  </div>
                )}
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────
// Filter chip — small reusable button
// ─────────────────────────────────────────────────────────────────

function FilterChip({
  active,
  onClick,
  label,
  small,
}: {
  active: boolean;
  onClick: () => void;
  label: string;
  small?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-full border font-display font-bold uppercase tracking-rune transition ${
        small ? "px-2 py-0.5 text-[9px]" : "px-2.5 py-1 text-[10px]"
      }`}
      style={{
        background: active
          ? "rgba(255,214,107,0.12)"
          : "rgba(232,215,166,0.04)",
        borderColor: active ? "#FFD66B" : "rgba(233,185,73,0.18)",
        color: active ? "#FFD66B" : "#9C8B5F",
      }}
    >
      {label}
    </button>
  );
}
