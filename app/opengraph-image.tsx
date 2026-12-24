import { ImageResponse } from "next/og";

export const alt = "Scout: find footballers who play like someone else";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

// Social preview: the same scouting-sheet look as the site, one real example row.
export default function Image() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: 72, background: "#f5f5f0", color: "#1c1917", fontFamily: "monospace" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
          <div style={{ width: 56, height: 56, background: "#14532d", borderRadius: 6, display: "flex", alignItems: "center", justifyContent: "center" }}>
            <div style={{ width: 40, height: 30, border: "3px solid #f5f5f0", display: "flex", justifyContent: "center" }}>
              <div style={{ width: 3, height: "100%", background: "#f5f5f0" }} />
            </div>
          </div>
          <div style={{ fontSize: 40, letterSpacing: 4 }}>SCOUT</div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <div style={{ fontSize: 64, lineHeight: 1.1, fontFamily: "sans-serif", fontWeight: 600 }}>Find footballers who play like someone else.</div>
          <div style={{ fontSize: 28, color: "#57534e" }}>832 players · Euro 2024 + Copa América 2024 · StatsBomb open data</div>
        </div>
        <div style={{ display: "flex", borderTop: "2px solid #1c1917", paddingTop: 20, fontSize: 28, justifyContent: "space-between" }}>
          <span>MAC ALLISTER → UGARTE</span>
          <span style={{ color: "#14532d" }}>0.79</span>
        </div>
      </div>
    ),
    size,
  );
}
