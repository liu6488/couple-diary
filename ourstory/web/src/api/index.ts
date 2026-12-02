/** API 封装：统一 token、错误处理。域名未备案时使用本地后端地址。 */

/**
 * API 地址按访问来源自动判断：
 * - 本机浏览器(localhost/127.0.0.1) → 本机 3000；
 * - 手机/局域网用 IP 打开前端 → 同一 IP 的 3000（不带前端端口）；
 * - 备案后用域名打开 → 同源（前后端同域部署）。
 */
function resolveBaseUrl(): string {
  // #ifdef H5
  if (typeof location !== 'undefined') {
    const host = location.hostname;
    const proto = location.protocol;
    if (host === 'localhost' || host === '127.0.0.1') return 'http://localhost:3000';
    if (/^\d{1,3}(\.\d{1,3}){3}$/.test(host)) return `${proto}//${host}:3000`;
    return `${proto}//${location.host}`;
  }
  // #endif
  return 'http://localhost:3000';
}

export const BASE_URL =
  // #ifdef H5
  resolveBaseUrl();
  // #endif
  // #ifndef H5
  'https://你的备案域名'; // 备案完成后替换
  // #endif

const TOKEN_KEY = 'ourstory_token';

export function getToken(): string {
  return uni.getStorageSync(TOKEN_KEY) || '';
}
export function setToken(t: string) {
  uni.setStorageSync(TOKEN_KEY, t);
}
export function clearToken() {
  uni.removeStorageSync(TOKEN_KEY);
}

export async function request<T = any>(
  path: string,
  options: { method?: 'GET' | 'POST' | 'PATCH' | 'DELETE'; data?: any } = {},
): Promise<T> {
  const { method = 'GET', data } = options;
  const res = await uni.request({
    url: `${BASE_URL}${path}`,
    method: method as any,
    data,
    header: {
      'Content-Type': 'application/json',
      ...(getToken() ? { Authorization: `Bearer ${getToken()}` } : {}),
    },
  });
  const response = res as any;
  if (response.statusCode >= 400) {
    throw new Error(response.data?.message || `请求失败 ${response.statusCode}`);
  }
  return response.data as T;
}

export const api = {
  auth: {
    register: (d: any) => request('/auth/register', { method: 'POST', data: d }),
    join: (d: any) => request('/auth/join', { method: 'POST', data: d }),
    login: (d: any) => request('/auth/login', { method: 'POST', data: d }),
    inviteInfo: (code: string) => request(`/auth/invite/${encodeURIComponent(code)}`),
  },
  profiles: {
    me: () => request('/profiles/me'),
    sensitive: () => request('/profiles/sensitive'),
    updateSensitive: (d: any) => request('/profiles/sensitive', { method: 'PATCH', data: d }),
    updateMember: (d: any) => request('/profiles/member', { method: 'PATCH', data: d }),
    updateCouple: (d: any) => request('/profiles/couple', { method: 'PATCH', data: d }),
    addAnniversary: (d: any) => request('/profiles/anniversaries', { method: 'POST', data: d }),
    updateAnniversary: (id: string, d: any) => request(`/profiles/anniversaries/${id}`, { method: 'PATCH', data: d }),
    removeAnniversary: (id: string) => request(`/profiles/anniversaries/${id}`, { method: 'DELETE' }),
    addBucket: (d: any) => request('/profiles/bucket', { method: 'POST', data: d }),
    updateBucket: (id: string, d: any) => request(`/profiles/bucket/${id}`, { method: 'PATCH', data: d }),
    toggleBucket: (id: string) => request(`/profiles/bucket/${id}/toggle`, { method: 'PATCH' }),
    removeBucket: (id: string) => request(`/profiles/bucket/${id}`, { method: 'DELETE' }),
  },
  diary: {
    list: (from?: string, to?: string) => request(`/diary${from ? `?from=${from}&to=${to || ''}` : ''}`),
    get: (id: string) => request(`/diary/${id}`),
    create: (d: any) => request('/diary', { method: 'POST', data: d }),
    remove: (id: string) => request(`/diary/${id}`, { method: 'DELETE' }),
  },
  storage: {
    presign: (kind: 'image' | 'video', ext: string) =>
      request('/storage/presign', { method: 'POST', data: { kind, ext } }),
    /** 把文件字节直传后端私有目录；token 用 header，与 request 保持一致 */
    upload: async (key: string, data: ArrayBuffer): Promise<any> => {
      const res = await uni.request({
        url: `${BASE_URL}/storage/upload?key=${encodeURIComponent(key)}`,
        method: 'POST' as any,
        data,
        header: {
          'Content-Type': 'application/octet-stream',
          ...(getToken() ? { Authorization: `Bearer ${getToken()}` } : {}),
        },
      });
      if ((res as any).statusCode >= 400) {
        throw new Error((res as any).data?.message || `上传失败 ${(res as any).statusCode}`);
      }
      return (res as any).data;
    },
  },
  ai: {
    memoir: (from: string, to: string) => request('/ai/memoir', { method: 'POST', data: { from, to } }),
    memoirs: () => request('/ai/memoirs'),
    memoirDetail: (id: string) => request(`/ai/memoir/${id}`),
    saveMemoir: (id: string, content: string) => request(`/ai/memoir/${id}/save`, { method: 'POST', data: { content } }),
    cropSuggest: (imageUrl: string) => request('/ai/crop-suggest', { method: 'POST', data: { imageUrl } }),
    video: (d: any) => request('/ai/video', { method: 'POST', data: d }),
    usage: () => request('/ai/usage'),
  },
};
