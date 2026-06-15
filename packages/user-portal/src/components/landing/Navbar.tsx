import Link from "next/link";
import Logo from "@/components/Logo";

const links = [
  { label: "المزايا", href: "#features" },
  { label: "كيف يعمل", href: "#how" },
  { label: "التوثيق", href: "/docs" },
  { label: "الحالة", href: "#status" },
];

export default function Navbar() {
  return (
    <header className="sticky top-0 z-50">
      <div className="glass border-x-0 border-t-0 border-b border-white/5">
        <nav className="mx-auto max-w-6xl px-5 h-16 flex items-center justify-between">
          <Link href="/" aria-label="whats-mcp">
            <Logo />
          </Link>

          <div className="hidden md:flex items-center gap-8 text-sm text-gray-400">
            {links.map((l) => (
              <a
                key={l.href}
                href={l.href}
                className="hover:text-white transition-colors"
              >
                {l.label}
              </a>
            ))}
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/login"
              className="text-sm text-gray-300 hover:text-white transition-colors hidden sm:block"
            >
              تسجيل الدخول
            </Link>
            <Link href="/register" className="btn-neon text-sm px-4 py-2">
              ابدأ الربط
            </Link>
          </div>
        </nav>
      </div>
    </header>
  );
}
