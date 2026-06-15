import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { db, apiTokens } from "@wmcp/db";
import { eq, and } from "drizzle-orm";

// DELETE — revoke a token
export async function DELETE(
  _req: NextRequest,
  { params }: { params: { id: string } }
) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  await db
    .update(apiTokens)
    .set({ revoked: true })
    .where(
      and(eq(apiTokens.id, params.id), eq(apiTokens.userId, session.user.id))
    );

  return NextResponse.json({ success: true });
}
