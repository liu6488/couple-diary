/** API 封装：统一 token、错误处理。域名未备案时使用本地后端地址。 */

export const BASE_URL =
  // #ifdef H5
  (typeof location !== 'undefined' && location.hostname !== 'localhost'
    ? `${location.protocol}//${location.host}`
    : 'http://localhost:3000');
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
  },
  profiles: {
    me: () => request('/profiles/me'),
    sensitive: () => request('/profiles/sensitive'),
    updateMember: (d: any) => request('/profiles/member', { method: 'PATCH', data: d }),
    updateCouple: (d: any) => request('/profiles/couple', { method: 'PATCH', data: d }),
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
