import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { db, oauthAuthRequests } from "@wmcp/db";
import { eq } from "drizzle-orm";

const MCP_PUBLIC_URL = process.env["MCP_PUBLIC_URL"] ?? "http://localhost:3002";

// يعالج موافقة/رفض المستخدم على طلب تفويض OAuth قادم من claude.ai
export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { req: reqId, action } = (await req.json()) as {
    req: string;
    action: "approve" | "deny";
  };

  const authReq = await db.query.oauthAuthRequests.findFirst({
    where: eq(oauthAuthRequests.id, reqId),
  });
  if (!authReq) {
    return NextResponse.json({ error: "Request not found" }, { status: 404 });
  }
  if (authReq.expiresAt < new Date()) {
    return NextResponse.json({ error: "Request expired" }, { status: 410 });
  }

  if (action === "deny") {
    // إعادة توجيه للعميل مع خطأ access_denied
    const redirect = new URL(authReq.redirectUri);
    redirect.searchParams.set("error", "access_denied");
    if (authReq.state) redirect.searchParams.set("state", authReq.state);
    await db
      .delete(oauthAuthRequests)
      .where(eq(oauthAuthRequests.id, reqId));
    return NextResponse.json({ redirectTo: redirect.href });
  }

  // موافقة: نربط الطلب بالمستخدم الحالي ونعلّمه approved
  await db
    .update(oauthAuthRequests)
    .set({ userId: session.user.id, approved: true })
    .where(eq(oauthAuthRequests.id, reqId));

  // المتصفح يُوجَّه لخادم MCP لإصدار الكود وإكمال التدفق
  const completeUrl = new URL("/oauth/complete", MCP_PUBLIC_URL);
  completeUrl.searchParams.set("req", reqId);
  return NextResponse.json({ redirectTo: completeUrl.href });
}
