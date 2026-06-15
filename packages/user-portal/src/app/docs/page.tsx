import Navbar from "@/components/landing/Navbar";
import Footer from "@/components/landing/Footer";
import CopyField from "@/components/dashboard/CopyField";
import { ShaderVariant } from "@/components/ui/shader-context";

const MCP_URL =
  process.env["NEXT_PUBLIC_MCP_URL"] ?? "https://mcp.whats-mcp.xyz/mcp";

const sections = [
  { id: "intro", label: "مقدمة" },
  { id: "how", label: "كيف يعمل MCP" },
  { id: "connect", label: "الربط مع Claude" },
  { id: "tools", label: "مرجع الأدوات" },
  { id: "api", label: "الوصول البرمجي" },
  { id: "security", label: "الأمان والخصوصية" },
  { id: "faq", label: "الأسئلة الشائعة" },
];

export default function DocsPage() {
  return (
    <main className="relative min-h-screen text-gray-200">
      <ShaderVariant value={0} intensity={0.12} />
      <div className="relative z-10">
        <Navbar />

        <div className="mx-auto max-w-6xl px-5 py-12 grid lg:grid-cols-[220px_1fr] gap-10">
          {/* sidebar */}
          <aside className="hidden lg:block">
            <nav className="sticky top-24 space-y-1">
              <p className="text-xs uppercase tracking-widest text-gray-600 mb-3">
                التوثيق
              </p>
              {sections.map((s) => (
                <a
                  key={s.id}
                  href={`#${s.id}`}
                  className="block rounded-lg px-3 py-2 text-sm text-gray-400 hover:text-white hover:bg-white/5 transition"
                >
                  {s.label}
                </a>
              ))}
            </nav>
          </aside>

          {/* content */}
          <article className="space-y-14 max-w-2xl">
            <Section id="intro" title="ما هو whats-mcp؟">
              <p>
                <strong className="text-white">whats-mcp</strong> جسر آمن يربط
                حساب واتساب الخاص بك بنماذج الذكاء الاصطناعي عبر بروتوكول{" "}
                <strong className="text-white">MCP</strong> (Model Context
                Protocol). يتيح لـ Claude (وأي وكيل يدعم MCP) قراءة محادثاتك،
                تلخيصها، والرد عليها — بأمان ومن مكان واحد.
              </p>
            </Section>

            <Section id="how" title="كيف يعمل MCP">
              <p>
                MCP معيار مفتوح من Anthropic يسمح للنماذج باستدعاء «أدوات» خارجية.
                يعمل whats-mcp كخادم MCP بعيد (Remote) يتحدّث مع تطبيقك عبر{" "}
                <Code>Streamable HTTP</Code>، ويُصادق عبر{" "}
                <Code>OAuth 2.1</Code> — فلا تشارك أي كلمات مرور.
              </p>
              <Diagram />
            </Section>

            <Section id="connect" title="الربط مع Claude">
              <p>أضِف الرابط التالي كموصّل مخصّص في claude.ai:</p>
              <div className="my-4">
                <CopyField value={MCP_URL} />
              </div>
              <ol className="list-decimal list-inside space-y-2 text-gray-400">
                <li>claude.ai ← الإعدادات ← Connectors</li>
                <li>Add custom connector ← الصق الرابط</li>
                <li>سجّل دخولك ووافق — تظهر الأدوات فوراً</li>
              </ol>
            </Section>

            <Section id="tools" title="مرجع الأدوات">
              <ToolDoc
                name="check_whatsapp_status"
                desc="التحقق من حالة اتصال واتساب."
                params="—"
              />
              <ToolDoc
                name="send_whatsapp_message"
                desc="إرسال رسالة نصية."
                params="to_number (رقم), message (نص)"
              />
              <ToolDoc
                name="get_recent_chats"
                desc="آخر المحادثات مع الأسماء وعدد غير المقروء."
                params="limit (عدد), only_unread (منطقي)"
              />
              <ToolDoc
                name="get_chat_history"
                desc="قراءة رسائل محادثة بالاسم أو الرقم أو المعرّف."
                params="chat (اسم/رقم/JID), count (عدد)"
              />
            </Section>

            <Section id="api" title="الوصول البرمجي (API / SDK)">
              <p>
                للاستخدام خارج Claude (ChatGPT, Gemini, LangGraph, n8n…) أنشئ مفتاح
                API من لوحة التحكم، ثم مرّره في الترويسة:
              </p>
              <pre
                dir="ltr"
                className="mt-3 rounded-xl bg-black/60 border border-white/10 p-4 text-xs text-gray-300 overflow-x-auto font-mono"
              >{`POST ${MCP_URL}
Authorization: Bearer <YOUR_API_KEY>
Content-Type: application/json`}</pre>
            </Section>

            <Section id="security" title="الأمان والخصوصية">
              <ul className="space-y-2 list-disc list-inside text-gray-400">
                <li>المصادقة عبر OAuth 2.1 مع PKCE — بلا مشاركة كلمات مرور.</li>
                <li>جلسات واتساب مشفّرة على الخادم (AES-256).</li>
                <li>يمكنك إلغاء أي ربط أو مفتاح في أي وقت من لوحة التحكم.</li>
                <li>
                  تنبيه: استخدام واجهات واتساب غير الرسمية قد يخالف شروطها — استخدم
                  رقماً ثانوياً.
                </li>
              </ul>
            </Section>

            <Section id="faq" title="الأسئلة الشائعة">
              <Faq q="هل يعمل مع ChatGPT و Gemini؟">
                Claude و ChatGPT مدعومان ومُختبَران (عبر الموصّلات أو مفاتيح API).
                دعم Gemini قيد الاختبار وسيتوفّر قريباً — الخادم متوافق مع معيار
                MCP القياسي (Streamable HTTP).
              </Faq>
              <Faq q="هل تُقرأ رسائلي من قبلكم؟">
                لا. نحن جسر تقني فقط؛ تمرّ الطلبات بين تطبيقك وواتساب مباشرة.
              </Faq>
              <Faq q="ماذا لو انقطع واتساب؟">
                أعد المسح من لوحة التحكم — يحاول النظام إعادة الاتصال تلقائياً حتى
                5 مرات.
              </Faq>
            </Section>
          </article>
        </div>

        <Footer />
      </div>
    </main>
  );
}

