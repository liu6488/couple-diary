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
/* 平板 / 宽屏：限制内容宽度并居中，避免卡片被拉伸到全宽导致比例失衡 */
@media (min-width: 700px) {
  .page { max-width: 560px; margin-left: auto; margin-right: auto; }
}
/* #endif */
</style>
