import { randomUUID, randomBytes } from "node:crypto";
import { db, oauthClients } from "@wmcp/db";
import { eq } from "drizzle-orm";
import type { OAuthRegisteredClientsStore } from "@modelcontextprotocol/sdk/server/auth/clients.js";
import type { OAuthClientInformationFull } from "@modelcontextprotocol/sdk/shared/auth.js";

// تخزين عملاء OAuth المسجّلين ديناميكياً (مثل claude.ai) في PostgreSQL
export const clientsStore: OAuthRegisteredClientsStore = {
  async getClient(clientId: string): Promise<OAuthClientInformationFull | undefined> {
    const row = await db.query.oauthClients.findFirst({
      where: eq(oauthClients.clientId, clientId),
    });
    if (!row) return undefined;

    return {
      client_id: row.clientId,
      client_secret: row.clientSecret ?? undefined,
      client_name: row.clientName ?? undefined,
      redirect_uris: row.redirectUris,
      grant_types: row.grantTypes,
      scope: row.scope ?? undefined,
      token_endpoint_auth_method: row.tokenEndpointAuthMethod ?? "none",
    } as OAuthClientInformationFull;
  },

  async registerClient(
    client: Omit<OAuthClientInformationFull, "client_id" | "client_id_issued_at">
  ): Promise<OAuthClientInformationFull> {
    const clientId = randomUUID();
    // public client (PKCE) إذا لم تُطلب طريقة مصادقة سرّية
    const isPublic =
      !client.token_endpoint_auth_method ||
      client.token_endpoint_auth_method === "none";
    const clientSecret = isPublic ? null : randomBytes(32).toString("hex");

    await db.insert(oauthClients).values({
      clientId,
      clientSecret,
      clientName: client.client_name ?? null,
      redirectUris: client.redirect_uris ?? [],
      grantTypes: client.grant_types ?? ["authorization_code", "refresh_token"],
      scope: client.scope ?? null,
      tokenEndpointAuthMethod: client.token_endpoint_auth_method ?? "none",
    });

    return {
      ...client,
      client_id: clientId,
      client_id_issued_at: Math.floor(Date.now() / 1000),
      ...(clientSecret ? { client_secret: clientSecret } : {}),
    } as OAuthClientInformationFull;
  },
};
