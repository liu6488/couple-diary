import { defineConfig } from 'vite';
import uni from '@dcloudio/vite-plugin-uni';

export default defineConfig({
  plugins: [uni()],
  // 端口由 src/manifest.json 的 h5.devServer.port 管理（uni-app CLI 会忽略 vite.config 的 server.port）
});
