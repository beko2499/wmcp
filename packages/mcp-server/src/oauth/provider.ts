import { randomBytes, createHash } from "node:crypto";
import type { Response } from "express";
import { eq, and } from "drizzle-orm";
import {
  db,
  oauthAuthRequests,
  oauthCodes,
  oauthTokens,
} from "@wmcp/db";
import type {
  OAuthServerProvider,
  AuthorizationParams,
} from "@modelcontextprotocol/sdk/server/auth/provider.js";
import type { AuthInfo } from "@modelcontextprotocol/sdk/server/auth/types.js";
import type {
  OAuthClientInformationFull,
  OAuthTokens,
  OAuthTokenRevocationRequest,
} from "@modelcontextprotocol/sdk/shared/auth.js";
import { config } from "../config.js";
import { clientsStore } from "./clients-store.js";

function sha256(value: string): string {
  return createHash("sha256").update(value).digest("hex");
}

function randomToken(): string {
  return randomBytes(32).toString("hex");
}

export class WmcpOAuthProvider implements OAuthServerProvider {
  get clientsStore() {
    return clientsStore;
  }

  // 1) بداية التفويض: نخزّن الطلب ونحوّل المستخدم لصفحة الموافقة في البوابة
  async authorize(
    client: OAuthClientInformationFull,
    params: AuthorizationParams,
    res: Response
  ): Promise<void> {
    const [row] = await db
      .insert(oauthAuthRequests)
      .values({
        clientId: client.client_id,
        redirectUri: params.redirectUri,
        codeChallenge: params.codeChallenge,
        codeChallengeMethod: "S256",
        state: params.state ?? null,
        scopes: params.scopes ?? [],
        resource: params.resource?.href ?? null,
        expiresAt: new Date(Date.now() + config.authRequestTtlMs),
      })
      .returning({ id: oauthAuthRequests.id });

    const consentUrl = new URL("/oauth/consent", config.portalUrl);
    consentUrl.searchParams.set("req", row!.id);
    res.redirect(consentUrl.href);
  }

  // 2) التحقق من PKCE: SDK يستدعيها ليقارن code_verifier بالتحدّي المخزّن
  async challengeForAuthorizationCode(
    _client: OAuthClientInformationFull,
    authorizationCode: string
  ): Promise<string> {
    const row = await db.query.oauthCodes.findFirst({
      where: eq(oauthCodes.code, authorizationCode),
    });
    if (!row) throw new Error("invalid authorization code");
    return row.codeChallenge;
  }

  // 3) تبديل الكود بتوكنات الوصول والتجديد
  async exchangeAuthorizationCode(
    client: OAuthClientInformationFull,
    authorizationCode: string,
    _codeVerifier?: string,
    redirectUri?: string,
    resource?: URL
  ): Promise<OAuthTokens> {
    const row = await db.query.oauthCodes.findFirst({
      where: eq(oauthCodes.code, authorizationCode),
    });
    if (!row) throw new Error("invalid authorization code");
    if (row.used) throw new Error("authorization code already used");
    if (row.expiresAt < new Date()) throw new Error("authorization code expired");
    if (row.clientId !== client.client_id) throw new Error("client mismatch");
    if (redirectUri && row.redirectUri !== redirectUri)
      throw new Error("redirect_uri mismatch");

    // إبطال الكود (استخدام واحد)
    await db
      .update(oauthCodes)
      .set({ used: true })
      .where(eq(oauthCodes.code, authorizationCode));

    return this.issueTokens(
      client.client_id,
      row.userId,
      row.scopes ?? [],
      resource?.href ?? row.resource ?? null
    );
  }

