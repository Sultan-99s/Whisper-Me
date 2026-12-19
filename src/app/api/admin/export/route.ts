import { isAdmin } from "@/lib/auth";
import { apptWhere, parseApptFilters } from "@/lib/admin-data";
import { prisma } from "@/lib/db";
import { dhakaParts } from "@/lib/time";

// Quote every cell, and stop spreadsheet apps from treating cells as formulas.
const cell = (v: unknown) => {
  let s = v == null ? "" : String(v);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return `"${s.replace(/"/g, '""')}"`;
};

export async function GET(request: Request) {
  if (!(await isAdmin())) return new Response("Unauthorized", { status: 401 });
  const params = Object.fromEntries(new URL(request.url).searchParams);
  const rows = await prisma.appointment.findMany({ where: apptWhere(parseApptFilters(params)), orderBy: { startsAt: "asc" } });

  const header = ["Email", "Date", "Time (Bangladesh)", "Minutes", "Status", "Verified", "Meeting link", "Created"];
  const lines = rows.map((a) => {
    const { date, time } = dhakaParts(a.startsAt);
    return [a.email, date, time, a.durationMin, a.status, a.verified ? "yes" : "no", a.meetingLink ?? "", a.createdAt.toISOString()].map(cell).join(",");
  });
  const body = "\uFEFF" + [header.map(cell).join(","), ...lines].join("\r\n");
  return new Response(body, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="whisper-me-appointments-${new Date().toISOString().slice(0, 10)}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
