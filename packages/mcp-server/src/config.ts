// إعدادات الخادم — تُقرأ من متغيرات البيئة مع قيم افتراضية محلية

export const config = {
  port: parseInt(process.env["MCP_SERVER_PORT"] ?? "3002", 10),

  // العنوان العام لخادم MCP (هو نفسه Authorization Server + Resource Server)
  // محلياً: http://localhost:3002 — إنتاجياً: https://mcp.yourdomain.com
  issuerUrl: process.env["MCP_PUBLIC_URL"] ?? "http://localhost:3002",

  // عنوان البوابة (لصفحة تسجيل الدخول والموافقة)
  // محلياً: http://localhost:3000 — إنتاجياً: https://app.yourdomain.com
  portalUrl: process.env["PORTAL_URL"] ?? "http://localhost:3000",

  // خدمة واتساب الداخلية
  waServiceUrl: process.env["WA_SERVICE_URL"] ?? "http://localhost:3001",

  // مدد الصلاحية
  authRequestTtlMs: 10 * 60 * 1000, // 10 دقائق لطلب التفويض
  authCodeTtlMs: 60 * 1000, // دقيقة واحدة للكود
  accessTokenTtlMs: 60 * 60 * 1000, // ساعة لتوكن الوصول
  refreshTokenTtlMs: 30 * 24 * 60 * 60 * 1000, // 30 يوماً لتوكن التجديد
} as const;

export const SCOPES = ["whatsapp:read", "whatsapp:send"] as const;
