import { ImageResponse } from "@vercel/og";

import type { ShareCardKind, RankKey } from "@/lib/api/types";

// =====================================================================
// GET /api/share/[kind]
//
// Server-renders a 1080x1920 PNG share card via @vercel/og. Four kinds:
//   - sceau    — "I sealed my compagnie" / first-rank sigil
//   - streak   — "X-day streak" celebration
//   - verdict  — daily ration verdict (RATION TENUE — 5/6)
//   - fail     — daily ration failure (RATION ROMPUE)
//
// Query string (see ShareCardQuery in lib/api/types.ts):
//   user      — display_name (e.g. "Gilles") — REQUIRED
//   rank_key  — RankKey (one of pelerin/ecuyer/chevalier/seigneur)
//   data      — JSON-encoded payload, kind-specific. Examples:
//                 sceau   → { "compagnie_name": "Les Mille Quenouilles",
//                             "sigil": "⚜" }
//                 streak  → { "streak": 12 }
//                 verdict → { "score": 5, "total": 6, "quote": "..." }
//                 fail    → { "score": 2, "total": 6, "quote": "..." }
//   t         — cache-buster
//
// CACHE
//   1080×1920 is heavy. We cache aggressively at the CDN layer for 1h.
//   The frontend can change the `t` param to force a re-render.
//
// FIDELITY
//   This is "on-brand and legible at thumbnail size" — not pixel-perfect
//   to the prototype's `ShareCard` component. Fonts are not bundled (no
//   custom Cinzel/Telefon registration here), so we lean on
//   `font-family: serif` which Satori falls back to its built-in serif.
// =====================================================================

// Force this route to run dynamically rather than at build-time.
// Otherwise Next.js tries to prerender and fails because it doesn't have
// query params at build.
export const dynamic = "force-dynamic";

// Don't run on the Edge runtime — that would skip the @vercel/og bundle
// optimisation, but it also means we can't read process.env.SUPABASE_*.
// Pure node is fine for image rendering and matches the rest of the app.
export const runtime = "nodejs";

// ─── Brand palette (mirrors :root in app/globals.css) ────────────────
const COLOR = {
  coal: "#14100b",
  ink: "#0e0a07",
  ink2: "#1a130c",
  leather: "#2b1d11",
  vellum: "#e8d7a6",
  vellumDim: "#b89a55",
  gold: "#e9b949",
  goldBright: "#ffd66b",
  goldDeep: "#8c6418",
  blood: "#8c2a1b",
  bloodBright: "#c8392a",
  joy: "#7ddb99",
} as const;

// ─── Rank labels (Cinzel-only in the prototype, here just plain text)
const RANK_NAME: Record<RankKey, string> = {
  pelerin: "Pèlerin",
  ecuyer: "Écuyer",
  chevalier: "Chevalier",
  seigneur: "Seigneur de Montmirail",
};

const VALID_KINDS: ShareCardKind[] = ["sceau", "streak", "verdict", "fail"];

