import { sql } from "drizzle-orm";
import { eq, and, desc, or, ilike } from "drizzle-orm";
import { db, waChats, waContacts, waMessages } from "@wmcp/db";

// ── استخراج نص الرسالة من بنية Baileys ──────────────────────────────────
export function extractText(message: any): { text: string; type: string } {
  if (!message) return { text: "", type: "unknown" };
  const m = message;
  if (m.conversation) return { text: m.conversation, type: "text" };
  if (m.extendedTextMessage?.text)
    return { text: m.extendedTextMessage.text, type: "text" };
  if (m.imageMessage)
    return { text: m.imageMessage.caption || "[صورة]", type: "image" };
  if (m.videoMessage)
    return { text: m.videoMessage.caption || "[فيديو]", type: "video" };
  if (m.documentMessage)
    return {
      text: m.documentMessage.caption || m.documentMessage.fileName || "[مستند]",
      type: "document",
    };
  if (m.audioMessage)
    return { text: m.audioMessage.ptt ? "[رسالة صوتية]" : "[ملف صوتي]", type: "audio" };
  if (m.stickerMessage) return { text: "[ملصق]", type: "sticker" };
  if (m.contactMessage) return { text: "[جهة اتصال]", type: "contact" };
  if (m.locationMessage) return { text: "[موقع]", type: "location" };
  const key = Object.keys(m)[0] ?? "unknown";
  return { text: `[${key}]`, type: key };
}

function tsToDate(ts: unknown): Date | null {
  if (ts == null) return null;
  const n = typeof ts === "number" ? ts : Number(ts);
  if (!Number.isFinite(n) || n === 0) return null;
  return new Date(n * 1000);
}

const isGroupJid = (jid: string) => jid.endsWith("@g.us");

// ── حفظ المحادثات ───────────────────────────────────────────────────────
export async function saveChats(
  userId: string,
  chats: Array<{
    id?: string;
    name?: string | null;
    conversationTimestamp?: unknown;
    unreadCount?: number | null;
  }>
) {
  const rows = chats
    .filter((c) => c.id && (c.id.endsWith("@s.whatsapp.net") || c.id.endsWith("@g.us")))
    .map((c) => ({
      userId,
      jid: c.id!,
      name: c.name ?? null,
      isGroup: isGroupJid(c.id!),
      unreadCount: typeof c.unreadCount === "number" ? Math.max(0, c.unreadCount) : 0,
      lastMessageAt: tsToDate(c.conversationTimestamp),
      updatedAt: new Date(),
    }));
  if (rows.length === 0) return;
  await db
    .insert(waChats)
    .values(rows)
    .onConflictDoUpdate({
      target: [waChats.userId, waChats.jid],
      set: {
        // حدّث الاسم فقط إن جاء اسم جديد، وآخر وقت رسالة إن كان أحدث
        name: sql`COALESCE(EXCLUDED.name, ${waChats.name})`,
        unreadCount: sql`GREATEST(EXCLUDED.unread_count, 0)`,
        lastMessageAt: sql`GREATEST(EXCLUDED.last_message_at, ${waChats.lastMessageAt})`,
        updatedAt: new Date(),
      },
    });
}

// ── حفظ جهات الاتصال ────────────────────────────────────────────────────
export async function saveContacts(
  userId: string,
  contacts: Array<{ id?: string; name?: string | null; notify?: string | null }>
) {
  const rows = contacts
    .filter((c) => c.id && c.id.endsWith("@s.whatsapp.net"))
    .map((c) => ({
      userId,
      jid: c.id!,
      name: c.name ?? null,
      notify: c.notify ?? null,
      updatedAt: new Date(),
    }));
  if (rows.length === 0) return;
  await db
    .insert(waContacts)
    .values(rows)
    .onConflictDoUpdate({
      target: [waContacts.userId, waContacts.jid],
      set: {
        name: sql`COALESCE(EXCLUDED.name, ${waContacts.name})`,
        notify: sql`COALESCE(EXCLUDED.notify, ${waContacts.notify})`,
        updatedAt: new Date(),
      },
    });
}

