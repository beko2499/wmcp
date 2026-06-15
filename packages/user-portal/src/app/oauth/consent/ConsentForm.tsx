"use client";
import { useState } from "react";

export default function ConsentForm({ reqId }: { reqId: string }) {
  const [loading, setLoading] = useState<"approve" | "deny" | null>(null);

  async function decide(action: "approve" | "deny") {
    setLoading(action);
    try {
      const res = await fetch("/api/oauth/decision", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ req: reqId, action }),
      });
      const data = (await res.json()) as { redirectTo?: string; error?: string };
      if (data.redirectTo) {
        if (action === "approve") {
          // اعرض شاشة النجاح 5 ثوانٍ ثم أكمل التحويل إلى Claude
          window.location.href = `/success?next=${encodeURIComponent(data.redirectTo)}`;
        } else {
          // رفض: عُد مباشرة إلى Claude مع خطأ
          window.location.href = data.redirectTo;
        }
      } else {
        // فشل التفويض → شاشة الفشل
        window.location.href = "/error";
      }
    } catch {
      window.location.href = "/error";
    }
  }

  return (
    <div className="flex gap-3">
      <button
        onClick={() => void decide("deny")}
        disabled={loading !== null}
        className="btn-ghost flex-1 py-2.5 text-sm disabled:opacity-50"
      >
        {loading === "deny" ? "..." : "رفض"}
      </button>
      <button
        onClick={() => void decide("approve")}
        disabled={loading !== null}
        className="btn-neon flex-1 py-2.5 text-sm disabled:opacity-50"
      >
        {loading === "approve" ? "جاري..." : "موافقة وربط"}
      </button>
    </div>
  );
}
