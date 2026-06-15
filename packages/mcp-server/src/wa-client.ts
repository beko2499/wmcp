const WA_SERVICE_URL = process.env["WA_SERVICE_URL"] ?? "http://localhost:3001";
const SECRET = process.env["INTERNAL_SERVICE_SECRET"] ?? "";

async function call(path: string, method = "GET", body?: unknown) {
  const res = await fetch(`${WA_SERVICE_URL}${path}`, {
    method,
    headers: {
      "Content-Type": "application/json",
      "X-Internal-Secret": SECRET,
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const json = (await res.json()) as Record<string, unknown>;
  if (!res.ok) {
    const err = (json["error"] as string | undefined) ?? "unknown_error";
    throw new Error(err);
  }
  return json;
}

export const waClient = {
  getStatus: (userId: string) => call(`/session/${userId}/status`),

  sendMessage: (userId: string, toNumber: string, message: string) =>
    call(`/session/${userId}/send`, "POST", { to_number: toNumber, message }),

  getChats: (userId: string, limit: number, onlyUnread = false) =>
    call(`/session/${userId}/chats?limit=${limit}${onlyUnread ? "&unread=1" : ""}`),

  getMessages: (userId: string, chatIdOrName: string, count: number) =>
    call(
      `/session/${userId}/messages/${encodeURIComponent(chatIdOrName)}?count=${count}`
    ),

  startBulk: (userId: string, messages: { to: string; text: string }[]) =>
    call(`/session/${userId}/bulk`, "POST", { messages }),

  getJob: (id: string) => call(`/job/${encodeURIComponent(id)}`),
};
