/**
 * 邀请链接工具：同一份邀请码，在 H5 生成可点开的 URL，在小程序生成转发用的 page path。
 *
 * 约定：
 * - H5  : http(s)://host[:port]/#/pages/auth/auth?invite=CODE
 * - 小程序: /pages/auth/auth?invite=CODE
 *
 * 注意：邀请码本身就是凭证，链接等同于邀请码，只能发给另一半。
 */

export const INVITE_PARAM = 'invite';
export const SHARE_TITLE = '来我们的小宇宙，把日子过成故事 ♥';
export const SHARE_DESC = '一个只属于两个人的私密空间，等你住进来。';
export const SHARE_COVER = '/static/share-cover.png';

function qs(code: string): string {
  return `${INVITE_PARAM}=${encodeURIComponent(code)}`;
}

/** H5 分享链接（兼容 hash 路由）。非 H5 端返回空串。 */
export function buildH5InviteLink(code: string): string {
  // #ifdef H5
  if (typeof location === 'undefined') return '';
  return `${location.origin}${location.pathname}#/pages/auth/auth?${qs(code)}`;
  // #endif
  // #ifndef H5
  return '';
  // #endif
}

/** 小程序转发卡片点击后进入的页面路径。 */
export function buildMiniInvitePath(code: string): string {
  return `/pages/auth/auth?${qs(code)}`;
}

/** H5 落地页读取邀请码：同时支持 hash query 与普通 query。 */
export function readInviteFromH5(): string {
  // #ifdef H5
  if (typeof location === 'undefined') return '';
  const pick = (raw: string) => {
    const i = raw.indexOf('?');
    const params = new URLSearchParams(i >= 0 ? raw.slice(i + 1) : raw);
    return params.get(INVITE_PARAM) || '';
  };
  return pick(location.hash) || pick(location.search) || '';
  // #endif
  // #ifndef H5
  return '';
  // #endif
}

/**
 * H5 分享：优先调用系统分享面板（手机浏览器），不支持时降级为复制链接。
 * 返回 'system' | 'copied' | 'cancel' | 'failed'。
 */
export async function shareH5Invite(code: string, fromName?: string): Promise<'system' | 'copied' | 'cancel' | 'failed'> {
  // #ifdef H5
  const url = buildH5InviteLink(code);
  const title = fromName ? `${fromName}邀请你加入我们的小宇宙 ♥` : SHARE_TITLE;
  const nav = navigator as any;
  if (nav.share && window.isSecureContext) {
    try {
      await nav.share({ title, text: SHARE_DESC, url });
      return 'system';
    } catch (e: any) {
      if (e?.name === 'AbortError') return 'cancel';
      // 部分浏览器即使声明 share 也会失败，继续走复制降级
    }
  }
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(url);
    } else {
      await new Promise<void>((resolve, reject) => {
        uni.setClipboardData({ data: url, success: () => resolve(), fail: reject });
      });
    }
    return 'copied';
  } catch {
    return 'failed';
  }
  // #endif
  // #ifndef H5
  return 'failed';
  // #endif
}

/** 复制文本：H5 优先异步剪贴板（HTTP 局域网下降级到 uni 的实现）。 */
export function copyText(text: string): Promise<boolean> {
  // #ifdef H5
  if (navigator.clipboard?.writeText) {
    return navigator.clipboard.writeText(text).then(
      () => true,
      () => copyViaUni(text),
    );
  }
  // #endif
  return copyViaUni(text);
}

function copyViaUni(text: string): Promise<boolean> {
  return new Promise((resolve) => {
    uni.setClipboardData({ data: text, success: () => resolve(true), fail: () => resolve(false) });
  });
}

/** 小程序端启用右上角「转发」菜单，让 onShareAppMessage 生效。 */
export function enableMiniShareMenu() {
  // #ifdef MP-WEIXIN || MP-TOUTIAO
  uni.showShareMenu({ withShareTicket: false });
  // #endif
}