  // 4) تدوير توكن التجديد
  async exchangeRefreshToken(
    client: OAuthClientInformationFull,
    refreshToken: string,
    scopes?: string[],
    resource?: URL
  ): Promise<OAuthTokens> {
    const row = await db.query.oauthTokens.findFirst({
      where: eq(oauthTokens.refreshTokenHash, sha256(refreshToken)),
    });
    if (!row || row.revoked) throw new Error("invalid refresh token");
    if (row.refreshExpiresAt && row.refreshExpiresAt < new Date())
      throw new Error("refresh token expired");
    if (row.clientId !== client.client_id) throw new Error("client mismatch");

    // إبطال التوكن القديم وإصدار جديد
    await db
      .update(oauthTokens)
      .set({ revoked: true })
      .where(eq(oauthTokens.id, row.id));

    return this.issueTokens(
      client.client_id,
      row.userId,
      scopes ?? row.scopes ?? [],
      resource?.href ?? row.resource ?? null
    );
  }

  // 5) التحقق من توكن الوصول (يُستدعى عند كل طلب MCP)
  async verifyAccessToken(token: string): Promise<AuthInfo> {
    const row = await db.query.oauthTokens.findFirst({
      where: eq(oauthTokens.accessTokenHash, sha256(token)),
    });
    if (!row || row.revoked) throw new Error("invalid access token");
    if (row.accessExpiresAt < new Date()) throw new Error("access token expired");

    return {
      token,
      clientId: row.clientId,
      scopes: row.scopes ?? [],
      expiresAt: Math.floor(row.accessExpiresAt.getTime() / 1000),
      ...(row.resource ? { resource: new URL(row.resource) } : {}),
      // userId يُمرَّر للأدوات عبر extra
      extra: { userId: row.userId },
    };
  }

  // 6) إلغاء توكن (وصول أو تجديد)
  async revokeToken(
    _client: OAuthClientInformationFull,
    request: OAuthTokenRevocationRequest
  ): Promise<void> {
    const hash = sha256(request.token);
    await db
      .update(oauthTokens)
      .set({ revoked: true })
      .where(
        request.token_type_hint === "refresh_token"
          ? eq(oauthTokens.refreshTokenHash, hash)
          : eq(oauthTokens.accessTokenHash, hash)
      );
  }

  // إصدار زوج توكنات وتخزينه (hash فقط)
  private async issueTokens(
    clientId: string,
    userId: string,
    scopes: string[],
    resource: string | null
  ): Promise<OAuthTokens> {
    const accessToken = randomToken();
    const refreshToken = randomToken();
    const now = Date.now();

    await db.insert(oauthTokens).values({
      accessTokenHash: sha256(accessToken),
      refreshTokenHash: sha256(refreshToken),
      clientId,
      userId,
      scopes,
      resource,
      accessExpiresAt: new Date(now + config.accessTokenTtlMs),
      refreshExpiresAt: new Date(now + config.refreshTokenTtlMs),
    });

    return {
      access_token: accessToken,
      token_type: "Bearer",
      expires_in: Math.floor(config.accessTokenTtlMs / 1000),
      refresh_token: refreshToken,
      scope: scopes.join(" "),
    };
  }
}

// يُستدعى من مسار /oauth/complete بعد موافقة المستخدم في البوابة.
// يُصدر كود التفويض ويُرجع رابط إعادة التوجيه للعميل (claude.ai).
export async function completeAuthorization(
  authReqId: string
): Promise<{ redirectTo: string }> {
  const req = await db.query.oauthAuthRequests.findFirst({
    where: eq(oauthAuthRequests.id, authReqId),
  });
  if (!req) throw new Error("auth request not found");
  if (!req.approved || !req.userId)
    throw new Error("auth request not approved");
  if (req.expiresAt < new Date()) throw new Error("auth request expired");

  const code = randomToken();
  await db.insert(oauthCodes).values({
    code,
    clientId: req.clientId,
    userId: req.userId,
    codeChallenge: req.codeChallenge,
    redirectUri: req.redirectUri,
    resource: req.resource,
    scopes: req.scopes ?? [],
    expiresAt: new Date(Date.now() + config.authCodeTtlMs),
  });

  // تنظيف الطلب المعلّق
  await db
    .delete(oauthAuthRequests)
    .where(eq(oauthAuthRequests.id, authReqId));

  const redirect = new URL(req.redirectUri);
  redirect.searchParams.set("code", code);
  if (req.state) redirect.searchParams.set("state", req.state);

  return { redirectTo: redirect.href };
}
