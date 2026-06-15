import {
  makeWASocket,
  DisconnectReason,
  fetchLatestBaileysVersion,
  makeCacheableSignalKeyStore,
  useMultiFileAuthState,
  type WASocket,
} from "@whiskeysockets/baileys";
import { toDataURL } from "qrcode";
import pino from "pino";
import {
  redis,
  sessionKey,
  sessionStatusKey,
  SESSION_IDLE_TTL_SECONDS,
} from "./redis";
import { db, whatsappSessions } from "@wmcp/db";
import { eq } from "drizzle-orm";
import { encrypt, decrypt } from "./crypto";
import {
  saveChats,
  saveContacts,
  saveMessages,
  queryRecentChats,
  queryChatMessages,
  resolveChatId,
} from "./wa-store";
import { mkdirSync, rmSync } from "fs";
import { join } from "path";
import { tmpdir } from "os";

const logger = pino({ level: "info" });

// In-memory active sockets
const activeSockets = new Map<string, WASocket>();

// سياسة إعادة الاتصال: 5 محاولات كحد أقصى، ثم انتظار التدخل اليدوي
const MAX_RECONNECT_ATTEMPTS = 5;
const reconnectAttempts = new Map<string, number>();
const reconnecting = new Set<string>();

function scheduleReconnect(userId: string): void {
  if (reconnecting.has(userId)) return; // محاولة جارية بالفعل
  const attempt = (reconnectAttempts.get(userId) ?? 0) + 1;

  if (attempt > MAX_RECONNECT_ATTEMPTS) {
    logger.warn(
      { userId },
      `reached ${MAX_RECONNECT_ATTEMPTS} reconnect attempts — waiting for manual reconnect`
    );
    reconnectAttempts.delete(userId);
    void updateDbStatus(userId, "disconnected");
    return;
  }

  reconnectAttempts.set(userId, attempt);
  reconnecting.add(userId);
  const delayMs = 2000 * attempt; // backoff تصاعدي: 2,4,6,8,10 ثوانٍ
  logger.info({ userId }, `reconnect attempt ${attempt}/${MAX_RECONNECT_ATTEMPTS} in ${delayMs}ms`);

  setTimeout(async () => {
    reconnecting.delete(userId);
    try {
      await connectExistingSession(userId);
      // النجاح يُصفّر العدّاد داخل معالج "open"
    } catch (err) {
      logger.warn({ userId, err: String(err) }, "reconnect error");
      scheduleReconnect(userId); // المحاولة التالية
    }
  }, delayMs);
}

const AUTH_DIR = process.env["AUTH_DIR"] ?? join(tmpdir(), "wmcp-auth");

function authPath(userId: string) {
  return join(AUTH_DIR, userId);
}

async function saveCredsToRedis(userId: string, creds: object) {
  const encrypted = encrypt(JSON.stringify(creds));
  await redis.set(
    sessionKey(userId),
    encrypted,
    "EX",
    SESSION_IDLE_TTL_SECONDS * 4
  );
}

async function updateDbStatus(
  userId: string,
  status: "connected" | "disconnected" | "pending_qr",
  phoneNumber?: string
) {
  await db
    .update(whatsappSessions)
    .set({
      status,
      ...(phoneNumber ? { phoneNumber } : {}),
      lastActiveAt: new Date(),
      updatedAt: new Date(),
    })
    .where(eq(whatsappSessions.userId, userId));

  await redis.set(
    sessionStatusKey(userId),
    status,
    "EX",
    SESSION_IDLE_TTL_SECONDS * 4
  );
}

async function upsertDbSession(userId: string) {
  const existing = await db.query.whatsappSessions.findFirst({
    where: eq(whatsappSessions.userId, userId),
  });
  if (!existing) {
    await db.insert(whatsappSessions).values({ userId, status: "pending_qr" });
  }
}

function attachStoreListeners(userId: string, sock: WASocket) {
  // Batch-handle all events; persist everything to PostgreSQL.
  sock.ev.process(async (events) => {
    try {
      // مزامنة التاريخ الأولية (محادثات + جهات اتصال + رسائل)
      if (events["messaging-history.set"]) {
        const { chats, contacts, messages } = events["messaging-history.set"];
        if (chats?.length) await saveChats(userId, chats as any);
        if (contacts?.length) await saveContacts(userId, contacts as any);
        if (messages?.length) await saveMessages(userId, messages as any);
      }

      if (events["chats.upsert"]) {
        await saveChats(userId, events["chats.upsert"] as any);
      }
      if (events["chats.update"]) {
        await saveChats(userId, events["chats.update"] as any);
      }
      if (events["contacts.upsert"]) {
        await saveContacts(userId, events["contacts.upsert"] as any);
      }
      if (events["contacts.update"]) {
        await saveContacts(userId, events["contacts.update"] as any);
      }

      if (events["messages.upsert"]) {
        const { messages, type } = events["messages.upsert"];
        if (type === "notify" || type === "append") {
          await saveMessages(userId, messages as any);
        }
      }
    } catch (err) {
      logger.warn({ err: String(err) }, "failed to persist wa events");
    }
  });
}

