import Link from "next/link";
import Logo from "@/components/Logo";

export default function Footer() {
  return (
    <footer id="status" className="border-t border-white/5">
      <div className="mx-auto max-w-6xl px-5 py-12">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div>
            <Logo />
            <p className="mt-3 text-sm text-gray-500 max-w-xs">
              الجسر الآمن بين واتساب وذكائك الاصطناعي عبر بروتوكول MCP.
            </p>
          </div>

          <div className="flex flex-wrap gap-x-10 gap-y-3 text-sm text-gray-400">
            <Link href="/docs" className="hover:text-white transition-colors">
              التوثيق
            </Link>
            <Link href="/login" className="hover:text-white transition-colors">
              تسجيل الدخول
            </Link>
            <a href="#features" className="hover:text-white transition-colors">
              المزايا
            </a>
            <a
              href="mailto:support@whats-mcp.xyz"
              className="hover:text-white transition-colors"
            >
              الدعم الفني
            </a>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-white/5 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-xs text-gray-600">
            © {new Date().getFullYear()} whats-mcp · جميع الحقوق محفوظة
          </p>
          <span className="inline-flex items-center gap-2 text-xs text-gray-400">
            <span className="h-2 w-2 rounded-full bg-neon-lime animate-pulse-glow shadow-[0_0_8px_rgba(138,245,106,0.7)]" />
            جميع الأنظمة تعمل
          </span>
        </div>
      </div>
    </footer>
  );
}
