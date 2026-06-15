// اختبار تدفق OAuth 2.1 الكامل + Streamable HTTP — يحاكي claude.ai
import { createHash, randomBytes } from "node:crypto";

const MCP = "http://localhost:3002";
const PORTAL = "http://localhost:3000";
const EMAIL = "test@wmcp.local";
const PASSWORD = "TestPass123!";
const REDIRECT_URI = "http://localhost:9999/callback";

const b64url = (buf) =>
  buf.toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");

function log(step, msg) {
  console.log(`\n[${step}] ${msg}`);
}

// ── 1) Dynamic Client Registration ──────────────────────────────────────
log("1", "تسجيل عميل ديناميكياً (DCR)...");
const regRes = await fetch(`${MCP}/register`, {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({
    client_name: "Test Claude Client",
    redirect_uris: [REDIRECT_URI],
    grant_types: ["authorization_code", "refresh_token"],
    response_types: ["code"],
    token_endpoint_auth_method: "none",
    scope: "whatsapp:read whatsapp:send",
  }),
});
if (!regRes.ok) throw new Error(`DCR failed: ${regRes.status} ${await regRes.text()}`);
const client = await regRes.json();
console.log("    client_id:", client.client_id);

// ── 2) PKCE + /authorize ────────────────────────────────────────────────
log("2", "بدء التفويض مع PKCE...");
const verifier = b64url(randomBytes(32));
const challenge = b64url(createHash("sha256").update(verifier).digest());
const state = b64url(randomBytes(16));

const authUrl = new URL(`${MCP}/authorize`);
authUrl.searchParams.set("client_id", client.client_id);
authUrl.searchParams.set("response_type", "code");
authUrl.searchParams.set("redirect_uri", REDIRECT_URI);
authUrl.searchParams.set("code_challenge", challenge);
authUrl.searchParams.set("code_challenge_method", "S256");
authUrl.searchParams.set("state", state);
authUrl.searchParams.set("scope", "whatsapp:read whatsapp:send");

const authRes = await fetch(authUrl, { redirect: "manual" });
const consentLocation = authRes.headers.get("location");
console.log("    /authorize →", authRes.status, "→", consentLocation);
if (!consentLocation?.includes("/oauth/consent"))
  throw new Error("expected redirect to portal consent");
const reqId = new URL(consentLocation).searchParams.get("req");
console.log("    auth request id:", reqId);

// ── 3) محاكاة المستخدم: تسجيل دخول البوابة + الموافقة ───────────────────
log("3", "تسجيل دخول البوابة والموافقة...");
const jar = new Map();
const setCookies = (res) => {
  const sc = res.headers.getSetCookie?.() ?? [];
  for (const c of sc) {
    const [kv] = c.split(";");
    const [k, v] = kv.split("=");
    jar.set(k.trim(), v);
  }
};
const cookieHeader = () => [...jar].map(([k, v]) => `${k}=${v}`).join("; ");

// CSRF + login
const csrfRes = await fetch(`${PORTAL}/api/auth/csrf`);
setCookies(csrfRes);
const { csrfToken } = await csrfRes.json();
const loginRes = await fetch(`${PORTAL}/api/auth/callback/credentials`, {
  method: "POST",
  headers: {
    "Content-Type": "application/x-www-form-urlencoded",
    Cookie: cookieHeader(),
  },
  body: new URLSearchParams({
    email: EMAIL,
    password: PASSWORD,
    csrfToken,
    callbackUrl: PORTAL,
  }),
  redirect: "manual",
});
setCookies(loginRes);
console.log("    login status:", loginRes.status);

// approve
const decideRes = await fetch(`${PORTAL}/api/oauth/decision`, {
  method: "POST",
  headers: { "Content-Type": "application/json", Cookie: cookieHeader() },
  body: JSON.stringify({ req: reqId, action: "approve" }),
});
if (!decideRes.ok) throw new Error(`approve failed: ${decideRes.status} ${await decideRes.text()}`);
const { redirectTo: completeUrl } = await decideRes.json();
console.log("    approved → complete URL:", completeUrl);

// ── 4) /oauth/complete → كود التفويض ────────────────────────────────────
log("4", "إكمال التفويض واستخراج الكود...");
const completeRes = await fetch(completeUrl, { redirect: "manual" });
const clientRedirect = completeRes.headers.get("location");
console.log("    complete →", completeRes.status, "→", clientRedirect);
const code = new URL(clientRedirect).searchParams.get("code");
const returnedState = new URL(clientRedirect).searchParams.get("state");
if (returnedState !== state) throw new Error("state mismatch (CSRF risk)");
console.log("    authorization code:", code?.slice(0, 16) + "...");

// ── 5) /token — تبديل الكود بتوكن ───────────────────────────────────────
log("5", "تبديل الكود بتوكن الوصول...");
const tokenRes = await fetch(`${MCP}/token`, {
  method: "POST",
  headers: { "Content-Type": "application/x-www-form-urlencoded" },
  body: new URLSearchParams({
    grant_type: "authorization_code",
    code,
    redirect_uri: REDIRECT_URI,
    client_id: client.client_id,
    code_verifier: verifier,
  }),
});
if (!tokenRes.ok) throw new Error(`token failed: ${tokenRes.status} ${await tokenRes.text()}`);
const tokens = await tokenRes.json();
console.log("    access_token:", tokens.access_token.slice(0, 16) + "...");
console.log("    refresh_token:", tokens.refresh_token ? "issued" : "none");
console.log("    expires_in:", tokens.expires_in);

// ── 6) /mcp — استخدام التوكن (initialize → tools/list → call tool) ───────
log("6", "الاتصال بـ /mcp واستدعاء الأدوات...");
const access = tokens.access_token;

async function rpc(body, sessionId) {
  const headers = {
    "Content-Type": "application/json",
    Accept: "application/json, text/event-stream",
    Authorization: `Bearer ${access}`,
  };
  if (sessionId) headers["mcp-session-id"] = sessionId;
  const res = await fetch(`${MCP}/mcp`, {
    method: "POST",
    headers,
    body: JSON.stringify(body),
  });
  const sid = res.headers.get("mcp-session-id") ?? sessionId;
  const text = await res.text();
  // قد يكون الرد SSE — نستخرج JSON
  let json = null;
  const dataLine = text.split("\n").find((l) => l.startsWith("data:"));
  if (dataLine) json = JSON.parse(dataLine.slice(5).trim());
  else if (text.trim().startsWith("{")) json = JSON.parse(text);
  return { status: res.status, sid, json, raw: text };
}

const init = await rpc({
  jsonrpc: "2.0",
  id: 1,
  method: "initialize",
  params: {
    protocolVersion: "2024-11-05",
    capabilities: {},
    clientInfo: { name: "oauth-test", version: "1.0.0" },
  },
});
console.log("    initialize:", init.status, "session:", init.sid?.slice(0, 8));
if (!init.sid) throw new Error("no session id from initialize");

// initialized notification
await rpc({ jsonrpc: "2.0", method: "notifications/initialized" }, init.sid);

const list = await rpc({ jsonrpc: "2.0", id: 2, method: "tools/list" }, init.sid);
console.log("    tools/list:", list.json?.result?.tools?.map((t) => t.name).join(", "));

const call = await rpc(
  {
    jsonrpc: "2.0",
    id: 3,
    method: "tools/call",
    params: { name: "check_whatsapp_status", arguments: {} },
  },
  init.sid
);
console.log("    check_whatsapp_status:", JSON.stringify(call.json?.result?.content));

console.log("\n✅ تدفق OAuth + MCP كامل نجح من الطرف إلى الطرف!");
process.exit(0);
