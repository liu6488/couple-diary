/// <reference types="@dcloudio/types" />

/**
 * 全局类型补丁：让 `npm run type-check`（vue-tsc）可以完整通过。
 * 这里的声明只作用于编译期，不产生任何运行时代码。
 */

// Vite / uni-app H5 下的环境变量访问
interface ImportMeta {
  readonly env: Record<string, any>;
}

// 抖音小程序全局对象：源码里由 #ifdef MP-TOUTIAO 条件编译，
// H5 构建时会被剔除，但类型检查阶段仍需声明。
declare const tt: any;
