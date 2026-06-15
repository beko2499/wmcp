// عميل MCP اختباري — يتصل بالخادم ويسرد الأدوات ويستدعي check_whatsapp_status
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { SSEClientTransport } from "@modelcontextprotocol/sdk/client/sse.js";

const TOKEN = process.env.TEST_TOKEN;
const SERVER_URL = "http://localhost:3002/sse";

const transport = new SSEClientTransport(new URL(SERVER_URL), {
  requestInit: {
    headers: { Authorization: `Bearer ${TOKEN}` },
  },
  eventSourceInit: {
    fetch: (u, init) =>
      fetch(u, {
        ...init,
        headers: { ...init?.headers, Authorization: `Bearer ${TOKEN}` },
      }),
  },
});

const client = new Client(
  { name: "wmcp-test-client", version: "1.0.0" },
  { capabilities: {} }
);

await client.connect(transport);
console.log("✓ Connected to MCP server\n");

const tools = await client.listTools();
console.log("=== Available Tools ===");
for (const t of tools.tools) {
  console.log(`  • ${t.name} — ${t.description}`);
}

console.log("\n=== Calling check_whatsapp_status ===");
const result = await client.callTool({
  name: "check_whatsapp_status",
  arguments: {},
});
console.log("Result:", JSON.stringify(result.content, null, 2));

await client.close();
process.exit(0);
