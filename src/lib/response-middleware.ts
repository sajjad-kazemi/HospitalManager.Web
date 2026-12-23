export class ApiError extends Error {
  constructor(public status: number, message: string, public errors: Record<string, string[]> = {}) {
    super(message);
  }
}

const messages: Record<number, string> = {
  400: "اطلاعات واردشده معتبر نیست. ورودی‌ها را بررسی کنید.",
  401: "اعتبار نشست شما پایان یافته است. دوباره وارد شوید.",
  403: "شما اجازه انجام این عملیات را ندارید.",
  404: "اطلاعات درخواستی پیدا نشد.",
  409: "اطلاعات تغییر کرده یا انجام این عملیات دیگر ممکن نیست. صفحه را تازه‌سازی کنید.",
  405: "این روش برای درخواست انتخاب‌شده مجاز نیست.",
  408: "زمان درخواست به پایان رسید. دوباره تلاش کنید.",
  413: "حجم اطلاعات ارسالی بیش از حد مجاز است.",
  415: "نوع محتوای ارسالی پشتیبانی نمی‌شود.",
  422: "اطلاعات قابل پردازش نیست. ورودی‌ها را بررسی کنید.",
  429: "تعداد درخواست‌ها زیاد است. کمی صبر کنید و دوباره تلاش کنید.",
  500: "خطایی در سرور رخ داد. کمی بعد دوباره تلاش کنید.",
  502: "پاسخ معتبری از سرویس دریافت نشد.",
  504: "سرویس در زمان مقرر پاسخ نداد.",
  503: "سرویس موقتاً در دسترس نیست. کمی بعد دوباره تلاش کنید.",
};

export interface ResponseHooks {
  onUnauthorized?: () => void;
  onForbidden?: () => Promise<void>;
}

export async function handleResponse<T>(
  response: Response, path: string, method: string, hooks: ResponseHooks = {}
): Promise<T> {
  const text = await response.text();
  if (response.ok && !text) return undefined as T;
  let body;
  try {
    body = text ? JSON.parse(text) : null;
  } catch {
    if (response.ok) throw new ApiError(response.status, "پاسخ سامانه معتبر نیست.");
  }
  if (!response.ok) {
    let message = messages[response.status];
    if (response.status === 401) {
      if (path === "/auth/login") message = "ایمیل یا رمز عبور صحیح نیست.";
      else hooks.onUnauthorized?.();
    }
    if (response.status === 403) await hooks.onForbidden?.();
    if(response.status===409) {
      if(path==="/patients") message="ثبت انجام نشد. بررسی کنید بیمار با این کد ملی قبلاً ثبت نشده باشد.";
      if(method==="PUT" && path.startsWith("/patients/")) message="ویرایش انجام نشد. بررسی کنید کد ملی برای بیمار دیگری ثبت نشده باشد.";
      if(path==="/admissions") message="ایجاد پذیرش انجام نشد. پذیرش باز بیمار را بررسی کنید.";
      if(path.endsWith("/assign-department")) message="تخصیص بخش انجام نشد. پذیرش باید پیش‌نویس و دارای رکورد پزشکی باشد.";
    }
    throw new ApiError(response.status, message ?? "انجام درخواست ممکن نشد. لطفاً دوباره تلاش کنید.", body?.errors ?? {});
  }
  return body as T;
}
