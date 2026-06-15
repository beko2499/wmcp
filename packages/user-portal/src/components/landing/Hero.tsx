import Link from "next/link";
import Image from "next/image";
import ClaudeIcon from "@/components/ClaudeIcon";

export default function Hero() {
  return (
    <section className="relative">

      <div className="relative mx-auto max-w-6xl px-5 pt-20 pb-24 grid lg:grid-cols-2 gap-14 items-center">
        {/* Copy */}
        <div className="animate-fade-up">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-gray-300">
            <span className="h-1.5 w-1.5 rounded-full bg-neon-cyan animate-pulse-glow" />
            مبني على بروتوكول Anthropic MCP
          </span>

          <h1 className="mt-6 text-4xl sm:text-5xl lg:text-6xl font-bold leading-[1.15] tracking-tight text-white">
            حدّث <span className="text-gradient">Claude</span> برسائلك
            <br className="hidden sm:block" /> على واتساب.
          </h1>

          <p className="mt-6 text-lg text-gray-400 max-w-xl leading-relaxed">
            استخدم بروتوكول MCP لربط ذكائك الاصطناعي ببياناتك الحقيقية. اقرأ،
            لخّص، وأرسل رسائل واتساب مباشرة من Claude. آمن، خاص، فوري.
          </p>

          <div className="mt-9 flex flex-wrap items-center gap-4">
            <Link href="/register" className="btn-neon px-6 py-3 text-base">
              ابدأ الربط الآن — مجاناً
            </Link>
            <Link
              href="/docs"
              className="text-sm text-gray-300 hover:text-white transition-colors underline-offset-4 hover:underline"
            >
              اقرأ التوثيق للمطورين ←
            </Link>
          </div>

          <div className="mt-10 flex items-center gap-6 text-xs text-gray-500">
            <span className="flex items-center gap-2">
              <CheckIcon /> لا بطاقة ائتمان
            </span>
            <span className="flex items-center gap-2">
              <CheckIcon /> إعداد خلال دقيقتين
            </span>
            <span className="flex items-center gap-2">
              <CheckIcon /> مفتوح المعايير
            </span>
          </div>
        </div>

        {/* Product mockup */}
        <div className="relative animate-fade-up [animation-delay:120ms]">
          <ConnectionMockup />
        </div>
      </div>
    </section>
  );
}

function ConnectionMockup() {
  return (
    <div className="relative glass rounded-2xl p-5 shadow-neon-lg">
      {/* Claude chat window */}
      <div className="rounded-xl bg-ink-100 border border-white/10 overflow-hidden">
        <div className="flex items-center gap-2 px-4 py-2.5 border-b border-white/5 bg-ink-200">
          <span className="h-2.5 w-2.5 rounded-full bg-red-400/70" />
          <span className="h-2.5 w-2.5 rounded-full bg-yellow-400/70" />
          <span className="h-2.5 w-2.5 rounded-full bg-green-400/70" />
          <span className="ms-2 text-xs text-gray-500">Claude</span>
        </div>
        <div className="p-4 space-y-3 text-sm" dir="rtl">
          <div className="flex justify-start">
            <div className="rounded-2xl rounded-tr-sm bg-white/5 px-3.5 py-2 text-gray-200 max-w-[80%]">
              لخّص لي آخر 5 رسائل من واتساب
            </div>
          </div>
          <div className="flex justify-end">
            <div className="rounded-2xl rounded-tl-sm border border-neon-cyan/30 bg-neon-cyan/5 px-3.5 py-2 text-gray-200 max-w-[85%]">
              <span className="inline-flex items-center gap-1.5 text-xs text-neon-cyan mb-1">
                <BoltIcon /> whats-mcp · get_recent_chats
              </span>
              <p>وصلتك 5 رسائل: 3 من أحمد بخصوص الاجتماع، ورسالتان من ROZ…</p>
            </div>
          </div>
        </div>
      </div>

      {/* connection row */}
      <div className="mt-5 flex items-center justify-center gap-4">
        <Node label="Claude">
          <ClaudeIcon size={28} />
        </Node>
        <Wire />
        <div className="relative">
          <div className="absolute inset-0 rounded-full bg-neon-cyan/20 blur-xl animate-pulse-glow" />
          <Image
            src="/logo.png"
            alt="whats-mcp"
            width={52}
            height={52}
            className="relative drop-shadow-[0_0_14px_rgba(34,227,211,0.6)]"
          />
        </div>
        <Wire />
        <Node label="WhatsApp">
          <svg viewBox="0 0 24 24" className="h-5 w-5 fill-[#25D366]">
            <path d="M.057 24l1.687-6.163a11.867 11.867 0 01-1.587-5.946C.16 5.335 5.495 0 12.05 0a11.817 11.817 0 018.413 3.488 11.824 11.824 0 013.48 8.414c-.003 6.557-5.338 11.892-11.893 11.892a11.9 11.9 0 01-5.688-1.448L.057 24zm6.597-3.807c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.434 9.889-9.885.002-5.462-4.415-9.89-9.881-9.892-5.452 0-9.887 4.434-9.889 9.884a9.86 9.86 0 001.529 5.252l-.999 3.648 3.469-.91z" />
          </svg>
        </Node>
      </div>
      <p className="mt-3 text-center text-xs text-gray-500">
        جسر آمن في الوقت الحقيقي
      </p>
    </div>
  );
}

function Node({ children, label }: { children: React.ReactNode; label: string }) {
  return (
    <div className="flex flex-col items-center gap-1.5">
      <div className="h-12 w-12 rounded-xl glass flex items-center justify-center">
        {children}
      </div>
      <span className="text-[10px] text-gray-500">{label}</span>
    </div>
  );
}

function Wire() {
  return (
    <div className="h-px w-10 sm:w-14 bg-gradient-to-r from-neon-cyan/60 to-neon-lime/60 shadow-neon-sm" />
  );
}

function CheckIcon() {
  return (
    <svg viewBox="0 0 20 20" className="h-3.5 w-3.5 text-neon-lime">
      <path
        fill="currentColor"
        d="M16.7 5.3a1 1 0 010 1.4l-7 7a1 1 0 01-1.4 0l-3-3a1 1 0 111.4-1.4l2.3 2.29 6.3-6.3a1 1 0 011.4 0z"
      />
    </svg>
  );
}

function BoltIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 fill-current">
      <path d="M13 2L3 14h7l-1 8 10-12h-7l1-8z" />
    </svg>
  );
}