export async function createSession(
  userId: string,
  forceNew = false
): Promise<string> {
  return new Promise(async (resolve, reject) => {
    const existing = activeSockets.get(userId);
    if (existing) {
      existing.end(undefined);
      activeSockets.delete(userId);
    }
    reconnectAttempts.delete(userId);

    await upsertDbSession(userId);
    await updateDbStatus(userId, "pending_qr");

    const authDir = authPath(userId);
    // إعادة ربط جديدة: امسح بيانات الاعتماد القديمة ليظهر QR وتُزامَن المحادثات
    if (forceNew) {
      rmSync(authDir, { recursive: true, force: true });
    }
    mkdirSync(authDir, { recursive: true });

    const { state, saveCreds } = await useMultiFileAuthState(authDir);
    const { version } = await fetchLatestBaileysVersion();

    const sock = makeWASocket({
      version,
      logger,
      auth: {
        creds: state.creds,
        keys: makeCacheableSignalKeyStore(state.keys, logger),
      },
      syncFullHistory: true,
      getMessage: async () => undefined,
      generateHighQualityLinkPreview: false,
    });

    activeSockets.set(userId, sock);
    attachStoreListeners(userId, sock);

    sock.ev.on("creds.update", async () => {
      await saveCreds();
      await saveCredsToRedis(userId, state.creds);
    });

    let resolved = false;

    sock.ev.on("connection.update", async (update) => {
      const { connection, lastDisconnect, qr } = update;

      if (qr) {
        const qrDataUrl = await toDataURL(qr);
        if (!resolved) {
          resolved = true;
          resolve(qrDataUrl);
        }
      }

      if (connection === "open") {
        const phone = sock.user?.id?.split(":")[0];
        await updateDbStatus(userId, "connected", phone);
        await redis.expire(sessionKey(userId), SESSION_IDLE_TTL_SECONDS * 4);
      }

      if (connection === "close") {
        const statusCode = (lastDisconnect?.error as { output?: { statusCode?: number } })
          ?.output?.statusCode;
        const shouldReconnect = statusCode !== DisconnectReason.loggedOut;

        activeSockets.delete(userId);
        await updateDbStatus(userId, "disconnected");

        if (shouldReconnect) {
          scheduleReconnect(userId);
        } else {
          // تسجيل خروج (logged out) — لا إعادة اتصال، يلزم مسح QR جديد
          reconnectAttempts.delete(userId);
        }

        if (!resolved) {
          resolved = true;
          reject(new Error("Connection closed before QR was shown"));
        }
      }
    });
  });
}

export async function connectExistingSession(userId: string): Promise<void> {
  const authDir = authPath(userId);
  mkdirSync(authDir, { recursive: true });

  const { state, saveCreds } = await useMultiFileAuthState(authDir);
  const { version } = await fetchLatestBaileysVersion();

  const sock = makeWASocket({
    version,
    logger,
    auth: {
      creds: state.creds,
      keys: makeCacheableSignalKeyStore(state.keys, logger),
    },
    syncFullHistory: true,
    getMessage: async () => undefined,
  });

  activeSockets.set(userId, sock);
  attachStoreListeners(userId, sock);

  sock.ev.on("creds.update", saveCreds);
  sock.ev.on("connection.update", async (update) => {
    if (update.connection === "open") {
      const phone = sock.user?.id?.split(":")[0];
      await updateDbStatus(userId, "connected", phone);
      reconnectAttempts.delete(userId); // نجح — صفّر العدّاد
    }
    if (update.connection === "close") {
      const statusCode = (update.lastDisconnect?.error as { output?: { statusCode?: number } })
        ?.output?.statusCode;
      const shouldReconnect = statusCode !== DisconnectReason.loggedOut;

      activeSockets.delete(userId);
      await updateDbStatus(userId, "disconnected");

      if (shouldReconnect) {
        scheduleReconnect(userId); // حتى 5 محاولات ثم انتظار يدوي
      } else {
        reconnectAttempts.delete(userId);
      }
    }
  });
}

export function getSocket(userId: string): WASocket | undefined {
  return activeSockets.get(userId);
}

