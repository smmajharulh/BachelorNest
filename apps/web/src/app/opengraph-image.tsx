import { ImageResponse } from "next/og";

// Default share image for every page that doesn't set its own (listings use their cover photo).
export const alt = "BachelorNest — bachelor seats, rooms & flats in Bashundhara R/A, Dhaka";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "center", padding: 80, background: "linear-gradient(135deg, #0a4485 0%, #0567cc 60%, #1e8af2 100%)", color: "white", fontFamily: "sans-serif" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 20, fontSize: 44, fontWeight: 700 }}>
          <svg width="72" height="72" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="white" /><path d="M32 13 12 30h6v20h11V38h6v12h11V30h6L32 13z" fill="#0567cc" /></svg>
          BachelorNest
        </div>
        <div style={{ marginTop: 40, fontSize: 68, fontWeight: 800, lineHeight: 1.1 }}>Bachelor seats, rooms & flats</div>
        <div style={{ marginTop: 16, fontSize: 40, opacity: 0.9 }}>Bashundhara R/A, Dhaka · near NSU, IUB & AIUB</div>
      </div>
    ),
    size,
  );
}
