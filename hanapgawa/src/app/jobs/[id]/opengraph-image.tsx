import { ImageResponse } from "next/og";
import { db } from "@/lib/db";
import { getCity } from "@/lib/psgc";
import { OG_SIZE, OgFrame, ogPesos } from "@/lib/ogcard";

export const size = OG_SIZE;
export const contentType = "image/png";
export const alt = "A job on HanapGawa";

// Public jobs only, and only the fields the public feed already shows. A
// direct booking request is private to one provider, so its card is the
// generic one: no title, no price, no city.
export default async function Image({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const job = await db.job
    .findFirst({
      where: { id, visibility: "PUBLIC" },
      select: { title: true, budgetCents: true, payType: true, cityCode: true, status: true, category: { select: { name: true } } },
    })
    .catch(() => null);

  if (!job) {
    return new ImageResponse(
      (
        <OgFrame eyebrow="" footer="Verified people · payment held in escrow">
          <div style={{ display: "flex", fontSize: 72, fontWeight: 700 }}>May kailangan? May kaya!</div>
        </OgFrame>
      ),
      size,
    );
  }

  const city = getCity(job.cityCode)?.name ?? "";
  const price = `${ogPesos(job.budgetCents)}${job.payType === "HOURLY" ? " / hr" : ""}`;
  const title = job.title.length > 80 ? `${job.title.slice(0, 77)}…` : job.title;
  const open = job.status === "OPEN";

  return new ImageResponse(
    (
      <OgFrame eyebrow={city} footer={open ? "Open for offers · payment held in escrow" : "Payment held in escrow"}>
        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          <div style={{ display: "flex", fontSize: 32, color: "#fbbf24" }}>{job.category.name}</div>
          <div style={{ display: "flex", fontSize: 68, fontWeight: 700, lineHeight: 1.1 }}>{title}</div>
          <div style={{ display: "flex", fontSize: 56, fontWeight: 700, color: "#fbbf24" }}>{price}</div>
        </div>
      </OgFrame>
    ),
    size,
  );
}
