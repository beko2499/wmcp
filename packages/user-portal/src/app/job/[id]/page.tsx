"use client";
import { useEffect, useState } from "react";
import { ShaderVariant } from "@/components/ui/shader-context";
import Logo from "@/components/Logo";

type Job = {
  total: number;
  sent: number;
  failed: number;
  skipped?: number;
  status: "running" | "done" | "failed";
  error?: string;
};

const MCP_BASE = (
  process.env["NEXT_PUBLIC_MCP_URL"] ?? "https://mcp.whats-mcp.xyz/mcp"
).replace(/\/mcp\/?$/, "");

export default function JobPage({ params }: { params: { id: string } }) {
  const { id } = params;
  const [job, setJob] = useState<Job | null>(null);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    let stop = false;
    async function poll() {
      try {
        const res = await fetch(`${MCP_BASE}/job/${id}`, { cache: "no-store" });
        if (res.status === 404) {
          setNotFound(true);
          return;
        }
        const j = (await res.json()) as Job;
        setJob(j);
        if (j.status === "running" && !stop) setTimeout(poll, 1500);
      } catch {
        if (!stop) setTimeout(poll, 2500);
      }
    }
    void poll();
    return () => {
      stop = true;
    };
  }, [id]);

  const pct =
    job && job.total
      ? Math.round(
          ((job.sent + job.failed + (job.skipped ?? 0)) / job.total) * 100
        )
      : 0;

  return (
    <main className="relative min-h-screen text-gray-200 flex items-center justify-center px-4">
      <ShaderVariant value={1} intensity={0.5} />
      <div className="relative z-10 w-full max-w-md">
        <div className="flex justify-center mb-6">
          <Logo size={32} />
        </div>
        <div className="glass rounded-2xl p-7">
          <div className="flex items-center justify-between mb-5">
            <span className="font-semibold text-white">إرسال واتساب الجماعي</span>
            {job && (
              <span dir="ltr" className="font-mono text-sm text-neon-lime">
                {job.sent} / {job.total}
              </span>
            )}
          </div>

          <div className="h-2.5 rounded-full bg-white/5 overflow-hidden">
            <div
              className="h-full rounded-full bg-neon-gradient shadow-neon transition-all duration-500"
              style={{ width: `${pct}%` }}
            />
          </div>

          <div className="mt-5 text-sm">
            {notFound && (
              <p className="text-gray-400">المهمة غير موجودة أو انتهت صلاحيتها.</p>
            )}
            {job?.status === "running" && (
              <p className="text-gray-400 flex items-center gap-2">
                <span className="h-3.5 w-3.5 rounded-full border-2 border-white/20 border-t-neon-cyan animate-spin inline-block" />
                جارٍ الإرسال بوتيرة بشرية آمنة…
              </p>
            )}
            {job?.status === "done" && (
              <p className="text-neon-lime font-medium">
                ✓ اكتمل — أُرسلت {job.sent}
                {job.skipped ? ` · تخطّى ${job.skipped} (أرضي/غير واتساب)` : ""}
                {job.failed ? ` · ${job.failed} فشلت` : ""}
              </p>
            )}
            {job?.status === "failed" && (
              <p className="text-red-400 font-medium">
                ✗ توقّف عند {job.sent} / {job.total} — {job.error ?? "فشل"}. أعد
                ربط واتساب من لوحة التحكم ثم تابع.
              </p>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}