/** Best-effort JSON parse with a fallback. */
function safeParseJson<T>(raw: string | null): T | null {
  if (!raw) return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

/** Truncate a quote to keep it legible on the card. */
function clampQuote(s: string, max = 160): string {
  if (s.length <= max) return s;
  return s.slice(0, max - 1).trimEnd() + "…";
}

// ─── JSX building blocks ─────────────────────────────────────────────

/**
 * Wax-seal stamp. Pure CSS via radial gradient — no image asset needed.
 * Sized via the `size` prop so different cards can scale it.
 *
 * Why a function returning JSX rather than a real component?
 *   @vercel/og's JSX is a Satori subset — refs, hooks, and most React
 *   features don't apply. Inline factories keep the contract honest.
 */
function WaxSeal({
  size = 480,
  glyph = "⚜",
}: {
  size?: number;
  glyph?: string;
}) {
  return (
    <div
      style={{
        width: size,
        height: size,
        borderRadius: "50%",
        background:
          "radial-gradient(circle at 35% 30%, #E9B949 0%, #B8841C 55%, #6E5210 100%)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        boxShadow: "0 8px 28px rgba(0,0,0,0.6), inset 0 2px 4px rgba(255,214,107,0.4)",
        // Subtle ring around the seal.
        border: `4px solid ${COLOR.goldDeep}`,
      }}
    >
      <span
        style={{
          fontSize: size * 0.5,
          color: COLOR.ink,
          fontFamily: "serif",
          fontWeight: 900,
          letterSpacing: "-0.04em",
        }}
      >
        {glyph}
      </span>
    </div>
  );
}

/** Page chrome shared by every variant: dark night background + footer. */
function PageFrame({
  children,
  user,
  rankKey,
}: {
  children: React.ReactNode;
  user: string;
  rankKey: RankKey;
}) {
  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "space-between",
        // Vertical "candlelight" gradient — matches .tx-night intent.
        background:
          `radial-gradient(ellipse at 50% 30%, ${COLOR.leather} 0%, ${COLOR.ink2} 50%, ${COLOR.coal} 100%)`,
        color: COLOR.vellum,
        fontFamily: "serif",
        padding: "120px 80px",
      }}
    >
      {children}
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 16,
        }}
      >
        <span
          style={{
            fontSize: 44,
            color: COLOR.goldBright,
            letterSpacing: "0.16em",
            textTransform: "uppercase",
            fontWeight: 700,
          }}
        >
          {user}
        </span>
        <span
          style={{
            fontSize: 32,
            color: COLOR.vellumDim,
            letterSpacing: "0.22em",
            textTransform: "uppercase",
          }}
        >
          {RANK_NAME[rankKey]}
        </span>
        <span
          style={{
            fontSize: 24,
            color: COLOR.goldDeep,
            letterSpacing: "0.16em",
            textTransform: "uppercase",
            marginTop: 16,
          }}
        >
          le grimoire de montmirail
        </span>
      </div>
    </div>
  );
}

// ─── Per-kind composers ──────────────────────────────────────────────

function renderSceau(args: {
  user: string;
  rankKey: RankKey;
  data: { compagnie_name?: string; sigil?: string } | null;
}) {
  const compagnieName = args.data?.compagnie_name ?? "Une compagnie";
  const sigil = args.data?.sigil ?? "⚜";
  return (
    <PageFrame user={args.user} rankKey={args.rankKey}>
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 64,
        }}
      >
        <span
          style={{
            fontSize: 36,
            color: COLOR.gold,
            letterSpacing: "0.22em",
            textTransform: "uppercase",
          }}
        >
          Compagnie scellée
        </span>
        <WaxSeal size={520} glyph={sigil} />
        <span
          style={{
            fontSize: 56,
            color: COLOR.goldBright,
            fontWeight: 900,
            letterSpacing: "-0.01em",
            textAlign: "center",
            maxWidth: 800,
          }}
        >
          {compagnieName}
        </span>
      </div>
    </PageFrame>
  );
}

function renderStreak(args: {
  user: string;
  rankKey: RankKey;
  data: { streak?: number } | null;
}) {
  const streak = args.data?.streak ?? 1;
  return (
    <PageFrame user={args.user} rankKey={args.rankKey}>
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 48,
        }}
      >
        <span
          style={{
            fontSize: 36,
            color: COLOR.gold,
            letterSpacing: "0.22em",
            textTransform: "uppercase",
          }}
        >
          Que trépasse si je faiblis
        </span>
        <WaxSeal size={420} glyph="🔥" />
        <span
          style={{
            fontSize: 240,
            color: COLOR.goldBright,
            fontWeight: 900,
            letterSpacing: "-0.04em",
            lineHeight: 1,
          }}
        >
          {streak}
        </span>
        <span
          style={{
            fontSize: 48,
            color: COLOR.vellum,
            letterSpacing: "0.16em",
            textTransform: "uppercase",
          }}
        >
          jours d'affilée
        </span>
      </div>
    </PageFrame>
  );
}

function renderVerdict(args: {
  user: string;
  rankKey: RankKey;
  data: { score?: number; total?: number; quote?: string } | null;
}) {
  const score = args.data?.score ?? 0;
  const total = args.data?.total ?? 6;
  const quote = clampQuote(args.data?.quote ?? "");
  return (
    <PageFrame user={args.user} rankKey={args.rankKey}>
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 56,
        }}
      >
        <span
          style={{
            fontSize: 56,
            color: COLOR.goldBright,
            letterSpacing: "0.16em",
            textTransform: "uppercase",
            fontWeight: 900,
          }}
        >
          Ration tenue
        </span>
        <span
          style={{
            fontSize: 200,
            color: COLOR.goldBright,
            fontWeight: 900,
            letterSpacing: "-0.04em",
          }}
        >
          {score}/{total}
        </span>
        {quote.length > 0 ? (
          <div
            style={{
              display: "flex",
              maxWidth: 850,
              padding: "32px 40px",
              background: COLOR.leather,
              borderRadius: 3,
              borderLeft: `6px solid ${COLOR.gold}`,
            }}
          >
            <span
              style={{
                fontSize: 38,
                color: COLOR.vellum,
                fontStyle: "italic",
                lineHeight: 1.3,
                textAlign: "center",
              }}
            >
              « {quote} »
            </span>
          </div>
        ) : null}
      </div>
    </PageFrame>
  );
}

