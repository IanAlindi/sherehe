import { ImageResponse } from "next/og";

// Generated app icon (sized via ?s=) for the web manifest — an ink tile with a
// cream serif "S". Avoids shipping binary image assets.
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const s = Math.min(Math.max(Number(searchParams.get("s")) || 512, 48), 512);
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#141414",
          color: "#f1ece0",
          fontSize: s * 0.62,
          fontWeight: 800,
          fontFamily: "serif",
        }}
      >
        S
      </div>
    ),
    { width: s, height: s }
  );
}
