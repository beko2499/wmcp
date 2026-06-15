import { createHash } from "node:crypto";
import { db, apiTokens, toolCallLogs } from "@wmcp/db";
import { eq, and } from "drizzle-orm";

export function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export async function resolveUserFromToken(
  bearerToken: string
): Promise<string | null> {
  const hash = hashToken(bearerToken);
  const row = await db.query.apiTokens.findFirst({
    where: and(
      eq(apiTokens.tokenHash, hash),
      eq(apiTokens.revoked, false)
    ),
  });

  if (!row) return null;
  // Check expiry
  if (row.expiresAt && row.expiresAt < new Date()) return null;

  // Update last used timestamp (fire-and-forget)
  void db
    .update(apiTokens)
    .set({ lastUsedAt: new Date() })
    .where(eq(apiTokens.id, row.id));

  return row.userId;
}

export async function logToolCall(
  userId: string,
  toolName: string,
  success: boolean,
  errorMessage?: string
) {
  await db.insert(toolCallLogs).values({
    userId,
    toolName,
    success,
    errorMessage: errorMessage ?? null,
  });
}
