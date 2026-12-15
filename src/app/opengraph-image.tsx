import { ImageResponse } from "next/og";

export const alt = "Voyabase travel operations workbench";
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: "#f3f4ef",
          color: "#171d19",
          padding: "64px",
          fontFamily: "Arial, sans-serif",
          position: "relative",
          overflow: "hidden",
        }}
      >
        <div
          style={{
            position: "absolute",
            right: -150,
            top: -220,
            width: 520,
            height: 520,
            borderRadius: 260,
            background: "#d9eee5",
          }}
        />
        <div
          style={{
            position: "absolute",
            inset: 0,
            display: "flex",
            opacity: 0.12,
            backgroundImage:
              "linear-gradient(#173c34 1px, transparent 1px), linear-gradient(90deg, #173c34 1px, transparent 1px)",
            backgroundSize: "42px 42px",
          }}
        />

        <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
          <div
            style={{
              width: 58,
              height: 58,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              borderRadius: 12,
              background: "#173c34",
              color: "#f8f8f2",
              fontSize: 30,
              fontWeight: 700,
            }}
          >
            V
          </div>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <span style={{ fontSize: 30, fontWeight: 700 }}>Voyabase</span>
            <span
              style={{
                marginTop: 6,
                fontSize: 13,
                letterSpacing: "3px",
                color: "#626b65",
              }}
            >
              TRAVEL OPERATIONS
            </span>
          </div>
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "flex-end",
            justifyContent: "space-between",
            gap: 64,
          }}
        >
          <div style={{ display: "flex", flexDirection: "column", maxWidth: 720 }}>
            <span
              style={{
                fontSize: 68,
                lineHeight: 1.03,
                letterSpacing: "-3.4px",
                fontWeight: 700,
              }}
            >
              A calmer operating base for life across borders.
            </span>
            <span
              style={{
                marginTop: 26,
                fontSize: 24,
                color: "#4d5852",
              }}
            >
              Stays · visas · taxes · money · cities
            </span>
          </div>

          <div
            style={{
              width: 300,
              display: "flex",
              flexDirection: "column",
              border: "1px solid #d8ddd5",
              borderRadius: 14,
              background: "#fffefa",
              padding: 24,
              boxShadow: "0 24px 60px rgba(23, 29, 25, 0.14)",
            }}
          >
            <span style={{ fontSize: 12, letterSpacing: "2px", color: "#62706a" }}>
              ACTIVE STAY
            </span>
            <span style={{ marginTop: 12, fontSize: 28, fontWeight: 700 }}>
              Chiang Mai
            </span>
            <span style={{ marginTop: 6, fontSize: 16, color: "#62706a" }}>
              Thailand · 19 days left
            </span>
            <div
              style={{
                marginTop: 24,
                display: "flex",
                flexDirection: "column",
                gap: 12,
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span style={{ color: "#62706a" }}>Visa buffer</span>
                <span style={{ fontWeight: 700 }}>12 days</span>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span style={{ color: "#62706a" }}>Budget used</span>
                <span style={{ fontWeight: 700 }}>64%</span>
              </div>
              <div
                style={{
                  display: "flex",
                  height: 8,
                  borderRadius: 4,
                  background: "#e7ebe3",
                  overflow: "hidden",
                }}
              >
                <div
                  style={{
                    width: "64%",
                    height: "100%",
                    borderRadius: 4,
                    background: "#167264",
                  }}
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    ),
    size,
  );
}
