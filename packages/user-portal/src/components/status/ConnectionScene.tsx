import Link from "next/link";
import Image from "next/image";
import ClaudeIcon from "@/components/ClaudeIcon";
import RedirectCountdown from "./RedirectCountdown";

type State = "success" | "error";

export default function ConnectionScene({
  state,
  next,
}: {
  state: State;
  next?: string;
}) {
  const ok = state === "success";
  return (
    <main className="relative min-h-screen flex flex-col items-center justify-center px-5 text-center overflow-hidden bg-ink">
      {/* ambient radial */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background: ok
            ? "radial-gradient(50% 40% at 50% 45%, rgba(34,227,211,0.16), transparent 70%)"
            : "radial-gradient(50% 40% at 50% 45%, rgba(248,113,113,0.14), transparent 70%)",
        }}
      />

      <div className="relative z-10 flex flex-col items-center">
        {/* the connection diagram */}
        <div className="flex items-center justify-center gap-5 sm:gap-8 mb-12">
          {/* Claude node */}
          <SideNode
            label="Claude"
            delay="0.1s"
            ok={ok}
            glyph={<ClaudeIcon size={34} className={ok ? "" : "grayscale opacity-70"} />}
          />

          {/* left wire */}
          <Wire ok={ok} delay="0.45s" />

          {/* center: whats-mcp */}
          <div className="relative animate-pop [animation-delay:0.25s]">
            <div
              className="absolute inset-0 rounded-full blur-2xl animate-pulse-glow"
              style={{
                background: ok
                  ? "rgba(34,227,211,0.55)"
                  : "rgba(248,113,113,0.4)",
              }}
            />
            <div className="relative h-20 w-20 sm:h-24 sm:w-24 rounded-2xl glass flex items-center justify-center">
              <Image
                src="/logo.png"
                alt="whats-mcp"
                width={64}
                height={64}
                className={`${ok ? "" : "grayscale opacity-60"} drop-shadow-[0_0_16px_rgba(34,227,211,0.6)]`}
              />
              {!ok && (
                <span className="absolute -top-2 -right-2 h-7 w-7 rounded-full bg-red-500 flex items-center justify-center text-white text-sm font-bold shadow-lg">
                  !
                </span>
              )}
            </div>
          </div>

          {/* right wire */}
          <Wire ok={ok} delay="0.6s" />

          {/* WhatsApp node */}
          <SideNode
            label="WhatsApp"
            delay="0.15s"
            ok={ok}
            glyph={
              <svg viewBox="0 0 24 24" className="h-6 w-6 fill-[#25D366]">
                <path d="M.057 24l1.687-6.163a11.867 11.867 0 01-1.587-5.946C.16 5.335 5.495 0 12.05 0a11.817 11.817 0 018.413 3.488 11.824 11.824 0 013.48 8.414c-.003 6.557-5.338 11.892-11.893 11.892a11.9 11.9 0 01-5.688-1.448L.057 24z" />
              </svg>
            }
          />
        </div>

        {/* headline */}
        <h1 className="text-3xl sm:text-4xl font-bold text-white animate-fade-up [animation-delay:0.8s]">
          {ok ? (
            <>
              تم الربط <span className="text-gradient">بنجاح!</span>
            </>
          ) : (
            <span className="text-red-400">تعذّر تأسيس الاتصال</span>
          )}
        </h1>

        <p className="mt-4 max-w-md text-gray-400 leading-relaxed animate-fade-up [animation-delay:0.95s]">
          {ok
            ? "whats-mcp الآن نشط وجاهز لخدمتك. جرّب أن تسأل Claude عن رسائلك على واتساب!"
            : "تأكّد من نسخ الرابط الصحيح ومن إعادة تشغيل التطبيق، أو تحقّق من حالة واتساب في لوحة التحكم."}
        </p>

        <div className="mt-9 animate-fade-up [animation-delay:1.1s]">
          {ok ? (
            next ? (
              <RedirectCountdown next={next} seconds={5} />
            ) : (
              <Link href="/dashboard" className="btn-neon px-6 py-3 text-base">
                العودة للوحة التحكم
              </Link>
            )
          ) : (
            <Link href="/dashboard" className="btn-ghost px-6 py-3 text-base">
              تحقّق من الإعدادات
            </Link>
          )}
        </div>
      </div>
    </main>
  );
}

function SideNode({
  label,
  glyph,
  ok,
  delay,
}: {
  label: string;
  glyph: React.ReactNode;
  ok: boolean;
  delay: string;
}) {
  return (
    <div
      className="flex flex-col items-center gap-2 animate-pop"
      style={{ animationDelay: delay }}
    >
      <div
        className={`h-14 w-14 sm:h-16 sm:w-16 rounded-2xl glass flex items-center justify-center ${
          ok ? "" : "opacity-70"
        }`}
      >
        {glyph}
      </div>
      <span className="text-xs text-gray-500">{label}</span>
    </div>
  );
}

function Wire({ ok, delay }: { ok: boolean; delay: string }) {
  return (
    <div
      className="h-px w-10 sm:w-16 origin-right animate-draw-x"
      style={{
        animationDelay: delay,
        background: ok
          ? "linear-gradient(90deg, rgba(34,227,211,0.9), rgba(138,245,106,0.9))"
          : "repeating-linear-gradient(90deg, rgba(248,113,113,0.7) 0 6px, transparent 6px 12px)",
        boxShadow: ok ? "0 0 10px rgba(34,227,211,0.5)" : "none",
      }}
    />
  );
}
