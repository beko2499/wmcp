import {
  pgTable,
  uuid,
  varchar,
  text,
  timestamp,
  boolean,
  pgEnum,
  jsonb,
  primaryKey,
  integer,
} from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";

export const sessionStatusEnum = pgEnum("session_status", [
  "connected",
  "disconnected",
  "pending_qr",
]);

export const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  email: varchar("email", { length: 255 }).notNull().unique(),
  passwordHash: varchar("password_hash", { length: 255 }).notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const usersRelations = relations(users, ({ one, many }) => ({
  whatsappSession: one(whatsappSessions, {
    fields: [users.id],
    references: [whatsappSessions.userId],
  }),
  apiTokens: many(apiTokens),
  toolCallLogs: many(toolCallLogs),
}));

export const whatsappSessions = pgTable("whatsapp_sessions", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id")
    .notNull()
    .unique()
    .references(() => users.id, { onDelete: "cascade" }),
  status: sessionStatusEnum("status").notNull().default("disconnected"),
  phoneNumber: varchar("phone_number", { length: 30 }),
  lastActiveAt: timestamp("last_active_at"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const whatsappSessionsRelations = relations(whatsappSessions, ({ one }) => ({
  user: one(users, {
    fields: [whatsappSessions.userId],
    references: [users.id],
  }),
}));

export const apiTokens = pgTable("api_tokens", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  tokenHash: varchar("token_hash", { length: 255 }).notNull().unique(),
  name: varchar("name", { length: 100 }).notNull(),
  revoked: boolean("revoked").notNull().default(false),
  expiresAt: timestamp("expires_at"),
  lastUsedAt: timestamp("last_used_at"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const apiTokensRelations = relations(apiTokens, ({ one }) => ({
  user: one(users, {
    fields: [apiTokens.userId],
    references: [users.id],
  }),
}));

export const toolCallLogs = pgTable("tool_call_logs", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  toolName: varchar("tool_name", { length: 100 }).notNull(),
  success: boolean("success").notNull(),
  errorMessage: text("error_message"),
  calledAt: timestamp("called_at").notNull().defaultNow(),
});

export const toolCallLogsRelations = relations(toolCallLogs, ({ one }) => ({
  user: one(users, {
    fields: [toolCallLogs.userId],
    references: [users.id],
  }),
}));

// ─────────────────────────────────────────────────────────────────────
// WhatsApp data cache — persisted chats/contacts/messages (survives restart)
// ─────────────────────────────────────────────────────────────────────

export const waChats = pgTable(
  "wa_chats",
  {
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    jid: varchar("jid", { length: 100 }).notNull(),
    name: varchar("name", { length: 255 }), // group subject or saved contact name
    isGroup: boolean("is_group").notNull().default(false),
    unreadCount: integer("unread_count").notNull().default(0),
    lastMessageText: text("last_message_text"),
    lastMessageAt: timestamp("last_message_at"),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (t) => ({ pk: primaryKey({ columns: [t.userId, t.jid] }) })
);

export const waContacts = pgTable(
  "wa_contacts",
  {
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    jid: varchar("jid", { length: 100 }).notNull(),
    name: varchar("name", { length: 255 }), // saved name
    notify: varchar("notify", { length: 255 }), // push name
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (t) => ({ pk: primaryKey({ columns: [t.userId, t.jid] }) })
);

export const waMessages = pgTable(
  "wa_messages",
  {
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    msgId: varchar("msg_id", { length: 100 }).notNull(),
    jid: varchar("jid", { length: 100 }).notNull(),
    fromMe: boolean("from_me").notNull().default(false),
    senderName: varchar("sender_name", { length: 255 }),
    text: text("text"),
    messageType: varchar("message_type", { length: 30 }),
    timestamp: timestamp("timestamp"),
  },
  (t) => ({ pk: primaryKey({ columns: [t.userId, t.msgId] }) })
);

// ─────────────────────────────────────────────────────────────────────
// OAuth 2.1 tables — for official Remote MCP (claude.ai web + desktop)
// ─────────────────────────────────────────────────────────────────────

// Dynamically registered OAuth clients (RFC 7591) — e.g. claude.ai
export const oauthClients = pgTable("oauth_clients", {
  clientId: varchar("client_id", { length: 255 }).primaryKey(),
  clientSecret: varchar("client_secret", { length: 255 }), // null = public client (PKCE)
  clientName: varchar("client_name", { length: 255 }),
  redirectUris: jsonb("redirect_uris").$type<string[]>().notNull(),
  grantTypes: jsonb("grant_types").$type<string[]>().notNull(),
  scope: text("scope"),
  tokenEndpointAuthMethod: varchar("token_endpoint_auth_method", { length: 50 }),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// Pending authorization requests — bridges mcp-server (AS) and portal (login/consent)
export const oauthAuthRequests = pgTable("oauth_auth_requests", {
  id: uuid("id").primaryKey().defaultRandom(),
  clientId: varchar("client_id", { length: 255 }).notNull(),
  redirectUri: text("redirect_uri").notNull(),
  codeChallenge: varchar("code_challenge", { length: 255 }).notNull(),
  codeChallengeMethod: varchar("code_challenge_method", { length: 10 }).notNull(),
  state: text("state"),
  scopes: jsonb("scopes").$type<string[]>(),
  resource: text("resource"),
  userId: uuid("user_id").references(() => users.id, { onDelete: "cascade" }),
  approved: boolean("approved").notNull().default(false),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  expiresAt: timestamp("expires_at").notNull(),
});

// Issued authorization codes (short-lived, single-use)
export const oauthCodes = pgTable("oauth_codes", {
  code: varchar("code", { length: 255 }).primaryKey(),
  clientId: varchar("client_id", { length: 255 }).notNull(),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  codeChallenge: varchar("code_challenge", { length: 255 }).notNull(),
  redirectUri: text("redirect_uri").notNull(),
  resource: text("resource"),
  scopes: jsonb("scopes").$type<string[]>(),
  used: boolean("used").notNull().default(false),
  expiresAt: timestamp("expires_at").notNull(),
});

// Issued access & refresh tokens
export const oauthTokens = pgTable("oauth_tokens", {
  id: uuid("id").primaryKey().defaultRandom(),
  accessTokenHash: varchar("access_token_hash", { length: 255 }).notNull().unique(),
  refreshTokenHash: varchar("refresh_token_hash", { length: 255 }).unique(),
  clientId: varchar("client_id", { length: 255 }).notNull(),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  scopes: jsonb("scopes").$type<string[]>(),
  resource: text("resource"),
  revoked: boolean("revoked").notNull().default(false),
  accessExpiresAt: timestamp("access_expires_at").notNull(),
  refreshExpiresAt: timestamp("refresh_expires_at"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});
