"use client";
import Link from "next/link";
import { signOut } from "next-auth/react";
import Logo from "@/components/Logo";

export default function DashboardHeader({ email }: { email?: string | null }) {
  return (
    <header className="border-b border-white/5 bg-ink/60 backdrop-blur-md sticky top-0 z-20">
      <div className="mx-auto max-w-5xl px-5 h-16 flex items-center justify-between">
        <Link href="/" aria-label="whats-mcp">
          <Logo />
        </Link>
        <div className="flex items-center gap-5 text-sm text-gray-400">
          <Link href="/tokens" className="hover:text-white transition-colors">
            مفاتيح API
          </Link>
          <Link href="/docs" className="hover:text-white transition-colors hidden sm:block">
            التوثيق
          </Link>
          {email && (
            <span className="hidden md:inline text-gray-500 text-xs">{email}</span>
          )}
          <button
            onClick={() => void signOut({ callbackUrl: "/login" })}
            className="text-gray-400 hover:text-red-400 transition-colors"
          >
            خروج
          </button>
        </div>
      </div>
    </header>
  );
}
