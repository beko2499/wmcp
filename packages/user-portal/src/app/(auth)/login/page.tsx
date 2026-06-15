"use client";
import { useState, Suspense } from "react";
import { signIn } from "next-auth/react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import AuthShell, { SocialButtons, Divider } from "@/components/auth/AuthShell";

export default function LoginPage() {
  return (
    <Suspense fallback={null}>
      <LoginInner />
    </Suspense>
  );
}

function LoginInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const callbackUrl = searchParams.get("callbackUrl") ?? "/dashboard";
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    const res = await signIn("credentials", {
      email,
      password,
      redirect: false,
    });
    setLoading(false);
    if (res?.error) {
      setError("البريد الإلكتروني أو كلمة المرور غير صحيحة");
    } else {
      router.push(callbackUrl);
    }
  }

  return (
    <AuthShell
      title="مرحباً بعودتك"
      subtitle="سجّل دخولك لإدارة جسر واتساب الخاص بك"
      footer={
        <>
          ليس لديك حساب؟{" "}
          <Link href="/register" className="text-neon-cyan hover:underline">
            إنشاء حساب
          </Link>
        </>
      }
    >
      <SocialButtons />
      <Divider />

      <form onSubmit={handleSubmit} className="space-y-3">
        <Field
          type="email"
          placeholder="البريد الإلكتروني"
          value={email}
          onChange={setEmail}
        />
        <Field
          type="password"
          placeholder="كلمة المرور"
          value={password}
          onChange={setPassword}
        />
        {error && <p className="text-red-400 text-sm">{error}</p>}
        <button
          type="submit"
          disabled={loading}
          className="btn-neon w-full py-2.5 text-sm disabled:opacity-50"
        >
          {loading ? "جاري الدخول..." : "تسجيل الدخول"}
        </button>
      </form>
    </AuthShell>
  );
}

function Field({
  type,
  placeholder,
  value,
  onChange,
}: {
  type: string;
  placeholder: string;
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <input
      type={type}
      placeholder={placeholder}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      required
      className="w-full rounded-lg bg-white/5 border border-white/10 px-4 py-2.5 text-sm text-white placeholder:text-gray-500 focus:outline-none focus:border-neon-cyan/50 focus:ring-1 focus:ring-neon-cyan/30 transition"
    />
  );
}
