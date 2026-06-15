#!/usr/bin/env bash
# تشغيل جميع خدمات WMCP محلياً
# الاستخدام: bash start-all.sh

export DATABASE_URL="postgresql://postgres:Abbllssr4488%40@localhost:5432/wmcp_db"
export REDIS_URL="redis://localhost:6379"
export SESSION_ENCRYPTION_KEY="dev_enc_key_32chars_abcdefghijkl"
export INTERNAL_SERVICE_SECRET="dev_internal_secret_change_in_prod"
export NEXTAUTH_SECRET="dev_nextauth_secret_change_in_prod"
export NEXTAUTH_URL="http://localhost:3000"
export AUTH_DIR="C:/wmcp-auth"
export WA_SERVICE_URL="http://localhost:3001"
export WA_SERVICE_PORT="3001"
export MCP_SERVER_PORT="3002"
export NEXT_PUBLIC_MCP_URL="http://localhost:3002/sse"

ROOT="$(cd "$(dirname "$0")" && pwd)"

echo "Starting WhatsApp Service (3001)..."
(cd "$ROOT/packages/whatsapp-service" && node_modules/.bin/tsx src/index.ts > /tmp/wa-service.log 2>&1) &

echo "Starting MCP Server (3002)..."
(cd "$ROOT/packages/mcp-server" && node_modules/.bin/tsx src/index.ts > /tmp/mcp-server.log 2>&1) &

echo "Starting User Portal (3000)..."
(cd "$ROOT/packages/user-portal" && npm run dev > /tmp/portal.log 2>&1) &

wait
