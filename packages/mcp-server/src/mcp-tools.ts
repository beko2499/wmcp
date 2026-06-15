import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { waClient } from "./wa-client.js";
import { logToolCall } from "./auth.js";
import { bulkWidgetHtml } from "./bulk-widget.js";
import { config } from "./config.js";

// userId يأتي إمّا من توكن OAuth (extra.authInfo.extra.userId) في الوضع الرسمي،
// أو من قيمة ثابتة تُمرَّر عند التشغيل المحلي عبر stdio.
export function registerTools(server: McpServer, fixedUserId?: string) {
  const getUserId = (extra: {
    authInfo?: { extra?: Record<string, unknown> };
  }): string => {
    if (fixedUserId) return fixedUserId;
    const userId = extra.authInfo?.extra?.["userId"];
    if (typeof userId !== "string") throw new Error("unauthenticated");
    return userId;
  };

  // ── Tool 1: check_whatsapp_status ─────────────────────────────────────
  server.tool(
    "check_whatsapp_status",
    "التحقق من حالة اتصال واتساب للمستخدم الحالي",
    {},
    async (_args, extra) => {
      const userId = getUserId(extra);
      try {
        const result = await waClient.getStatus(userId);
        const status = (result["status"] as string | undefined) ?? "unknown";
        void logToolCall(userId, "check_whatsapp_status", true);
        if (status === "connected") {
          return {
            content: [{ type: "text", text: `واتساب متصل بنجاح. الحالة: ${status}` }],
          };
        }
        return {
          content: [
            {
              type: "text",
              text: `واتساب غير متصل (الحالة: ${status}). يرجى فتح لوحة التحكم ومسح QR Code.`,
            },
          ],
        };
      } catch (err) {
        void logToolCall(userId, "check_whatsapp_status", false, String(err));
        throw err;
      }
    }
  );

  // ── Tool 2: send_whatsapp_message ─────────────────────────────────────
  server.tool(
    "send_whatsapp_message",
    "إرسال رسالة واتساب نصية لرقم محدد",
    {
      to_number: z
        .string()
        .describe("رقم الهاتف بصيغة دولية، مثال: +966501234567"),
      message: z.string().describe("نص الرسالة المراد إرسالها"),
    },
    async ({ to_number, message }, extra) => {
      const userId = getUserId(extra);
      try {
        await waClient.sendMessage(userId, to_number, message);
        void logToolCall(userId, "send_whatsapp_message", true);
        return {
          content: [
            { type: "text", text: `تم إرسال الرسالة بنجاح إلى ${to_number}.` },
          ],
        };
      } catch (err) {
        const msg = String(err);
        void logToolCall(userId, "send_whatsapp_message", false, msg);
        if (msg.includes("session_disconnected")) {
          return {
            content: [
              {
                type: "text",
                text: "فشل الإرسال: جلسة واتساب منقطعة. يرجى مسح QR Code من لوحة التحكم.",
              },
            ],
            isError: true,
          };
        }
        throw err;
      }
    }
  );

  // ── Tool 3: get_recent_chats ──────────────────────────────────────────
  server.tool(
    "get_recent_chats",
    "جلب قائمة بآخر المحادثات على واتساب مع الأسماء وعدد الرسائل غير المقروءة وآخر رسالة. استخدم only_unread=true لعرض المحادثات غير المقروءة فقط (مفيد لتحليل ما يحتاج رداً).",
    {
      limit: z
        .number()
        .int()
        .min(1)
        .max(100)
        .default(20)
        .describe("عدد المحادثات المطلوب جلبها (1-100)"),
      only_unread: z
        .boolean()
        .default(false)
        .describe("عرض المحادثات التي تحتوي رسائل غير مقروءة فقط"),
    },
    async ({ limit, only_unread }, extra) => {
      const userId = getUserId(extra);
      try {
        const result = await waClient.getChats(userId, limit, only_unread);
        void logToolCall(userId, "get_recent_chats", true);
        return {
          content: [{ type: "text", text: JSON.stringify(result["chats"], null, 2) }],
        };
      } catch (err) {
        const msg = String(err);
        void logToolCall(userId, "get_recent_chats", false, msg);
        if (msg.includes("session_disconnected")) {
          return {
            content: [
              { type: "text", text: "الجلسة منقطعة. يرجى ربط واتساب من لوحة التحكم أولاً." },
            ],
            isError: true,
          };
        }
        throw err;
      }
    }
  );

  // ── Tool 4: get_chat_history ──────────────────────────────────────────
  server.tool(
    "get_chat_history",
    "جلب رسائل محادثة واتساب. يقبل chat حقل البحث: اسم جهة الاتصال (مثل 'أحمد')، أو رقماً، أو معرّف JID — يحلّه تلقائياً. ارفع count لقراءة المحادثة من بدايتها لنهايتها.",
    {
      chat: z
        .string()
        .describe(
          "اسم جهة الاتصال أو الرقم أو الـ JID. أمثلة: 'محمد'، '+966501234567'، '966501234567@s.whatsapp.net'"
        ),
      count: z
        .number()
        .int()
        .min(1)
        .max(500)
        .default(30)
        .describe("عدد الرسائل (1-500). استخدم رقماً كبيراً لقراءة المحادثة كاملة"),
    },
    async ({ chat, count }, extra) => {
      const userId = getUserId(extra);
      try {
        const result = await waClient.getMessages(userId, chat, count);
        void logToolCall(userId, "get_chat_history", true);
        if (!result["resolved"]) {
          return {
            content: [
              {
                type: "text",
                text: `لم أجد محادثة مطابقة لـ "${chat}". جرّب get_recent_chats لرؤية الأسماء المتاحة، أو استخدم الرقم الدولي الكامل.`,
              },
            ],
          };
        }
        return {
          content: [
            {
              type: "text",
              text:
                `المحادثة: ${result["resolved"]}\n\n` +
                JSON.stringify(result["messages"], null, 2),
            },
          ],
        };
      } catch (err) {
        const msg = String(err);
        void logToolCall(userId, "get_chat_history", false, msg);
        if (msg.includes("session_disconnected")) {
          return {
            content: [
              { type: "text", text: "الجلسة منقطعة. يرجى ربط واتساب من لوحة التحكم أولاً." },
            ],
            isError: true,
          };
        }
        throw err;
      }
    }
  );

  // ── Tool 5: send_whatsapp_bulk ────────────────────────────────────────
  server.tool(
    "send_whatsapp_bulk",
    "إرسال عدة رسائل واتساب بوتيرة بشرية آمنة (مع مؤشّر كتابة وتأخير ذكي لتجنّب الحظر). يبدأ المهمة في الخلفية ويعرض ويدجة تقدّم حيّة. استخدمه بدل تكرار send_whatsapp_message عند إرسال دفعة.",
    {
      messages: z
        .array(
          z.object({
            to_number: z.string().describe("الرقم بصيغة دولية"),
            message: z.string().describe("نص الرسالة"),
          })
        )
        .min(1)
        .max(200)
        .describe("قائمة الرسائل (كل عنصر: to_number + message)"),
    },
    async ({ messages }, extra) => {
      const userId = getUserId(extra);
      try {
        const payload = messages.map((m) => ({
          to: m.to_number,
          text: m.message,
        }));
        const result = await waClient.startBulk(userId, payload);
        const jobId = result["jobId"] as string;
        void logToolCall(userId, "send_whatsapp_bulk", true);

        const jobStatusUrl = `${config.issuerUrl}/job/${jobId}`;
        const widget = bulkWidgetHtml(jobStatusUrl, jobStatusUrl, payload.length);

        return {
          content: [
            {
              type: "text",
              text: `بدأ إرسال ${payload.length} رسالة بوتيرة بشرية آمنة. شاهد التقدّم الحيّ في الويدجة أدناه (أو افتح ${config.portalUrl}/job/${jobId}). سيتوقّف تلقائياً ويُبلّغك إن انقطع الاتصال في المنتصف.`,
            },
            {
              type: "resource",
              resource: {
                uri: `ui://wmcp/bulk/${jobId}`,
                mimeType: "text/html;profile=mcp-app",
                text: widget,
              },
            },
          ],
        };
      } catch (err) {
        const msg = String(err);
        void logToolCall(userId, "send_whatsapp_bulk", false, msg);
        if (msg.includes("session_disconnected")) {
          return {
            content: [
              {
                type: "text",
                text: "الجلسة منقطعة. يرجى ربط واتساب من لوحة التحكم أولاً.",
              },
            ],
            isError: true,
          };
        }
        throw err;
      }
    }
  );
}
