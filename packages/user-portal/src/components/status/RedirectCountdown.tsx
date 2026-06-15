"use client";
import { useEffect, useState } from "react";

// يعرض عدّاداً ثم يُكمل التحويل إلى الوجهة (Claude) تلقائياً.
export default function RedirectCountdown({
  next,
  seconds = 5,
}: {
  next: string;
  seconds?: number;
}) {
  const [left, setLeft] = useState(seconds);

  // حماية ضد إعادة التوجيه المفتوح: نسمح فقط بوجهة نطاق mcp الخاص بنا
  const allowedBase = (process.env["NEXT_PUBLIC_MCP_URL"] ?? "").replace(
    /\/mcp\/?$/,
    ""
  );
  const safeNext =
    allowedBase && next.startsWith(allowedBase + "/") ? next : "/dashboard";

  useEffect(() => {
    const tick = setInterval(() => setLeft((s) => Math.max(0, s - 1)), 1000);
    const go = setTimeout(() => {
      window.location.href = safeNext;
    }, seconds * 1000);
    return () => {
      clearInterval(tick);
      clearTimeout(go);
    };
  }, [safeNext, seconds]);

  return (
    <div className="flex flex-col items-center gap-3">
      <p className="text-sm text-gray-400">
        سيتم تحويلك إلى Claude خلال{" "}
        <span className="text-neon-cyan font-mono">{left}</span> ثوانٍ…
      </p>
      <button
        onClick={() => (window.location.href = safeNext)}
        className="btn-neon px-6 py-2.5 text-sm"
      >
        المتابعة الآن إلى Claude
      </button>
    </div>
  );
}