function renderFail(args: {
  user: string;
  rankKey: RankKey;
  data: { score?: number; total?: number; quote?: string } | null;
}) {
  const score = args.data?.score ?? 0;
  const total = args.data?.total ?? 6;
  const quote = clampQuote(args.data?.quote ?? "");
  return (
    <PageFrame user={args.user} rankKey={args.rankKey}>
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 56,
        }}
      >
        <span
          style={{
            fontSize: 56,
            color: COLOR.bloodBright,
            letterSpacing: "0.16em",
            textTransform: "uppercase",
            fontWeight: 900,
          }}
        >
          Ration rompue
        </span>
        <span
          style={{
            fontSize: 200,
            color: COLOR.bloodBright,
            fontWeight: 900,
            letterSpacing: "-0.04em",
          }}
        >
          {score}/{total}
        </span>
        <span
          style={{
            fontSize: 64,
            color: COLOR.goldBright,
            fontWeight: 900,
            letterSpacing: "0.04em",
            fontStyle: "italic",
          }}
        >
          Mortecouille !
        </span>
        {quote.length > 0 ? (
          <div
            style={{
              display: "flex",
              maxWidth: 850,
              padding: "28px 36px",
              background: COLOR.leather,
              borderRadius: 3,
              borderLeft: `6px solid ${COLOR.blood}`,
            }}
          >
            <span
              style={{
                fontSize: 34,
                color: COLOR.vellum,
                fontStyle: "italic",
                lineHeight: 1.3,
                textAlign: "center",
              }}
            >
              « {quote} »
            </span>
          </div>
        ) : null}
      </div>
    </PageFrame>
  );
}

// ─── Route handler ───────────────────────────────────────────────────

export async function GET(
  request: Request,
  context: { params: { kind: string } }
) {
  const kind = context.params.kind as ShareCardKind;
  if (!VALID_KINDS.includes(kind)) {
    return new Response(JSON.stringify({ error: "validation" }), {
      status: 400,
      headers: { "content-type": "application/json" },
    });
  }

  const url = new URL(request.url);
  const user = url.searchParams.get("user") ?? "Visiteur";
  const rankKeyRaw = url.searchParams.get("rank_key");
  const rankKey: RankKey = (
    ["pelerin", "ecuyer", "chevalier", "seigneur"] as readonly string[]
  ).includes(rankKeyRaw ?? "")
    ? (rankKeyRaw as RankKey)
    : "pelerin";

  const data = safeParseJson<Record<string, unknown>>(
    url.searchParams.get("data")
  );

  // Compose the JSX per-kind. We type each composer's data argument
  // permissively because the shape varies — defensive defaults are
  // applied inside each composer.
  let element: React.ReactElement;
  switch (kind) {
    case "sceau":
      element = renderSceau({
        user,
        rankKey,
        data: (data ?? null) as { compagnie_name?: string; sigil?: string } | null,
      });
      break;
    case "streak":
      element = renderStreak({
        user,
        rankKey,
        data: (data ?? null) as { streak?: number } | null,
      });
      break;
    case "verdict":
      element = renderVerdict({
        user,
        rankKey,
        data: (data ?? null) as {
          score?: number;
          total?: number;
          quote?: string;
        } | null,
      });
      break;
    case "fail":
      element = renderFail({
        user,
        rankKey,
        data: (data ?? null) as {
          score?: number;
          total?: number;
          quote?: string;
        } | null,
      });
      break;
  }

  return new ImageResponse(element, {
    width: 1080,
    height: 1920,
    headers: {
      // 1h CDN cache. Frontend uses a `t=` param to bust when needed
      // (e.g. when the underlying score/quote changes).
      "Cache-Control": "public, max-age=3600, s-maxage=3600",
    },
  });
}