// ── حفظ الرسائل (من التاريخ أو المباشرة) ────────────────────────────────
export async function saveMessages(userId: string, messages: any[]) {
  const rows: Array<typeof waMessages.$inferInsert> = [];
  const chatTouch = new Map<string, { text: string; at: Date | null }>();

  for (const msg of messages) {
    const jid = msg.key?.remoteJid as string | undefined;
    const msgId = msg.key?.id as string | undefined;
    if (!jid || !msgId) continue;
    if (jid === "status@broadcast") continue;
    const { text, type } = extractText(msg.message);
    const at = tsToDate(msg.messageTimestamp);
    rows.push({
      userId,
      msgId,
      jid,
      fromMe: !!msg.key?.fromMe,
      senderName: msg.pushName ?? null,
      text,
      messageType: type,
      timestamp: at,
    });
    // تتبّع آخر رسالة لكل محادثة
    const prev = chatTouch.get(jid);
    if (!prev || (at && prev.at && at > prev.at) || (at && !prev.at)) {
      chatTouch.set(jid, { text, at });
    }
  }

  if (rows.length > 0) {
    // أدخل على دفعات لتجنّب حدود البارامترات
    for (let i = 0; i < rows.length; i += 500) {
      const batch = rows.slice(i, i + 500);
      await db
        .insert(waMessages)
        .values(batch)
        .onConflictDoNothing({ target: [waMessages.userId, waMessages.msgId] });
    }
  }

  // حدّث جدول المحادثات بآخر رسالة
  for (const [jid, info] of chatTouch) {
    await db
      .insert(waChats)
      .values({
        userId,
        jid,
        isGroup: isGroupJid(jid),
        lastMessageText: info.text,
        lastMessageAt: info.at,
        updatedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: [waChats.userId, waChats.jid],
        set: {
          lastMessageText: sql`CASE WHEN EXCLUDED.last_message_at IS NULL OR ${waChats.lastMessageAt} IS NULL OR EXCLUDED.last_message_at >= ${waChats.lastMessageAt} THEN EXCLUDED.last_message_text ELSE ${waChats.lastMessageText} END`,
          lastMessageAt: sql`GREATEST(EXCLUDED.last_message_at, ${waChats.lastMessageAt})`,
          updatedAt: new Date(),
        },
      });
  }
}

// ── الاستعلامات للأدوات ─────────────────────────────────────────────────

// اسم العرض لمحادثة: اسم المحادثة → اسم جهة الاتصال → الـ notify → الرقم
function displayNumber(jid: string) {
  return jid.split("@")[0] ?? jid;
}

export async function queryRecentChats(
  userId: string,
  limit: number,
  onlyUnread = false
) {
  const where = onlyUnread
    ? and(eq(waChats.userId, userId), sql`${waChats.unreadCount} > 0`)
    : eq(waChats.userId, userId);

  const rows = await db
    .select({
      jid: waChats.jid,
      chatName: waChats.name,
      isGroup: waChats.isGroup,
      unreadCount: waChats.unreadCount,
      lastMessageText: waChats.lastMessageText,
      lastMessageAt: waChats.lastMessageAt,
      contactName: waContacts.name,
      contactNotify: waContacts.notify,
    })
    .from(waChats)
    .leftJoin(
      waContacts,
      and(eq(waContacts.userId, waChats.userId), eq(waContacts.jid, waChats.jid))
    )
    .where(where)
    .orderBy(desc(waChats.lastMessageAt))
    .limit(limit);

  return rows.map((r) => ({
    chat_id: r.jid,
    name:
      r.chatName ||
      r.contactName ||
      r.contactNotify ||
      displayNumber(r.jid),
    is_group: r.isGroup,
    number: r.isGroup ? null : displayNumber(r.jid),
    unread_count: r.unreadCount,
    last_message: r.lastMessageText ?? null,
    last_message_at: r.lastMessageAt?.toISOString() ?? null,
  }));
}

// حلّ معرّف المحادثة من اسم أو رقم أو jid
export async function resolveChatId(
  userId: string,
  query: string
): Promise<string | null> {
  // jid كامل
  if (query.includes("@")) return query;
  // رقم فقط
  const digits = query.replace(/[^0-9]/g, "");
  if (digits.length >= 8 && /^[0-9+\s-]+$/.test(query)) {
    return `${digits}@s.whatsapp.net`;
  }
  // بحث بالاسم في المحادثات وجهات الاتصال
  const pattern = `%${query}%`;
  const chatHit = await db
    .select({ jid: waChats.jid })
    .from(waChats)
    .leftJoin(
      waContacts,
      and(eq(waContacts.userId, waChats.userId), eq(waContacts.jid, waChats.jid))
    )
    .where(
      and(
        eq(waChats.userId, userId),
        or(
          ilike(waChats.name, pattern),
          ilike(waContacts.name, pattern),
          ilike(waContacts.notify, pattern)
        )
      )
    )
    .orderBy(desc(waChats.lastMessageAt))
    .limit(1);
  return chatHit[0]?.jid ?? null;
}

export async function queryChatMessages(
  userId: string,
  jid: string,
  count: number
) {
  const rows = await db
    .select()
    .from(waMessages)
    .where(and(eq(waMessages.userId, userId), eq(waMessages.jid, jid)))
    .orderBy(desc(waMessages.timestamp))
    .limit(count);

  // أعدها بترتيب زمني تصاعدي
  return rows.reverse().map((m) => ({
    id: m.msgId,
    from_me: m.fromMe,
    sender: m.senderName,
    text: m.text,
    type: m.messageType,
    timestamp: m.timestamp?.toISOString() ?? null,
  }));
}
