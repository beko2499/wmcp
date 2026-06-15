import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { createHash, randomBytes } from "crypto";
import { authOptions } from "@/lib/auth";
import { db, apiTokens } from "@wmcp/db";
import { eq, and } from "drizzle-orm";

function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

// GET — list tokens (without the raw value)
export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const tokens = await db.query.apiTokens.findMany({
    where: and(
      eq(apiTokens.userId, session.user.id),
      eq(apiTokens.revoked, false)
    ),
    columns: { tokenHash: false },
  });

  return NextResponse.json({ tokens });
}

// POST — create a new token
export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { name } = (await req.json()) as { name: string };
  if (!name?.trim()) {
    return NextResponse.json({ error: "Token name is required" }, { status: 400 });
  }

  const rawToken = randomBytes(32).toString("hex");
  const tokenHash = hashToken(rawToken);

  await db.insert(apiTokens).values({
    userId: session.user.id,
    tokenHash,
    name: name.trim(),
  });

  // Return raw token only once — never stored in plaintext
  return NextResponse.json({ token: rawToken, name: name.trim() }, { status: 201 });
}
