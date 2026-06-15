"use client";
import { useState, useEffect } from "react";
import DashboardHeader from "@/components/dashboard/DashboardHeader";
import { ShaderVariant } from "@/components/ui/shader-context";

type Token = {
  id: string;
  name: string;
  createdAt: string;
  lastUsedAt: string | null;
};

const MCP_URL =
  process.env["NEXT_PUBLIC_MCP_URL"] ?? "https://mcp.whats-mcp.xyz/mcp";

export default function TokensPage() {
  const [tokens, setTokens] = useState<Token[]>([]);
  const [newName, setNewName] = useState("");
  const [newToken, setNewToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  async function fetchTokens() {
    const res = await fetch("/api/tokens");
    if (res.ok) setTokens(((await res.json()) as { tokens: Token[] }).tokens);
  }

  useEffect(() => {
    void fetchTokens();
  }, []);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setNewToken(null);
    const res = await fetch("/api/tokens", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: newName }),
    });
    if (res.ok) {
      setNewToken(((await res.json()) as { token: string }).token);
      setNewName("");
      await fetchTokens();
    }
    setLoading(false);
  }

  async function handleRevoke(id: string) {
    await fetch(`/api/tokens/${id}`, { method: "DELETE" });
    await fetchTokens();
  }

  return (
    <main className="relative min-h-screen text-gray-200">
      <ShaderVariant value={0} intensity={0.16} />
      <div className="relative z-10">
        <DashboardHeader />
        <div className="mx-auto max-w-3xl px-5 py-10">
          <h1 className="text-2xl font-bold text-white mb-1">مفاتيح API</h1>
          <p className="text-sm text-gray-400 mb-8">
            للوصول البرمجي عبر API/SDK (مثل ChatGPT, Gemini, LangGraph). للربط مع
            Claude استخدم الموصّل من لوحة التحكم.
          </p>

          {/* Create */}
          <Card>
            <h2 className="font-semibold text-white mb-4">إنشاء مفتاح جديد</h2>
            <form onSubmit={(e) => void handleCreate(e)} className="flex gap-3">
              <input
                type="text"
                placeholder="اسم المفتاح (مثال: My Agent)"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                required
                className="flex-1 rounded-lg bg-white/5 border border-white/10 px-3.5 py-2.5 text-sm text-white placeholder:text-gray-500 focus:outline-none focus:border-neon-cyan/50 focus:ring-1 focus:ring-neon-cyan/30 transition"
              />
              <button
                type="submit"
                disabled={loading}
                className="btn-neon px-5 text-sm disabled:opacity-50"
              >
                {loading ? "..." : "إنشاء"}
              </button>
            </form>

            {newToken && (
              <div className="mt-4 rounded-xl border border-neon-lime/30 bg-neon-lime/5 p-4">
                <p className="text-sm text-neon-lime font-medium mb-2">
                  ✓ احفظ المفتاح الآن — لن يُعرض مجدداً
                </p>
                <div className="flex items-stretch gap-2">
                  <code
                    dir="ltr"
                    className="flex-1 truncate rounded-lg bg-black/50 border border-white/10 px-3 py-2.5 font-mono text-xs text-neon-cyan"
                  >
                    {newToken}
                  </code>
                  <button
                    onClick={() => {
                      void navigator.clipboard.writeText(newToken);
                      setCopied(true);
                      setTimeout(() => setCopied(false), 1500);
                    }}
                    className="btn-ghost px-4 text-sm shrink-0"
                  >
                    {copied ? "✓" : "نسخ"}
                  </button>
                </div>
                <pre
                  dir="ltr"
                  className="mt-3 rounded-lg bg-black/60 border border-white/10 p-3 text-[11px] text-gray-300 overflow-x-auto"
                >{`Authorization: Bearer ${newToken}
MCP endpoint: ${MCP_URL}`}</pre>
              </div>
            )}
          </Card>

          {/* List */}
          <Card className="mt-5">
            <h2 className="font-semibold text-white mb-4">المفاتيح الحالية</h2>
            {tokens.length === 0 ? (
              <p className="text-sm text-gray-500">لا توجد مفاتيح بعد.</p>
            ) : (
              <ul className="space-y-2">
                {tokens.map((t) => (
                  <li
                    key={t.id}
                    className="flex justify-between items-center rounded-lg border border-white/10 bg-white/[0.02] px-4 py-3"
                  >
                    <div>
                      <p className="text-sm font-medium text-white">{t.name}</p>
                      <p className="text-xs text-gray-500">
                        أُنشئ {new Date(t.createdAt).toLocaleDateString("ar")}
                        {t.lastUsedAt &&
                          ` · آخر استخدام ${new Date(t.lastUsedAt).toLocaleDateString("ar")}`}
                      </p>
                    </div>
                    <button
                      onClick={() => void handleRevoke(t.id)}
                      className="text-xs text-red-400 hover:text-red-300 transition-colors"
                    >
                      إلغاء
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </Card>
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