function Section({
  id,
  title,
  children,
}: {
  id: string;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section id={id} className="scroll-mt-24">
      <h2 className="text-2xl font-bold text-white mb-4">{title}</h2>
      <div className="space-y-3 text-gray-300 leading-relaxed">{children}</div>
    </section>
  );
}

function Code({ children }: { children: React.ReactNode }) {
  return (
    <code className="font-mono text-xs text-neon-cyan bg-neon-cyan/5 border border-neon-cyan/20 rounded px-1.5 py-0.5">
      {children}
    </code>
  );
}

function ToolDoc({
  name,
  desc,
  params,
}: {
  name: string;
  desc: string;
  params: string;
}) {
  return (
    <div className="rounded-xl border border-white/10 bg-white/[0.02] p-4 mb-3">
      <code className="font-mono text-sm text-neon-cyan">{name}</code>
      <p className="text-sm text-gray-400 mt-1.5">{desc}</p>
      <p className="text-xs text-gray-500 mt-1" dir="ltr">
        params: {params}
      </p>
    </div>
  );
}

function Faq({ q, children }: { q: string; children: React.ReactNode }) {
  return (
    <div className="border-b border-white/5 py-3">
      <p className="text-white font-medium">{q}</p>
      <p className="text-sm text-gray-400 mt-1">{children}</p>
    </div>
  );
}

function Diagram() {
  return (
    <div className="my-5 flex items-center justify-center gap-3 text-xs text-gray-500">
      <Box>Claude</Box>
      <span className="text-neon-cyan">↔</span>
      <Box highlight>whats-mcp</Box>
      <span className="text-neon-lime">↔</span>
      <Box>WhatsApp</Box>
    </div>
  );
}
function Box({
  children,
  highlight,
}: {
  children: React.ReactNode;
  highlight?: boolean;
}) {
  return (
    <span
      className={`rounded-lg px-3 py-2 border ${
        highlight
          ? "border-neon-cyan/40 text-neon-cyan bg-neon-cyan/5"
          : "border-white/10 bg-white/[0.02]"
      }`}
    >
      {children}
    </span>
  );
}