// عند إقلاع الخدمة: أعد الاتصال بكل الجلسات التي كانت متصلة،
// حتى تستقبل الرسائل المباشرة وتبقى نشطة (وإلا لا تصل أحداث جديدة).
export async function reconnectAllSessions(): Promise<void> {
  const sessions = await db.query.whatsappSessions.findMany({
    where: eq(whatsappSessions.status, "connected"),
  });
  logger.info(`reconnecting ${sessions.length} previously-connected session(s)`);
  for (const s of sessions) {
    try {
      await connectExistingSession(s.userId);
      // فاصل بسيط بين الجلسات لتقليل الضغط
      await new Promise((r) => setTimeout(r, 1500));
    } catch (err) {
      logger.warn({ err: String(err), userId: s.userId }, "reconnect failed");
    }
  }
}

export async function getSessionStatus(userId: string): Promise<string> {
  const cached = await redis.get(sessionStatusKey(userId));
  if (cached) return cached;
  const row = await db.query.whatsappSessions.findFirst({
    where: eq(whatsappSessions.userId, userId),
  });
  return row?.status ?? "disconnected";
}

const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
const rand = (min: number, max: number) =>
  min + Math.floor(Math.random() * (max - min));

// عدّاد رسائل لكل مستخدم — لإضافة "استراحات" دورية تحاكي البشر
const sendCounters = new Map<string, number>();

// تأخير ما قبل الإرسال (تفكير/قراءة) — عشوائي مع استراحة كل عدة رسائل
function preSendDelay(userId: string): Promise<void> {
  const n = (sendCounters.get(userId) ?? 0) + 1;
  sendCounters.set(userId, n);
  // كل 8-12 رسالة: استراحة أطول (20-45s) تحاكي انشغال المستخدم
  if (n % rand(8, 12) === 0) return sleep(rand(20000, 45000));
  return sleep(rand(2500, 6000));
}

// زمن "الكتابة" يتناسب مع طول الرسالة (≈ سرعة كتابة بشرية)
function typingDuration(message: string): number {
  return Math.min(8000, Math.max(1200, message.length * rand(35, 65)));
}

export async function sendMessage(
  userId: string,
  toNumber: string,
  message: string
): Promise<void> {
  let sock = activeSockets.get(userId);
  if (!sock) {
    await connectExistingSession(userId);
    await sleep(3000);
    sock = activeSockets.get(userId);
  }
  if (!sock) throw new Error("session_disconnected");

  const digits = toNumber.replace(/[^0-9]/g, "");
  const jid = digits + "@s.whatsapp.net";

  // ── تحقّق أن الرقم مسجّل على واتساب (يتخطّى الأرضي/غير المسجّل) ──────────
  try {
    const results = await sock.onWhatsApp(digits);
    if (!results || !results[0]?.exists) {
      throw new Error("not_on_whatsapp");
    }
  } catch (err) {
    if (String(err).includes("not_on_whatsapp")) throw err;
    // فشل الاستعلام (timeout) غالباً = الحساب مُقيَّد — أوقف كانقطاع
    throw new Error("lookup_failed");
  }

  // ── محاكاة سلوك بشري (Solution A) ──────────────────────────────────────
  try {
    // تأخير ما قبل البدء (قراءة/تفكير)
    await preSendDelay(userId);
    // حضور أونلاين
    await sock.sendPresenceUpdate("available");
    // اشترك بتحديثات المحادثة ثم أظهر "يكتب…"
    await sock.presenceSubscribe(jid).catch(() => {});
    await sock.sendPresenceUpdate("composing", jid);
    // ابقَ "يكتب" بقدر طول الرسالة
    await sleep(typingDuration(message));
    // توقّف عن الكتابة لحظة قبل الإرسال
    await sock.sendPresenceUpdate("paused", jid);
    await sleep(rand(300, 900));
  } catch {
    // إن فشلت إشارات الحضور لا نوقف الإرسال
  }

  await sock.sendMessage(jid, { text: message });

  // إعلان عدم التواجد بعد فترة (سلوك طبيعي)
  sock.sendPresenceUpdate("unavailable").catch(() => {});

  await redis.expire(sessionKey(userId), SESSION_IDLE_TTL_SECONDS * 4);
}

// المحادثات الأخيرة من قاعدة البيانات (مع الأسماء وآخر رسالة وعدد غير المقروء)
export function getRecentChats(userId: string, limit = 10, onlyUnread = false) {
  return queryRecentChats(userId, limit, onlyUnread);
}

// رسائل محادثة — يقبل jid أو رقماً أو اسم جهة اتصال
export async function getChatMessages(
  userId: string,
  chatIdOrName: string,
  count = 20
) {
  const jid = await resolveChatId(userId, chatIdOrName);
  if (!jid) return { resolved: null, messages: [] };
  const messages = await queryChatMessages(userId, jid, count);
  return { resolved: jid, messages };
}
