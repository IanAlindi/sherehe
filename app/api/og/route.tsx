import { ImageResponse } from "next/og";

// Dynamic Open Graph card for shared event links — a black & white poster card.
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const title = (searchParams.get("title") || "Live events across Kenya").slice(0, 90);
  const meta = (searchParams.get("meta") || "Concerts · festivals · nightlife").slice(0, 90);
  const img = searchParams.get("img");

  return new ImageResponse(
    (
      <div style={{ display: "flex", width: "100%", height: "100%", background: "#ffffff" }}>
        {img ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={img}
            alt=""
            width={470}
            height={630}
            style={{ width: 470, height: 630, objectFit: "cover", filter: "grayscale(1)" }}
          />
        ) : null}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
            flex: 1,
            padding: "70px 64px",
          }}
        >
          <div style={{ display: "flex", fontSize: 26, letterSpacing: 8, color: "#b0894a", fontWeight: 700 }}>
            SHEREHE · KENYA
          </div>
          <div
            style={{
              display: "flex",
              fontSize: title.length > 42 ? 56 : 70,
              fontWeight: 800,
              color: "#141414",
              lineHeight: 1.04,
              marginTop: 28,
            }}
          >
            {title}
          </div>
          <div style={{ display: "flex", fontSize: 30, color: "#6e6e6e", marginTop: 26 }}>{meta}</div>
          <div
            style={{
              display: "flex",
              marginTop: 44,
              background: "#141414",
              color: "#ffffff",
              padding: "16px 30px",
              borderRadius: 999,
              fontSize: 26,
              alignSelf: "flex-start",
            }}
          >
            Get tickets →
          </div>
        </div>
      </div>
    ),
    { width: 1200, height: 630 }
  );
}
