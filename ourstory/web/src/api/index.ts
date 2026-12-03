/** API 封装：统一 token、错误处理。域名未备案时使用本地后端地址。 */

/**
 * 同源部署：nginx 网关把 /api 反代到后端 server，前端只访问自己所在源，
 * 因此本机、局域网 IP、备案域名三种访问方式都无需改地址。
 */
export const BASE_URL =
  // #ifdef H5
  '/api';
  // #endif
  // #ifndef H5
  'https://你的备案域名/api'; // 备案完成后替换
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
  checkin: {
    tasks: (scope?: 'assigned' | 'created') => request(`/checkin/tasks${scope ? `?scope=${scope}` : ''}`),
    create: (d: any) => request('/checkin/tasks', { method: 'POST', data: d }),
    updateTask: (id: string, d: any) => request(`/checkin/tasks/${id}`, { method: 'PATCH', data: d }),
    check: (id: string, d: any = {}) => request(`/checkin/tasks/${id}/checkins`, { method: 'POST', data: d }),
    records: (id: string) => request(`/checkin/tasks/${id}/records`),
    remind: (id: string) => request(`/checkin/tasks/${id}/remind`, { method: 'POST' }),
    notifications: () => request('/checkin/notifications'),
    readNotification: (id: string) => request(`/checkin/notifications/${id}/read`, { method: 'PATCH' }),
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
