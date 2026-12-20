export const apiBaseUrl = (process.env.NEXT_PUBLIC_API_BASE_URL ?? "https://localhost:7201/api").replace(/\/$/, "");

export class ApiError extends Error {
  constructor(public status: number, message: string, public errors: Record<string, string[]> = {}) {
    super(message);
  }
}

export async function api<T>(path: string, options: RequestInit = {}, token?: string): Promise<T> {
  const headers = new Headers(options.headers);
  if (options.body) headers.set("Content-Type", "application/json");
  if (token) headers.set("Authorization", `Bearer ${token}`);
  let response: Response;
  try {
    response = await fetch(`${apiBaseUrl}${path}`, { ...options, headers, cache: "no-store" });
  } catch {
    throw new ApiError(0, "ارتباط با سامانه برقرار نشد. اتصال شبکه و اجرای سرویس‌های بیمارستان را بررسی کنید.");
  }
  const body = await response.json().catch(() => null);
  if (!response.ok) {
    const messages: Record<number, string> = {
      400: "اطلاعات واردشده معتبر نیست. ورودی‌ها را بررسی کنید.",
      401: "اطلاعات ورود صحیح نیست یا اعتبار نشست شما پایان یافته است. دوباره وارد شوید.",
      403: "شما اجازه انجام این عملیات را ندارید.",
      404: "اطلاعات درخواستی پیدا نشد.",
      409: "اطلاعات تغییر کرده یا انجام این عملیات دیگر ممکن نیست. صفحه را تازه‌سازی کنید.",
      503: "سرویس ورود موقتاً در دسترس نیست. کمی بعد دوباره تلاش کنید.",
    };
    throw new ApiError(response.status, messages[response.status] ?? "انجام درخواست ممکن نشد. لطفاً دوباره تلاش کنید.", body?.errors);
  }
  return body as T;
}
