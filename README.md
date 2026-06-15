<p align="center">
  <h1 align="center">⚡ WMCP — WhatsApp MCP Platform</h1>
  <p align="center">
    <strong>Bridge WhatsApp to AI — Securely, via Model Context Protocol</strong>
  </p>
  <p align="center">
    <a href="https://whats-mcp.xyz">🌐 Live Demo</a> · 
    <a href="https://app.whats-mcp.xyz">📱 User Portal</a> · 
    <a href="https://mcp.whats-mcp.xyz">🔌 MCP Endpoint</a>
  </p>
</p>

---

## 📖 Overview

**WMCP** is a production-grade platform that turns your WhatsApp account into a secure **MCP (Model Context Protocol)** server. It enables AI assistants like **Claude**, **ChatGPT**, **Gemini**, and automation tools like **n8n** and **LangGraph** to read, send, and manage WhatsApp messages — all through Anthropic's open MCP standard, secured with **OAuth 2.1 + PKCE**.

> 🔐 Your AI assistant never sees your WhatsApp credentials — the entire flow is protected by OAuth 2.1 with PKCE (S256), AES-256-GCM session encryption, and internal service secrets.

---

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────────────────────┐
│                         WMCP Monorepo (pnpm)                        │
├─────────────┬───────────────┬────────────────┬──────────────────────┤
│  @wmcp/db   │ @wmcp/mcp-    │ @wmcp/user-    │ @wmcp/whatsapp-     │
│  (shared)   │  server       │  portal        │  service             │
│  Drizzle    │  :3002        │  :3000         │  :3001               │
│  11 Tables  │  MCP + OAuth  │  Next.js 14    │  Fastify + Baileys   │
└──────┬──────┴──────┬────────┴───────┬────────┴──────────┬───────────┘
       │             │                │                   │
       └─────────────┴────────┬───────┴───────────────────┘
                              │
                  ┌───────────┴───────────┐
                  │    PostgreSQL 16      │
                  │    Redis 7            │
                  └───────────────────────┘
```

### Data Flow

```
AI Client (Claude/ChatGPT)
    │
    ├── OAuth 2.1 + PKCE (S256) ──→ MCP Server ──→ User Portal (consent)
    │
    └── Streamable HTTP / stdio ──→ MCP Server ──→ WhatsApp Service ──→ WhatsApp Web
                                        │
                                   Internal Secret
