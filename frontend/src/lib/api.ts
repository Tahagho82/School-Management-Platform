export function getApiBaseUrl(): string {
  if (typeof window !== 'undefined') {
    // 1. Check custom localStorage override
    const localOverride = localStorage.getItem('DANA_API_URL');
    if (localOverride) return localOverride.replace(/\/+$/, '');

    // 2. Check build-time environment variable
    const envUrl = process.env.NEXT_PUBLIC_API_URL;
    if (envUrl) return envUrl.replace(/\/+$/, '');

    // 3. Fallback
    return 'http://localhost:4000/api';
  }

  return (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api').replace(/\/+$/, '');
}

export function setCustomApiUrl(url: string | null): void {
  if (typeof window === 'undefined') return;
  if (!url || !url.trim()) {
    localStorage.removeItem('DANA_API_URL');
  } else {
    let cleanUrl = url.trim().replace(/\/+$/, '');
    if (!cleanUrl.endsWith('/api')) {
      cleanUrl += '/api';
    }
    localStorage.setItem('DANA_API_URL', cleanUrl);
  }
}

export function isLocalhostApiOnRemoteHost(): boolean {
  if (typeof window === 'undefined') return false;
  const isLocalhost =
    window.location.hostname === 'localhost' ||
    window.location.hostname === '127.0.0.1';
  const baseUrl = getApiBaseUrl();
  return !isLocalhost && (baseUrl.includes('localhost') || baseUrl.includes('127.0.0.1'));
}

class ApiClient {
  private isRefreshing = false;
  private refreshPromise: Promise<string | null> | null = null;

  private getToken(): string | null {
    if (typeof window === 'undefined') return null;
    return localStorage.getItem('token');
  }

  private getRefreshToken(): string | null {
    if (typeof window === 'undefined') return null;
    return localStorage.getItem('refreshToken');
  }

  private clearSession() {
    if (typeof window === 'undefined') return;
    localStorage.removeItem('token');
    localStorage.removeItem('refreshToken');
    localStorage.removeItem('user');
    if (!window.location.pathname.includes('/login')) {
      window.location.href = '/login';
    }
  }

  private async refreshAccessToken(): Promise<string | null> {
    if (this.isRefreshing && this.refreshPromise) {
      return this.refreshPromise;
    }

    const refreshToken = this.getRefreshToken();
    if (!refreshToken) {
      this.clearSession();
      return null;
    }

    this.isRefreshing = true;
    this.refreshPromise = (async () => {
      try {
        const baseUrl = getApiBaseUrl();
        const response = await fetch(`${baseUrl}/auth/refresh`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ refreshToken }),
        });

        if (!response.ok) {
          throw new Error('Refresh failed');
        }

        const data = await response.json();
        const newAccessToken = data.accessToken || data.token;
        if (newAccessToken && typeof window !== 'undefined') {
          localStorage.setItem('token', newAccessToken);
          if (data.refreshToken) {
            localStorage.setItem('refreshToken', data.refreshToken);
          }
          return newAccessToken;
        }
        throw new Error('Invalid token in response');
      } catch (err) {
        this.clearSession();
        return null;
      } finally {
        this.isRefreshing = false;
        this.refreshPromise = null;
      }
    })();

    return this.refreshPromise;
  }

  private async request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
    const baseUrl = getApiBaseUrl();
    const url = `${baseUrl}${endpoint.startsWith('/') ? endpoint : `/${endpoint}`}`;
    let token = this.getToken();

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...(options.headers as Record<string, string>),
    };

    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const controller = new AbortController();
    const timeoutDuration = 60000; // 60 seconds to accommodate Render free-tier cold starts
    const timeoutId = setTimeout(() => controller.abort(), timeoutDuration);

    try {
      let response = await fetch(url, {
        ...options,
        signal: controller.signal,
        headers,
      });
      clearTimeout(timeoutId);

      const isAuthEndpoint =
        endpoint.includes('/auth/login') ||
        endpoint.includes('/auth/refresh') ||
        endpoint.includes('/auth/register');

      if (response.status === 401 && !isAuthEndpoint) {
        const newToken = await this.refreshAccessToken();
        if (newToken) {
          headers['Authorization'] = `Bearer ${newToken}`;
          response = await fetch(url, {
            ...options,
            headers,
          });
        }
      }

      if (response.status === 401 && !isAuthEndpoint) {
        this.clearSession();
      }

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        let msg = '';
        if (Array.isArray(data.message)) {
          msg = data.message.join('، ');
        } else if (typeof data.message === 'string' && data.message.trim()) {
          msg = data.message;
        } else if (response.status === 403) {
          msg = 'شما اجازه دسترسی به این بخش را ندارید.';
        } else if (response.status === 404) {
          msg = 'اطلاعات مورد نظر یافت نشد.';
        } else if (response.status === 409) {
          msg = 'این اطلاعات با رکورد دیگری در سامانه تداخل دارد.';
        } else if (response.status === 429) {
          msg = 'تعداد درخواست‌ها بیش از حد مجاز است. لطفاً چند لحظه دیگر تلاش فرمایید.';
        } else if (response.status >= 500) {
          msg = 'خطایی در پردازش اطلاعات سرور رخ داده است. لطفاً مجدداً تلاش نمایید.';
        } else {
          msg = `خطای سرور (${response.status})`;
        }
        throw new Error(msg);
      }

      return data as T;
    } catch (err: any) {
      clearTimeout(timeoutId);

      if (process.env.NODE_ENV !== 'production') {
        console.error(`API Error [${endpoint}]:`, err.message || err);
      }

      if (err.name === 'AbortError') {
        throw new Error(
          'مهلت زمان اتصال به سرور به پایان رسید (Timeout). اگر سرور روی پلن رایگان Render است، در حال بیدار شدن از حالت خواب است؛ لطفاً مجدداً دکمه ورود را بفشارید.'
        );
      }

      if (err.name === 'TypeError' && err.message?.includes('fetch')) {
        if (typeof window !== 'undefined') {
          const isLocalhost =
            window.location.hostname === 'localhost' ||
            window.location.hostname === '127.0.0.1';
          if (!isLocalhost && (baseUrl.includes('localhost') || baseUrl.includes('127.0.0.1'))) {
            throw new Error(
              'خطای پیکربندی: آدرس سرور روی localhost تنظیم شده است در حالی که سایت روی اینترنت اجرا می‌شود. لطفاً از بخش «تنظیم آدرس سرور» آدرس آنلاین بک‌اند را وارد کنید.'
            );
          }
          if (window.location.protocol === 'https:' && baseUrl.startsWith('http:')) {
            throw new Error(
              'خطای امنیتی مرورگر (Mixed Content): سایت با HTTPS باز شده اما آدرس سرور با HTTP است. لطفاً از آدرس دارای https:// استفاده نمایید.'
            );
          }
        }
        throw new Error('خطا در برقراری ارتباط با سرور سامانه. لطفاً وضعیت سرویس Backend و اینترنت خود را بررسی فرمایید.');
      }
      throw err;
    }
  }

  get<T>(endpoint: string, params?: Record<string, any>) {
    let url = endpoint;
    if (params) {
      const queryParams = new URLSearchParams();
      Object.entries(params).forEach(([key, val]) => {
        if (val !== undefined && val !== null && val !== '') {
          queryParams.append(key, String(val));
        }
      });
      const qs = queryParams.toString();
      if (qs) {
        url += `${url.includes('?') ? '&' : '?'}${qs}`;
      }
    }
    return this.request<T>(url, { method: 'GET' });
  }

  post<T>(endpoint: string, body?: any) {
    return this.request<T>(endpoint, {
      method: 'POST',
      body: body ? JSON.stringify(body) : undefined,
    });
  }

  patch<T>(endpoint: string, body?: any) {
    return this.request<T>(endpoint, {
      method: 'PATCH',
      body: body ? JSON.stringify(body) : undefined,
    });
  }

  delete<T>(endpoint: string) {
    return this.request<T>(endpoint, { method: 'DELETE' });
  }

  async upload<T>(endpoint: string, formData: FormData): Promise<T> {
    const baseUrl = getApiBaseUrl();
    const url = `${baseUrl}${endpoint.startsWith('/') ? endpoint : `/${endpoint}`}`;
    let token = this.getToken();
    const headers: Record<string, string> = {};
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 60000);

    try {
      let response = await fetch(url, {
        method: 'POST',
        headers,
        body: formData,
        signal: controller.signal,
      });
      clearTimeout(timeoutId);

      if (response.status === 401) {
        const newToken = await this.refreshAccessToken();
        if (newToken) {
          headers['Authorization'] = `Bearer ${newToken}`;
          response = await fetch(url, {
            method: 'POST',
            headers,
            body: formData,
          });
        }
      }

      if (response.status === 401) {
        this.clearSession();
      }

      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        const errorMessage =
          Array.isArray(data.message)
            ? data.message.join('، ')
            : data.message || `خطای سرور (${response.status})`;
        throw new Error(errorMessage);
      }
      return data as T;
    } catch (err: any) {
      clearTimeout(timeoutId);
      console.error(`Upload API Error [${endpoint}]:`, err);
      throw err;
    }
  }
}

export const api = new ApiClient();
