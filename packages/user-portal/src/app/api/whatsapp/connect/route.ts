import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

const WA_URL = process.env["WA_SERVICE_URL"] ?? "http://localhost:3001";
const SECRET = process.env["INTERNAL_SERVICE_SECRET"] ?? "";

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // force=1 → إعادة ربط جديدة (تمسح الجلسة القديمة وتُزامن كل المحادثات)
  const force = req.nextUrl.searchParams.get("force") === "1";
  const res = await fetch(
    `${WA_URL}/session/${session.user.id}/connect${force ? "?force=1" : ""}`,
    {
      method: "POST",
      headers: { "X-Internal-Secret": SECRET },
    }
  );
  const data = (await res.json()) as { qr?: string; error?: string };

  if (!res.ok) {
    return NextResponse.json({ error: data.error }, { status: res.status });
  }

  return NextResponse.json({ qr: data.qr });
}
