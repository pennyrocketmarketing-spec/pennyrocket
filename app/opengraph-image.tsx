import { ImageResponse } from "next/og";

export const alt = "PennyRocket AI receptionist for UK businesses";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          background: "#EAF2FF",
          padding: "72px",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
            <div
              style={{
                width: 56,
                height: 56,
                borderRadius: 16,
                background: "#1450E0",
                color: "white",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: 32,
                fontWeight: 800,
              }}
            >
              P
            </div>
            <div style={{ fontSize: 36, fontWeight: 800, color: "#1450E0" }}>pennyrocket</div>
          </div>
          <div style={{ display: "flex", flexDirection: "column", maxWidth: 860 }}>
            <div style={{ fontSize: 72, fontWeight: 800, color: "#00164D", lineHeight: 1.05 }}>
              Never miss a customer, even when you&apos;re closed.
            </div>
            <div style={{ marginTop: 24, fontSize: 28, color: "#33406B" }}>
              AI receptionist for UK small and medium businesses. First month free.
            </div>
          </div>
        </div>
      </div>
    ),
    size,
  );
}
