import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

/** The picture shown when a page is shared on WhatsApp, Facebook, X… (1200×630) */
export const alt = "Unique Home Service, Tirupattur";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const SERVICES = ["Cleaning", "Packing & Movers", "Pest Control", "Technical", "Construction", "Rentals", "Events"];

export default async function OpengraphImage() {
  const logo = await readFile(join(process.cwd(), "public/logo-mark-4k.png"));
  const logoSrc = `data:image/png;base64,${logo.toString("base64")}`;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "64px 72px",
          background: "linear-gradient(125deg, #0f3329 0%, #14463a 45%, #1b5e4a 80%, #226d55 100%)",
          color: "#f6f1e6",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 28 }}>
          <div style={{ display: "flex", width: 132, height: 132, borderRadius: 32, background: "#fbf8f1", alignItems: "center", justifyContent: "center" }}>
            <img src={logoSrc} width={100} height={105} alt="" />
          </div>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ display: "flex", fontSize: 64, fontWeight: 800, letterSpacing: -1 }}>
              Unique&nbsp;<span style={{ color: "#c7d9cb" }}>Home</span>&nbsp;Service
            </div>
            <div style={{ fontSize: 26, color: "#c7d9cb", letterSpacing: 3, textTransform: "uppercase", marginTop: 6 }}>
              Your trusted partner for every home need
            </div>
          </div>
        </div>

        <div style={{ display: "flex", flexWrap: "wrap", gap: 14 }}>
          {SERVICES.map((s) => (
            <div key={s} style={{ display: "flex", padding: "12px 24px", borderRadius: 999, background: "rgba(255,255,255,0.09)", border: "1px solid rgba(199,217,203,0.3)", fontSize: 28, fontWeight: 600 }}>
              {s}
            </div>
          ))}
        </div>

        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", fontSize: 28, color: "#e6efe8" }}>
          <div style={{ display: "flex" }}>Tirupattur · Vaniyambadi · Ambur · Krishnagiri &amp; nearby</div>
          <div style={{ display: "flex", alignItems: "center", gap: 10, fontWeight: 700, color: "#f6f1e6", whiteSpace: "nowrap" }}>
            <svg width="30" height="30" viewBox="0 0 24 24">
              <path fill="#FBBC05" d="M12 2.5l2.9 6 6.6.8-4.9 4.5 1.3 6.5L12 17l-5.9 3.3 1.3-6.5L2.5 9.3l6.6-.8z" />
            </svg>
            4.8 on Google
          </div>
        </div>
      </div>
    ),
    size
  );
}