```

---

## ✨ Key Features

### 🤖 MCP Server (5 Tools)
| Tool | Description |
|------|-------------|
| `check_whatsapp_status` | Check WhatsApp connection status |
| `send_whatsapp_message` | Send a text message to any contact |
| `get_recent_chats` | Fetch recent conversations with unread counts |
| `get_chat_history` | Retrieve message history by name, phone, or JID |
| `send_whatsapp_bulk` | Bulk send with human-pacing + live progress widget |

### 📱 WhatsApp Engine
- **Multi-session management** with QR code authentication
- **Human behavior simulation** — typing delays, periodic breaks, presence management (anti-ban)
- **Smart chat resolution** — find chats by name, phone number, or JID (fuzzy search)
- **Bulk messaging** with Redis-backed job tracking and auto-stop on throttling
- **Full message persistence** — all chats, contacts, and messages stored in PostgreSQL

### 🌐 User Portal (Arabic RTL)
- **WebGL shader backgrounds** — animated GLSL neon effects via Three.js
- **Glassmorphism design** with dark theme and neon gradients
- **Dashboard** — WhatsApp status, QR scanning, MCP URL, activity log
- **API token management** — create, list, and revoke tokens
- **OAuth consent screen** — approve/deny AI client access
- **Full documentation** with step-by-step setup guide

### 🔒 Security (13 Layers)
- OAuth 2.1 with PKCE (S256) — full specification implementation
- OAuth Dynamic Client Registration (RFC 7591)
- AES-256-GCM encryption for WhatsApp session credentials
- SHA-256 token hashing (API + OAuth tokens never stored in plaintext)
- bcrypt (cost 12) for user passwords
- Internal service secret between microservices
- JWT sessions via NextAuth
- Single-use authorization codes
- Token expiration (Access: 1h, Refresh: 30d)
- Token revocation support
- Redis TTL for idle sessions (30 min)
- CORS with properly exposed headers
- Auto HTTPS via Caddy + Let's Encrypt

---

## 🛠️ Tech Stack

| Layer | Technologies |
|-------|-------------|
| **Runtime** | Node.js 20, TypeScript 5.4, pnpm 9 (Monorepo) |
| **WhatsApp** | Baileys 6.7.5 (WhatsApp Web Protocol) |
| **MCP** | @modelcontextprotocol/sdk 1.29 (Streamable HTTP + stdio) |
| **Backend** | Fastify 4 (WA Service), Express 4 (MCP Server) |
| **Frontend** | Next.js 14, React 18, NextAuth 4, Three.js, Tailwind CSS 3 |
| **Database** | PostgreSQL 16, Drizzle ORM, Redis 7 (ioredis) |
| **Auth** | OAuth 2.1 + PKCE, JWT, bcrypt, AES-256-GCM |
| **DevOps** | Docker Compose, PM2, Caddy, Hetzner Cloud (ARM64) |
| **Logging** | Pino (structured JSON) |
| **Validation** | Zod |

---

## 📁 Project Structure

```
wmcp/
├── packages/
│   ├── db/                     # Shared database layer
│   │   ├── src/
│   │   │   ├── schema.ts       # 11 tables (Drizzle ORM)
│   │   │   ├── client.ts       # PostgreSQL connection
│   │   │   └── index.ts        # Re-exports
│   │   └── drizzle.config.ts   # Migration config
│   │
│   ├── whatsapp-service/       # WhatsApp integration engine
│   │   └── src/
│   │       ├── server.ts       # Fastify server + routes
│   │       ├── session-manager.ts  # Baileys sessions + anti-ban
│   │       ├── wa-store.ts     # Message/chat persistence
│   │       ├── bulk.ts         # Bulk messaging + Redis jobs
│   │       ├── crypto.ts       # AES-256-GCM encryption
│   │       └── redis.ts        # Redis client
│   │
│   ├── mcp-server/             # MCP Protocol server
│   │   └── src/
│   │       ├── server.ts       # MCP tools + Streamable HTTP
│   │       ├── stdio-server.ts # Local stdio transport
│   │       ├── wa-client.ts    # WhatsApp service proxy
│   │       ├── bulk-widget.ts  # Live progress HTML widget
│   │       └── oauth/          # OAuth 2.1 implementation
│   │           ├── provider.ts # Full OAuth server provider
│   │           └── clients-store.ts  # Dynamic client registration
│   │
│   └── user-portal/            # Next.js web application
│       ├── app/                # App Router pages
│       │   ├── page.tsx        # Landing page
│       │   ├── login/          # Auth pages
│       │   ├── dashboard/      # Main dashboard
│       │   ├── tokens/         # API token management
│       │   ├── setup/          # Setup guide
│       │   ├── docs/           # Documentation
│       │   └── oauth/          # Consent screen
│       ├── components/         # Reusable components
│       └── lib/                # Utilities & config
│
├── deploy/                     # Production config
│   ├── ecosystem.config.cjs    # PM2 configuration
│   ├── Caddyfile              # Reverse proxy config
│   └── .env.prod              # Production environment
│
├── docker-compose.yml          # Development stack
├── pnpm-workspace.yaml         # Monorepo config
├── start-all.sh               # Deployment script
└── .env.example               # Environment template
```

---

## 🚀 Quick Start

### Prerequisites
- Node.js 20+
- pnpm 9+
- Docker & Docker Compose (for PostgreSQL & Redis)

### 1. Clone & Install
```bash
git clone https://github.com/beko2499/wmcp.git
cd wmcp
pnpm install
```

### 2. Configure Environment
```bash
cp .env.example .env
# Edit .env with your secrets
```

### 3. Start Infrastructure
```bash
docker-compose up -d  # PostgreSQL + Redis
```

### 4. Setup Database
```bash
pnpm db:generate
pnpm db:push
```

### 5. Run Development
```bash
pnpm dev  # Starts all 3 services in parallel
```

| Service | URL |
|---------|-----|
| User Portal | http://localhost:3000 |
| WhatsApp Service | http://localhost:3001 |
| MCP Server | http://localhost:3002 |

---

## 🌍 Production Deployment

### Using Docker Compose
```bash
docker-compose -f docker-compose.yml up -d
```

### Using PM2 + Caddy (Recommended)
```bash
# Build all packages
pnpm build

# Start with PM2
pm2 start deploy/ecosystem.config.cjs

# Configure Caddy
sudo cp deploy/Caddyfile /etc/caddy/Caddyfile
sudo systemctl reload caddy
```

See [DEPLOY.md](./DEPLOY.md) for detailed production deployment guide.

---

## 🔌 Connecting AI Clients

### Claude Desktop (Local — stdio)
Add to `claude_desktop_config.json`:
```json
{
  "mcpServers": {
    "whatsapp": {
      "command": "node",
      "args": ["packages/mcp-server/dist/stdio-server.js"],
      "env": {
        "WMCP_API_TOKEN": "your-api-token"
      }
    }
  }
}
```

### Claude.ai / Remote MCP (OAuth)
Use the MCP endpoint URL: `https://mcp.whats-mcp.xyz/mcp`

The OAuth 2.1 flow will handle authentication automatically.

---

## 🗃️ Database Schema

**11 tables** across 3 domains:

### User Management
- `users` — User accounts with hashed passwords
- `api_tokens` — SHA-256 hashed API tokens
- `tool_call_logs` — MCP tool usage audit trail

### WhatsApp Data
- `whatsapp_sessions` — Connection state per user (1:1)
- `wa_chats` — Synced chat list with unread counts
- `wa_contacts` — Contact directory
- `wa_messages` — Full message history

### OAuth 2.1
- `oauth_clients` — Registered OAuth clients (RFC 7591)
- `oauth_auth_requests` — Pending authorization requests
- `oauth_codes` — Single-use authorization codes
- `oauth_tokens` — Access & refresh token pairs

---

## 📄 License

This project is proprietary. All rights reserved.

---

## 👤 Author

**Abubkr Abbas Elkhider Mohammed**  
Full-Stack, Mobile & AI Agent Developer  
📧 abubkrabbas2@gmail.com  
🌍 United Arab Emirates

---

<p align="center">
  <sub>Built with ❤️ using MCP, Baileys, Next.js, and a lot of TypeScript</sub>
</p>
