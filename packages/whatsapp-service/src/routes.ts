import type { FastifyInstance } from "fastify";
import {
  createSession,
  sendMessage,
  getRecentChats,
  getChatMessages,
  getSessionStatus,
} from "./session-manager";
import { startBulkSend, readJob, type BulkMessage } from "./bulk";

const INTERNAL_SECRET = process.env["INTERNAL_SERVICE_SECRET"];

function verifySecret(request: { headers: Record<string, string | string[] | undefined> }) {
  const header = request.headers["x-internal-secret"];
  return header === INTERNAL_SECRET;
}

export async function registerRoutes(app: FastifyInstance) {
  // All routes require internal secret (except /health)
  app.addHook("onRequest", async (request, reply) => {
    if (request.url === "/health") return;
    if (!verifySecret(request)) {
      return reply.code(401).send({ error: "Unauthorized" });
    }
  });

  // POST /session/:userId/connect — creates a new session and returns QR Code
  app.post<{ Params: { userId: string } }>(
    "/session/:userId/connect",
    async (request, reply) => {
      const force =
        (request.query as { force?: string }).force === "1" ||
        (request.query as { force?: string }).force === "true";
      try {
        const qrDataUrl = await createSession(request.params.userId, force);
        return { qr: qrDataUrl };
      } catch (err) {
        return reply.code(500).send({ error: String(err) });
      }
    }
  );

  // GET /session/:userId/status
  app.get<{ Params: { userId: string } }>(
    "/session/:userId/status",
    async (request, reply) => {
      const status = await getSessionStatus(request.params.userId);
      return { status };
    }
  );

  // POST /session/:userId/send
  app.post<{
    Params: { userId: string };
    Body: { to_number: string; message: string };
  }>("/session/:userId/send", async (request, reply) => {
    const { to_number, message } = request.body;
    if (!to_number || !message) {
      return reply.code(400).send({ error: "to_number and message are required" });
    }
    try {
      await sendMessage(request.params.userId, to_number, message);
      return { success: true };
    } catch (err) {
      const msg = String(err);
      if (msg.includes("session_disconnected")) {
        return reply.code(503).send({ error: "session_disconnected" });
      }
      return reply.code(500).send({ error: msg });
    }
  });

  // GET /session/:userId/chats?limit=10&unread=1
  app.get<{
    Params: { userId: string };
    Querystring: { limit?: string; unread?: string };
  }>("/session/:userId/chats", async (request, reply) => {
    const limit = parseInt(request.query.limit ?? "10", 10);
    const onlyUnread = request.query.unread === "1" || request.query.unread === "true";
    try {
      const chats = await getRecentChats(request.params.userId, limit, onlyUnread);
      return { chats };
    } catch (err) {
      if (String(err).includes("session_disconnected")) {
        return reply.code(503).send({ error: "session_disconnected" });
      }
      return reply.code(500).send({ error: String(err) });
    }
  });

  // GET /session/:userId/messages/:chatId?count=20
  // chatId يقبل jid أو رقماً أو اسم جهة اتصال
  app.get<{
    Params: { userId: string; chatId: string };
    Querystring: { count?: string };
  }>("/session/:userId/messages/:chatId", async (request, reply) => {
    const count = parseInt(request.query.count ?? "20", 10);
    try {
      const result = await getChatMessages(
        request.params.userId,
        decodeURIComponent(request.params.chatId),
        count
      );
      return result;
    } catch (err) {
      if (String(err).includes("session_disconnected")) {
        return reply.code(503).send({ error: "session_disconnected" });
      }
      return reply.code(500).send({ error: String(err) });
    }
  });

  // POST /session/:userId/bulk — يبدأ إرسالاً جماعياً ويرجع jobId
  app.post<{
    Params: { userId: string };
    Body: { messages: BulkMessage[] };
  }>("/session/:userId/bulk", async (request, reply) => {
    const { messages } = request.body;
    if (!Array.isArray(messages) || messages.length === 0) {
      return reply.code(400).send({ error: "messages array required" });
    }
    const jobId = await startBulkSend(request.params.userId, messages);
    return { jobId, total: messages.length };
  });

  // GET /job/:id — حالة مهمة الإرسال (يقرأها MCP server والبوابة)
  app.get<{ Params: { id: string } }>("/job/:id", async (request, reply) => {
    const job = await readJob(request.params.id);
    if (!job) return reply.code(404).send({ error: "job not found" });
    return job;
  });

  // Health check (no auth required)
  app.get("/health", { onRequest: [] }, async () => ({ ok: true }));
}
