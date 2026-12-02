<script setup lang="ts">
import { onLaunch } from '@dcloudio/uni-app';
onLaunch(() => {
  // 二人世界启动
});
</script>

<style>
@import './styles/tokens.css';

/* uni-app H5 下 view/input 默认 content-box，padding 会撑破视口导致右侧溢出 */
view, text, input, textarea, button, scroll-view, image {
  box-sizing: border-box;
}

page {
  background: var(--bg-base);
  color: var(--ink-0);
  font-family: -apple-system, BlinkMacSystemFont, "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif;
  -webkit-font-smoothing: antialiased;
}

/* H5：让页面铺满、隐藏滚动条更精致 */
/* #ifdef H5 */
html, body, #app {
  margin: 0;
  padding: 0;
  min-height: 100%;
}
::-webkit-scrollbar { width: 0; height: 0; }
/* #endif */
</style>
