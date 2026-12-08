import { ImageResponse } from "next/og";
import { db } from "@/lib/db";
import { getCity } from "@/lib/psgc";
import { OG_SIZE, OgFrame } from "@/lib/ogcard";

export const size = OG_SIZE;
export const contentType = "image/png";
export const alt = "HanapGawa provider profile";

// Same privacy projection as the profile page and its metadata: first name,
// last initial, city, public stats. Never the photo — profile photos are
// served to signed-in users only.
export default async function Image({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const u = await db.user
    .findFirst({
      where: { id, isProvider: true, status: "ACTIVE" },
      select: {
        firstName: true,
        lastName: true,
        cityCode: true,
        kycLevel: true,
        providerCategories: { select: { category: { select: { name: true } } }, take: 3 },
      },
    })
    .catch(() => null);

  const [completed, rating] = u
    ? await Promise.all([
        db.job.count({ where: { assignedProviderId: id, status: "COMPLETED" } }),
        db.review.aggregate({ where: { rateeId: id }, _avg: { rating: true }, _count: { rating: true } }),
      ])
    : [0, null];

  const name = u ? `${u.firstName} ${u.lastName.charAt(0).toUpperCase()}.` : "Service provider";
  const initials = u ? `${u.firstName.charAt(0)}${u.lastName.charAt(0)}`.toUpperCase() : "HG";
  const city = u ? getCity(u.cityCode)?.name ?? "" : "";
  const services = u?.providerCategories.map((pc) => pc.category.name).join(" · ") ?? "";
  const stats = [
    u && u.kycLevel >= 2 ? "ID verified" : u && u.kycLevel >= 1 ? "Phone verified" : null,
    completed > 0 ? `${completed} ${completed === 1 ? "job" : "jobs"} completed` : null,
    rating && rating._count.rating > 0 ? `${(rating._avg.rating ?? 0).toFixed(1)} / 5 rating` : null,
  ].filter(Boolean) as string[];

  return new ImageResponse(
    (
      <OgFrame eyebrow={city} footer="Book directly · payment held in escrow until the job is done">
        <div style={{ display: "flex", alignItems: "center", gap: 40 }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              width: 168,
              height: 168,
              borderRadius: 84,
              background: "#ccfbf1",
              color: "#134e4a",
              fontSize: 72,
              fontWeight: 700,
            }}
          >
            {initials}
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            <div style={{ display: "flex", fontSize: 76, fontWeight: 700, lineHeight: 1.05 }}>{name}</div>
            {services && <div style={{ display: "flex", fontSize: 34, color: "#fbbf24" }}>{services}</div>}
            {stats.length > 0 && <div style={{ display: "flex", fontSize: 28, color: "#ccfbf1" }}>{stats.join("  ·  ")}</div>}
          </div>
        </div>
      </OgFrame>
    ),
    size,
  );
}
