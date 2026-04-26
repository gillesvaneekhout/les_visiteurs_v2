import { ImageResponse } from "next/og";

/**
 * 180×180 Apple touch icon — generated at build time by Next.js's
 * apple-icon convention. Same wax-seal as icon.tsx, sized for iOS
 * home-screen install.
 */
export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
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
            width: 150,
            height: 150,
            borderRadius: "50%",
            background:
              "radial-gradient(circle at 35% 30%, #C8392A 0%, #8C2A1B 60%, #5C1B11 100%)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            color: "rgba(255,220,200,0.85)",
            fontSize: 90,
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
