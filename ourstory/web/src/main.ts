import { createSSRApp } from 'vue';
import App from './App.vue';

/**
 * vConsole：移动端 H5 调试面板（log / network / system / storage）。
 * - 仅 H5 端接入；小程序端无 DOM，条件编译后不会引入。
 * - 默认仅在开发模式(H5 dev server)开启，生产构建不开启。
 * - URL 加 ?vconsole=1 强制开启，?vconsole=0 强制关闭（方便生产临时调试）。
 */
// #ifdef H5
function setupVConsole() {
  try {
    const params = new URLSearchParams(window.location.search);
    const flag = params.get('vconsole');
    const enabled = flag === '1' ? true : flag === '0' ? false : import.meta.env.DEV;
    if (!enabled) return;
    import('vconsole').then(({ default: VConsole }) => {
      new VConsole();
      console.log('[OurStory] vConsole 已开启（?vconsole=0 可关闭）');
    });
  } catch (e) {
    console.warn('[OurStory] vConsole 初始化失败', e);
  }
}
setupVConsole();
// #endif

export function createApp() {
  const app = createSSRApp(App);
  return { app };
}
