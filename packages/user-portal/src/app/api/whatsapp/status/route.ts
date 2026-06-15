import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

const WA_URL = process.env["WA_SERVICE_URL"] ?? "http://localhost:3001";
const SECRET = process.env["INTERNAL_SERVICE_SECRET"] ?? "";

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const res = await fetch(`${WA_URL}/session/${session.user.id}/status`, {
    headers: { "X-Internal-Secret": SECRET },
  });
  const data = (await res.json()) as { status: string };
  return NextResponse.json(data);
}
