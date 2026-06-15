"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { signIn } from "next-auth/react";
import AuthShell, { SocialButtons, Divider } from "@/components/auth/AuthShell";

export default function RegisterPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    const res = await fetch("/api/auth/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    if (res.ok) {
      // دخول تلقائي بعد التسجيل
      await signIn("credentials", { email, password, redirect: false });
      router.push("/dashboard");
    } else {
      const data = (await res.json()) as { error: string };
      setError(data.error ?? "حدث خطأ ما");
      setLoading(false);
    }
  }

  return (
    <AuthShell
      title="أنشئ حسابك"
      subtitle="ابدأ بربط واتساب بذكائك الاصطناعي خلال دقيقتين"
      footer={
        <>
          لديك حساب بالفعل؟{" "}
          <Link href="/login" className="text-neon-cyan hover:underline">
            تسجيل الدخول
          </Link>
        </>
      }
    >
      <SocialButtons />
      <Divider />

      <form onSubmit={handleSubmit} className="space-y-3">
        <input
          type="email"
          placeholder="البريد الإلكتروني"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
          className="w-full rounded-lg bg-white/5 border border-white/10 px-4 py-2.5 text-sm text-white placeholder:text-gray-500 focus:outline-none focus:border-neon-cyan/50 focus:ring-1 focus:ring-neon-cyan/30 transition"
        />
        <input
          type="password"
          placeholder="كلمة المرور (8 أحرف على الأقل)"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          minLength={8}
          required
          className="w-full rounded-lg bg-white/5 border border-white/10 px-4 py-2.5 text-sm text-white placeholder:text-gray-500 focus:outline-none focus:border-neon-cyan/50 focus:ring-1 focus:ring-neon-cyan/30 transition"
        />
        {error && <p className="text-red-400 text-sm">{error}</p>}
        <button
          type="submit"
          disabled={loading}
          className="btn-neon w-full py-2.5 text-sm disabled:opacity-50"
        >
          {loading ? "جاري الإنشاء..." : "إنشاء الحساب"}
        </button>
      </form>

      <p className="mt-4 text-[11px] text-gray-500 text-center leading-relaxed">
        بإنشائك حساباً فإنك توافق على شروط الخدمة وسياسة الخصوصية.
      </p>
    </AuthShell>
  );
}
