import "dotenv/config";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { resolveUserFromToken } from "./auth";
import { registerTools } from "./mcp-tools";

async function main() {
  const token = process.env.WMCP_API_TOKEN;
  
  if (!token) {
    console.error("Error: WMCP_API_TOKEN environment variable is required.");
    process.exit(1);
  }

  const userId = await resolveUserFromToken(token);
  if (!userId) {
    console.error("Error: Invalid or expired token. Please check your WMCP_API_TOKEN.");
    process.exit(1);
  }

  const server = new McpServer({
    name: "wmcp-whatsapp-local",
    version: "1.0.0",
  });

  registerTools(server, userId);

  const transport = new StdioServerTransport();
  await server.connect(transport);
}

main().catch((err) => {
  console.error("Fatal error running stdio server:", err);
  process.exit(1);
});
