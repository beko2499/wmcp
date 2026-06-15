// PM2 — إدارة خدمات WMCP الثلاث في الإنتاج
// التشغيل: pm2 start ecosystem.config.cjs && pm2 save
const path = require("path");
const ROOT = "/opt/wmcp";

// يُحمَّل من /opt/wmcp/.env.prod عبر pm2 (env_file غير مدعوم؛ نمرّر env صراحةً)
require("dotenv").config({ path: path.join(ROOT, ".env.prod") });

const common = {
  cwd: ROOT,
  interpreter: "none",
  autorestart: true,
  max_restarts: 10,
  env: { ...process.env, NODE_ENV: "production" },
};

module.exports = {
  apps: [
    {
      ...common,
      name: "wa-service",
      script: "packages/whatsapp-service/node_modules/.bin/tsx",
      args: "packages/whatsapp-service/src/index.ts",
    },
    {
      ...common,
      name: "mcp-server",
      script: "packages/mcp-server/node_modules/.bin/tsx",
      args: "packages/mcp-server/src/index.ts",
    },
    {
      ...common,
      name: "portal",
      cwd: path.join(ROOT, "packages/user-portal"),
      script: "npm",
      args: "run start",
      env: { ...process.env, NODE_ENV: "production" },
    },
  ],
};
