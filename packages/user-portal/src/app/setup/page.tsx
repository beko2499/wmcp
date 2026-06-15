import Link from "next/link";
import DashboardHeader from "@/components/dashboard/DashboardHeader";
import CopyField from "@/components/dashboard/CopyField";
import { ShaderVariant } from "@/components/ui/shader-context";

const MCP_URL =
  process.env["NEXT_PUBLIC_MCP_URL"] ?? "https://mcp.whats-mcp.xyz/mcp";

export default function SetupPage() {
  return (
    <main className="relative min-h-screen text-gray-200">
      <ShaderVariant value={0} intensity={0.16} />
      <div className="relative z-10">
        <DashboardHeader />
        <div className="mx-auto max-w-3xl px-5 py-10">
          <h1 className="text-2xl font-bold text-white mb-1">
            دليل الربط مع Claude
          </h1>
          <p className="text-sm text-gray-400 mb-8">
            اربط واتساب بـ Claude خلال دقيقتين عبر الموصّل الرسمي (MCP).
          </p>

          <Card>
            <h2 className="font-semibold text-white mb-4">الخطوات</h2>
            <ol className="space-y-5">
              <Step n="1" title="افتح إعدادات الموصّلات في Claude">
                اذهب إلى <span className="text-white">claude.ai</span> ← الإعدادات
                (Settings) ← <span className="text-white">Connectors</span>.
              </Step>
              <Step n="2" title="أضِف موصّلاً مخصّصاً">
                اختر <span className="text-white">«Add custom connector»</span> والصق
                الرابط التالي:
                <div className="mt-3">
                  <CopyField value={MCP_URL} />
                </div>
              </Step>
              <Step n="3" title="سجّل دخولك ووافق">
                ستفتح نافذة تطلب تسجيل الدخول إلى whats-mcp — سجّل دخولك واضغط
                «موافقة وربط». تظهر أدوات واتساب في Claude فوراً.
              </Step>
            </ol>
          </Card>

          <Card className="mt-5">
            <h2 className="font-semibold text-white mb-4">الأدوات المتاحة لـ Claude</h2>
            <ul className="space-y-2.5 text-sm">
              <Tool name="check_whatsapp_status" desc="التحقق من حالة الاتصال" />
              <Tool name="send_whatsapp_message" desc="إرسال رسالة لرقم أو اسم" />
              <Tool name="get_recent_chats" desc="آخر المحادثات وغير المقروء" />
              <Tool name="get_chat_history" desc="قراءة محادثة بالاسم من بدايتها" />
            </ul>
          </Card>

          <div className="mt-5 rounded-xl border border-white/10 bg-white/[0.02] p-5 text-sm text-gray-400">
            تريد الوصول البرمجي (ChatGPT, Gemini, LangGraph)؟ أنشئ مفتاح API من{" "}
            <Link href="/tokens" className="text-neon-cyan hover:underline">
              صفحة المفاتيح
            </Link>
            .
          </div>

          <div className="mt-8 text-center">
            <Link href="/dashboard" className="btn-ghost px-5 py-2.5 text-sm">
              ← العودة للوحة التحكم
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}

function Card({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`rounded-2xl border border-white/10 bg-ink-100/70 backdrop-blur-md p-6 ${className}`}
    >
      {children}
    </div>
  );
}

function Step({
  n,
  title,
  children,
}: {
  n: string;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <li className="flex gap-4">
      <span className="shrink-0 h-7 w-7 rounded-full bg-neon-cyan/10 text-neon-cyan text-sm flex items-center justify-center font-mono">
        {n}
      </span>
      <div>
        <p className="text-white font-medium mb-1">{title}</p>
        <div className="text-sm text-gray-400 leading-relaxed">{children}</div>
      </div>
    </li>
  );
}

function Tool({ name, desc }: { name: string; desc: string }) {
  return (
    <li className="flex items-center gap-3">
      <code className="font-mono text-xs text-neon-cyan bg-neon-cyan/5 border border-neon-cyan/20 rounded px-2 py-1">
        {name}
      </code>
      <span className="text-gray-400">{desc}</span>
    </li>
  );
}
