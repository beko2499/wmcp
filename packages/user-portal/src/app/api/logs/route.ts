import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { db, toolCallLogs } from "@wmcp/db";
import { eq, desc } from "drizzle-orm";

// آخر استدعاءات الأدوات للمستخدم الحالي (سجل النشاط)
export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const logs = await db
    .select({
      toolName: toolCallLogs.toolName,
      success: toolCallLogs.success,
      calledAt: toolCallLogs.calledAt,
    })
    .from(toolCallLogs)
    .where(eq(toolCallLogs.userId, session.user.id))
    .orderBy(desc(toolCallLogs.calledAt))
    .limit(8);

  return NextResponse.json({ logs });
}
