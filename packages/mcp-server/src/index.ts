import "dotenv/config";
import { randomUUID } from "node:crypto";
import express, { type Request, type Response } from "express";
import cors from "cors";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { isInitializeRequest } from "@modelcontextprotocol/sdk/types.js";
import { mcpAuthRouter } from "@modelcontextprotocol/sdk/server/auth/router.js";
import { requireBearerAuth } from "@modelcontextprotocol/sdk/server/auth/middleware/bearerAuth.js";
import { config, SCOPES } from "./config.js";
import { WmcpOAuthProvider, completeAuthorization } from "./oauth/provider.js";
import { registerTools } from "./mcp-tools.js";
import { waClient } from "./wa-client.js";

const provider = new WmcpOAuthProvider();
const issuerUrl = new URL(config.issuerUrl);

const app = express();

app.use(
  cors({
    origin: true,
    exposedHeaders: ["WWW-Authenticate", "mcp-session-id"],
  })
);

// ── OAuth 2.1 endpoints (authorize, token, register, revoke, metadata) ──
// يركّب: /.well-known/oauth-authorization-server, /.well-known/oauth-protected-resource,
//        /authorize, /token, /register, /revoke
app.use(
  mcpAuthRouter({
    provider,
    issuerUrl,
    baseUrl: issuerUrl,
    scopesSupported: [...SCOPES],
    resourceName: "WMCP WhatsApp",
  })
);

// ── /oauth/complete — تُستدعى بعد موافقة المستخدم في البوابة ─────────────
app.get("/oauth/complete", async (req, res) => {
  const reqId = req.query["req"];
  if (typeof reqId !== "string") {
    return res.status(400).send("missing req");
  }
  try {
    const { redirectTo } = await completeAuthorization(reqId);
    return res.redirect(redirectTo);
  } catch (err) {
    return res.status(400).send(`authorization failed: ${String(err)}`);
  }
});

// ── /mcp — نقطة MCP الرسمية (Streamable HTTP) محمية بـ Bearer token ──────
const bearerAuth = requireBearerAuth({
  verifier: provider,
  resourceMetadataUrl: new URL(
    "/.well-known/oauth-protected-resource",
    issuerUrl
  ).href,
});

// جلسات MCP النشطة (stateful) مفهرسة بـ mcp-session-id
const transports = new Map<string, StreamableHTTPServerTransport>();

app.post("/mcp", bearerAuth, express.json(), async (req: Request, res: Response) => {
  const sessionId = req.headers["mcp-session-id"] as string | undefined;
  let transport = sessionId ? transports.get(sessionId) : undefined;

  if (!transport) {
    // جلسة جديدة تبدأ بطلب initialize فقط
    if (sessionId || !isInitializeRequest(req.body)) {
      return res.status(400).json({
        jsonrpc: "2.0",
        error: { code: -32000, message: "Bad Request: no valid session ID" },
        id: null,
      });
    }

    transport = new StreamableHTTPServerTransport({
      sessionIdGenerator: () => randomUUID(),
      onsessioninitialized: (sid) => {
        transports.set(sid, transport!);
      },
    });
    transport.onclose = () => {
      if (transport!.sessionId) transports.delete(transport!.sessionId);
    };

    const server = new McpServer({ name: "wmcp-whatsapp", version: "2.0.0" });
    registerTools(server);
    await server.connect(transport);
  }

  await transport.handleRequest(req, res, req.body);
});

// GET (تدفق SSE) و DELETE (إنهاء الجلسة) — يحتاجان session id صالح
async function handleSessionRequest(req: Request, res: Response) {
  const sessionId = req.headers["mcp-session-id"] as string | undefined;
  const transport = sessionId ? transports.get(sessionId) : undefined;
  if (!transport) {
    return res.status(400).send("Invalid or missing session ID");
  }
  await transport.handleRequest(req, res);
}

app.get("/mcp", bearerAuth, handleSessionRequest);
app.delete("/mcp", bearerAuth, handleSessionRequest);

// ── GET /job/:id — حالة مهمة الإرسال الجماعي (عام، للويدجة والبوابة) ──
app.get("/job/:id", async (req: Request, res: Response) => {
  try {
    const job = await waClient.getJob(req.params.id);
    res.json(job);
  } catch (err) {
    const msg = String(err);
    res.status(msg.includes("not found") ? 404 : 502).json({ error: msg });
  }
});

app.get("/health", (_req, res) => res.json({ ok: true }));

app.listen(config.port, () => {
  console.log(`MCP Server (OAuth + Streamable HTTP) listening on port ${config.port}`);
  console.log(`  Issuer: ${config.issuerUrl}`);
  console.log(`  MCP endpoint: ${config.issuerUrl}/mcp`);
});
