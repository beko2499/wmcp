"use client";
import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import DashboardHeader from "@/components/dashboard/DashboardHeader";
import CopyField from "@/components/dashboard/CopyField";
import { ShaderVariant } from "@/components/ui/shader-context";

type Status = "connected" | "disconnected" | "pending_qr" | "loading";
type LogEntry = { toolName: string; success: boolean; calledAt: string };

const MCP_URL =
  process.env["NEXT_PUBLIC_MCP_URL"] ?? "https://mcp.whats-mcp.xyz/mcp";

export default function DashboardPage() {
  const [email, setEmail] = useState<string | null>(null);
  const [status, setStatus] = useState<Status>("loading");
  const [qrImage, setQrImage] = useState<string | null>(null);
  const [connecting, setConnecting] = useState(false);
  const [logs, setLogs] = useState<LogEntry[]>([]);

  const fetchStatus = useCallback(async () => {
    const res = await fetch("/api/whatsapp/status");
    if (res.ok) setStatus(((await res.json()) as { status: Status }).status);
  }, []);

  const fetchLogs = useCallback(async () => {
    const res = await fetch("/api/logs");
    if (res.ok) setLogs(((await res.json()) as { logs: LogEntry[] }).logs);
  }, []);

  useEffect(() => {
    void fetchStatus();
    void fetchLogs();
    void fetch("/api/auth/session")
      .then((r) => r.json())
      .then((d: { user?: { email?: string } }) =>
        setEmail(d.user?.email ?? null)
      )
      .catch(() => {});
    const t = setInterval(fetchStatus, 15000);
    return () => clearInterval(t);
  }, [fetchStatus, fetchLogs]);

  async function handleConnect(force = false) {
    setConnecting(true);
    setQrImage(null);
    const res = await fetch(`/api/whatsapp/connect${force ? "?force=1" : ""}`, {
      method: "POST",
    });
    if (res.ok) {
      const data = (await res.json()) as { qr?: string };
      if (data.qr) {
        setQrImage(data.qr);
        setStatus("pending_qr");
      }
    }
    setConnecting(false);
  }

  return (
    <main className="relative min-h-screen text-gray-200">
      <ShaderVariant value={0} intensity={0.16} />
      <div className="relative z-10">
        <DashboardHeader email={email} />

        <div className="mx-auto max-w-5xl px-5 py-10">
          <h1 className="text-2xl font-bold text-white mb-1">لوحة التحكم</h1>
          <p className="text-sm text-gray-400 mb-8">
            أدِر جسر واتساب وربط ذكائك الاصطناعي من مكان واحد.
          </p>

          <div className="grid lg:grid-cols-2 gap-5">
            {/* WhatsApp status */}
            <Card className="lg:col-span-2">
              <CardTitle
                icon={<WhatsAppIcon />}
                title="حالة واتساب"
                badge={<StatusBadge status={status} />}
              />
              {status !== "connected" && !qrImage && (
                <div className="mt-4">
                  <p className="text-sm text-gray-400 mb-3">
                    اربط حسابك على واتساب لتمكين Claude من قراءة وإرسال الرسائل.
                  </p>
                  <button
                    onClick={() => void handleConnect(true)}
                    disabled={connecting}
                    className="btn-neon px-5 py-2.5 text-sm disabled:opacity-50"
                  >
                    {connecting ? "جاري الاتصال..." : "ربط واتساب"}
                  </button>
                </div>
              )}

              {qrImage && (
                <div className="mt-5 flex flex-col sm:flex-row items-start gap-5">
                  <div className="rounded-xl bg-white p-2 shadow-neon">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={qrImage} alt="QR" className="w-44 h-44" />
                  </div>
                  <div className="text-sm text-gray-400 space-y-2">
                    <p className="text-white font-medium">امسح الرمز من هاتفك:</p>
                    <ol className="space-y-1 list-decimal list-inside">
                      <li>واتساب ← الإعدادات</li>
                      <li>الأجهزة المرتبطة ← ربط جهاز</li>
                      <li>وجّه الكاميرا نحو الرمز</li>
                    </ol>
                    <p className="text-xs text-gray-500">يتجدّد الرمز تلقائياً.</p>
                  </div>
                </div>
              )}

              {status === "connected" && (
                <div className="mt-4 flex flex-wrap items-center gap-3">
                  <p className="text-sm text-gray-400">
                    واتساب متصل — Claude يمكنه استخدامه الآن.
                  </p>
                  <button
                    onClick={() => void handleConnect(true)}
                    disabled={connecting}
                    className="btn-ghost px-4 py-2 text-xs disabled:opacity-50"
                  >
                    {connecting ? "جاري..." : "إعادة ربط ومزامنة المحادثات"}
                  </button>
                </div>
              )}
            </Card>

            {/* MCP connector URL */}
            <Card className="lg:col-span-2">
              <CardTitle icon={<LinkIcon />} title="رابط الربط بـ Claude" />
              <p className="text-sm text-gray-400 mt-3 mb-3">
                أضِف هذا الرابط كموصّل مخصّص (Custom Connector) في claude.ai،
                وسجّل دخولك عند الطلب — يظهر واتساب تلقائياً.
              </p>
              <CopyField value={MCP_URL} />
              <p className="mt-3 text-xs text-amber-400/80 flex items-center gap-2">
                <ShieldIcon /> المصادقة تتم عبر حسابك بأمان (OAuth) — لا تشارك بيانات دخولك.
              </p>
            </Card>

            {/* Quick setup */}
            <Card>
              <CardTitle icon={<BoltIcon />} title="إعداد سريع" />
              <ol className="mt-4 space-y-3 text-sm">
                <Step n="1" text="افتح claude.ai ← الإعدادات ← Connectors" />
                <Step n="2" text="اختر «Add custom connector» والصق الرابط أعلاه" />
                <Step n="3" text="سجّل دخولك ووافق — تظهر أدوات واتساب فوراً" />
              </ol>
              <Link
                href="/setup"
                className="inline-block mt-4 text-sm text-neon-cyan hover:underline"
              >
                دليل مفصّل ←
              </Link>
            </Card>

            {/* Activity log */}
            <Card>
              <CardTitle icon={<PulseIcon />} title="آخر النشاط" />
              <div className="mt-4 space-y-2">
                {logs.length === 0 ? (
                  <p className="text-sm text-gray-500">لا يوجد نشاط بعد.</p>
                ) : (
                  logs.map((l, i) => (
                    <div
                      key={i}
                      className="flex items-center justify-between text-sm py-1.5 border-b border-white/5 last:border-0"
                    >
                      <span className="flex items-center gap-2">
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${
                            l.success ? "bg-neon-lime" : "bg-red-400"
                          }`}
                        />
                        <code className="font-mono text-xs text-gray-300">
                          {l.toolName}
                        </code>
                      </span>
                      <span className="text-xs text-gray-500">
                        {new Date(l.calledAt).toLocaleString("ar", {
                          hour: "2-digit",
                          minute: "2-digit",
                          day: "2-digit",
                          month: "2-digit",
                        })}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </Card>
          </div>

          {/* Warning */}
          <div className="mt-6 rounded-xl border border-amber-500/20 bg-amber-500/5 p-4 text-sm text-amber-300/90">
            <strong>تنبيه:</strong> استخدام هذه الخدمة يخالف شروط واتساب الرسمية.
            نوصي باستخدام رقم ثانوي مخصّص لتجنّب حظر رقمك الأساسي.
          </div>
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
      className={`rounded-2xl border border-white/10 bg-ink-100/70 backdrop-blur-md p-6 glass-hover ${className}`}
    >
      {children}
    </div>
  );
}

function CardTitle({
  icon,
  title,
  badge,
}: {
  icon: React.ReactNode;
  title: string;
  badge?: React.ReactNode;
}) {
  return (
    <div className="flex items-center justify-between">
      <div className="flex items-center gap-2.5">
        <span className="text-neon-cyan">{icon}</span>
        <h2 className="font-semibold text-white">{title}</h2>
      </div>
      {badge}
    </div>
  );
}

function StatusBadge({ status }: { status: Status }) {
  const map = {
    connected: { t: "متصل", c: "text-neon-lime", d: "bg-neon-lime" },
    pending_qr: { t: "بانتظار المسح", c: "text-amber-400", d: "bg-amber-400" },
    disconnected: { t: "غير متصل", c: "text-red-400", d: "bg-red-400" },
    loading: { t: "تحميل…", c: "text-gray-400", d: "bg-gray-400" },
  }[status];
  return (
    <span
      className={`inline-flex items-center gap-2 text-xs font-medium ${map.c}`}
    >
      <span
        className={`h-2 w-2 rounded-full ${map.d} ${
          status === "connected" ? "animate-pulse-glow" : ""
        }`}
      />
      {map.t}
    </span>
  );
}

function Step({ n, text }: { n: string; text: string }) {
  return (
    <li className="flex gap-3">
      <span className="shrink-0 h-6 w-6 rounded-full bg-neon-cyan/10 text-neon-cyan text-xs flex items-center justify-center font-mono">
        {n}
      </span>
      <span className="text-gray-300 leading-relaxed">{text}</span>
    </li>
  );
}

/* icons */
function WhatsAppIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5 fill-current">
      <path d="M.057 24l1.687-6.163a11.867 11.867 0 01-1.587-5.946C.16 5.335 5.495 0 12.05 0a11.817 11.817 0 018.413 3.488 11.824 11.824 0 013.48 8.414c-.003 6.557-5.338 11.892-11.893 11.892a11.9 11.9 0 01-5.688-1.448L.057 24z" />
    </svg>
  );
}
function LinkIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.7">
      <path d="M10 13a5 5 0 007.07 0l2-2A5 5 0 0012 4l-1 1M14 11a5 5 0 00-7.07 0l-2 2A5 5 0 0012 20l1-1" strokeLinecap="round" />
    </svg>
  );
}
function BoltIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5 fill-current">
      <path d="M13 2L3 14h7l-1 8 10-12h-7l1-8z" />
    </svg>
  );
}
function PulseIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.7">
      <path d="M3 12h4l2-7 4 14 2-7h6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
function ShieldIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.6">
      <path d="M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6l7-3z" strokeLinejoin="round" />
    </svg>
  );
}
