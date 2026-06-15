import "dotenv/config";
import Fastify from "fastify";
import { registerRoutes } from "./routes";
import { reconnectAllSessions } from "./session-manager";

const PORT = parseInt(process.env["WA_SERVICE_PORT"] ?? "3001", 10);

async function main() {
  const app = Fastify({ logger: true });
  await registerRoutes(app);
  await app.listen({ port: PORT, host: "0.0.0.0" });
  console.log(`WhatsApp service listening on port ${PORT}`);

  // أعد الاتصال بالجلسات المتصلة سابقاً (بعد بدء الخادم بقليل)
  setTimeout(() => {
    reconnectAllSessions().catch((err) =>
      console.error("reconnectAllSessions error:", err)
    );
  }, 2000);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
