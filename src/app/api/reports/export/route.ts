import { NextResponse, type NextRequest } from "next/server";
import { requireUserId } from "@/lib/auth/session";
import { getReport, type ReportPeriod } from "@/actions/progress";

function toCsv(rows: Awaited<ReturnType<typeof getReport>>): string {
  const header = "period,calories,protein,workoutMinutes,cardioMinutes,avgWeightKg";
  const lines = rows.map((r) =>
    [r.period, r.calories, r.protein, r.workoutMinutes, r.cardioMinutes, r.avgWeightKg ?? ""].join(",")
  );
  return [header, ...lines].join("\n");
}

export async function GET(req: NextRequest) {
  try {
    await requireUserId();
  } catch {
    return NextResponse.json({ error: "Login required" }, { status: 401 });
  }

  const period = (req.nextUrl.searchParams.get("period") as ReportPeriod) || "week";
  const periods = Number(req.nextUrl.searchParams.get("periods")) || 8;
  const rows = await getReport(period, periods);
  const csv = toCsv(rows);

  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv",
      "Content-Disposition": `attachment; filename="fitnova-report-${period}.csv"`,
    },
  });
}
