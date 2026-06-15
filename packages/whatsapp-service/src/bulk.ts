import { randomUUID } from "node:crypto";
import { redis } from "./redis";
import { sendMessage } from "./session-manager";

export const jobKey = (id: string) => `wmcp:job:${id}`;
const JOB_TTL = 2 * 60 * 60; // ساعتان

export type BulkMessage = { to: string; text: string };
export type JobState = {
  id: string;
  userId: string;
  total: number;
  sent: number;
  failed: number;
  skipped: number; // أرقام ليست على واتساب (أرضي/غير مسجّل)
  status: "running" | "done" | "failed";
  error?: string;
  current?: string;
  startedAt: number;
  updatedAt: number;
};

async function writeJob(job: JobState) {
  job.updatedAt = Date.now();
  await redis.set(jobKey(job.id), JSON.stringify(job), "EX", JOB_TTL);
}

export async function readJob(id: string): Promise<JobState | null> {
  const raw = await redis.get(jobKey(id));
  return raw ? (JSON.parse(raw) as JobState) : null;
}

// يبدأ مهمة إرسال جماعي في الخلفية ويُرجع معرّفها فوراً.
export async function startBulkSend(
  userId: string,
  messages: BulkMessage[]
): Promise<string> {
  const id = randomUUID().slice(0, 12);
  const job: JobState = {
    id,
    userId,
    total: messages.length,
    sent: 0,
    failed: 0,
    skipped: 0,
    status: "running",
    startedAt: Date.now(),
    updatedAt: Date.now(),
  };
  await writeJob(job);

  // التنفيذ في الخلفية (لا ننتظره)
  void (async () => {
    let consecutiveLookupFails = 0;
    for (let i = 0; i < messages.length; i++) {
      const m = messages[i]!;
      job.current = m.to;
      try {
        // sendMessage يتضمّن التحقق + السلوك البشري (typing + تأخير ذكي)
        await sendMessage(userId, m.to, m.text);
        job.sent++;
        consecutiveLookupFails = 0;
        await writeJob(job);
      } catch (err) {
        const msg = String(err);
        if (msg.includes("session_disconnected")) {
          job.status = "failed";
          job.error = "انقطع الاتصال بواتساب";
          await writeJob(job);
          return;
        }
        if (msg.includes("not_on_whatsapp")) {
          // رقم ليس على واتساب (أرضي غالباً) — تخطٍّ
          job.skipped++;
          await writeJob(job);
          continue;
        }
        if (msg.includes("lookup_failed")) {
          // فشل الاستعلام = إشارة تقييد الحساب. 3 متتالية → أوقف لحماية الرقم
          consecutiveLookupFails++;
          job.failed++;
          await writeJob(job);
          if (consecutiveLookupFails >= 3) {
            job.status = "failed";
            job.error =
              "واتساب يُقيّد الإرسال من رقمك (إشارة حظر). أوقفنا المهمة لحماية الرقم.";
            await writeJob(job);
            return;
          }
          continue;
        }
        job.failed++;
        await writeJob(job);
      }
    }
    job.status = "done";
    job.current = undefined;
    await writeJob(job);
  })();

  return id;
}
