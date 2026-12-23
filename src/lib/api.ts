import { ApiError, handleResponse, type ResponseHooks } from "./response-middleware";
export { ApiError };

export const apiBaseUrl = (process.env.NEXT_PUBLIC_API_BASE_URL ?? "https://localhost:7201/api").replace(/\/$/, "");

export async function api<T>(path: string, options: RequestInit = {}, token?: string, hooks?: ResponseHooks): Promise<T> {
  const headers = new Headers(options.headers);
  if (options.body) headers.set("Content-Type", "application/json");
  if (token) headers.set("Authorization", `Bearer ${token}`);
  let response: Response;
  try {
    response = await fetch(`${apiBaseUrl}${path}`, { ...options, headers, cache: "no-store" });
  } catch (error) {
    if (options.signal?.aborted) throw error;
    throw new ApiError(0, "ارتباط با سامانه برقرار نشد. اتصال شبکه و اجرای سرویس‌های بیمارستان را بررسی کنید.");
  }
  return handleResponse<T>(response, path, options.method?.toUpperCase() ?? "GET", hooks);
}
