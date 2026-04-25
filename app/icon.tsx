import { ImageResponse } from "next/og";

/**
 * 192×192 PWA icon — generated at build time by Next.js's icon convention.
 * Wax-seal aesthetic: blood-red gradient circle with the fleur-de-lys ⚜
 * sigil in vellum.
 *
 * Replaceable later with a hand-designed PNG in /public/icon.png; for now
 * the dynamic SVG-via-OG keeps everything on-brand without a designer.
 */
export const size = { width: 192, height: 192 };
export const contentType = "image/png";

export default function Icon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          background: "#14100B",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <div
          style={{
            width: 160,
            height: 160,
            borderRadius: "50%",
            background:
              "radial-gradient(circle at 35% 30%, #C8392A 0%, #8C2A1B 60%, #5C1B11 100%)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            color: "rgba(255,220,200,0.85)",
            fontSize: 96,
            fontWeight: 900,
          }}
        >
          ⚜
        </div>
      </div>
    ),
    { ...size }
  );
}
