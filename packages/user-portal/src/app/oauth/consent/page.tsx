import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import Image from "next/image";
import { authOptions } from "@/lib/auth";
import { db, oauthAuthRequests, oauthClients } from "@wmcp/db";
import { eq } from "drizzle-orm";
import ConsentForm from "./ConsentForm";
import { ShaderVariant } from "@/components/ui/shader-context";
import Logo from "@/components/Logo";
import ClaudeIcon from "@/components/ClaudeIcon";

export default async function ConsentPage({
  searchParams,
}: {
  searchParams: { req?: string };
}) {
  const reqId = searchParams.req;
  if (!reqId) {
    return <ErrorBox message="رابط التفويض غير صالح (لا يوجد معرّف طلب)." />;
  }

  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    const callback = `/oauth/consent?req=${encodeURIComponent(reqId)}`;
    redirect(`/login?callbackUrl=${encodeURIComponent(callback)}`);
  }

  const authReq = await db.query.oauthAuthRequests.findFirst({
    where: eq(oauthAuthRequests.id, reqId),
  });
  if (!authReq) {
    return <ErrorBox message="طلب التفويض غير موجود أو انتهت صلاحيته." />;
  }
  if (authReq.expiresAt < new Date()) {
    return <ErrorBox message="انتهت صلاحية طلب التفويض. أعد المحاولة من Claude." />;
  }

  const client = await db.query.oauthClients.findFirst({
    where: eq(oauthClients.clientId, authReq.clientId),
  });
  const clientName = client?.clientName ?? "تطبيق Claude";
  const scopes = authReq.scopes ?? [];

  return (
    <Shell>
      <ShaderVariant value={1} intensity={0.55} />

      {/* connection visual: Claude ↔ whats-mcp */}
      <div className="flex items-center justify-center gap-3 mb-6">
        <div className="h-12 w-12 rounded-xl glass flex items-center justify-center">
          <ClaudeIcon size={28} />
        </div>
        <div className="h-px w-8 bg-gradient-to-r from-neon-cyan/70 to-neon-lime/70 shadow-neon-sm" />
        <div className="relative">
          <div className="absolute inset-0 rounded-xl bg-neon-cyan/20 blur-lg animate-pulse-glow" />
          <div className="relative h-12 w-12 rounded-xl glass flex items-center justify-center">
            <Image src="/logo.png" alt="whats-mcp" width={30} height={30} />
          </div>
        </div>
      </div>

      <h1 className="text-xl font-bold text-white text-center">طلب ربط جديد</h1>
      <p className="mt-2 text-sm text-gray-400 text-center leading-relaxed">
        <span className="text-white font-medium">{clientName}</span> يطلب الوصول
        إلى حساب واتساب المرتبط بـ{" "}
        <span className="text-neon-cyan" dir="ltr">
          {session.user.email}
        </span>
      </p>

      <div className="mt-5 rounded-xl bg-black/30 border border-white/10 p-4">
        <p className="text-xs text-gray-500 mb-2.5">الصلاحيات المطلوبة:</p>
        <ul className="space-y-2 text-sm text-gray-300">
          {scopes.includes("whatsapp:read") && (
            <Perm icon="📖" text="قراءة المحادثات والرسائل" />
          )}
          {scopes.includes("whatsapp:send") && (
            <Perm icon="✉️" text="إرسال رسائل نيابةً عنك" />
          )}
          {scopes.length === 0 && (
            <li className="text-gray-500">الوصول الأساسي لواتساب</li>
          )}
        </ul>
      </div>

      <div className="mt-6">
        <ConsentForm reqId={reqId} />
      </div>

      <p className="mt-4 text-xs text-gray-500 text-center">
        يمكنك إلغاء هذا الوصول لاحقاً من لوحة التحكم.
      </p>
    </Shell>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <main className="relative min-h-screen text-gray-200 flex items-center justify-center px-4 py-12">
      <div className="relative z-10 w-full max-w-md animate-fade-up">
        <div className="flex justify-center mb-6">
          <Logo size={32} />
        </div>
        <div
          className="rounded-2xl p-7 border border-white/10"
          style={{
            background: "rgba(8, 9, 12, 0.72)",
            backdropFilter: "blur(16px)",
            WebkitBackdropFilter: "blur(16px)",
          }}
        >
          {children}
        </div>
      </div>
    </main>
  );
}

function Perm({ icon, text }: { icon: string; text: string }) {
  return (
    <li className="flex items-center gap-2.5">
      <span className="h-6 w-6 rounded-md bg-neon-cyan/10 flex items-center justify-center text-xs">
        {icon}
      </span>
      {text}
    </li>
  );
}

function ErrorBox({ message }: { message: string }) {
  return (
    <Shell>
      <ShaderVariant value={1} intensity={0.4} />
      <div className="text-center py-4">
        <div className="text-4xl mb-3">⚠️</div>
        <p className="text-gray-300">{message}</p>
      </div>
    </Shell>
  );
}
