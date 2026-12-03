/**
 * 平台差异层：把微信/支付宝/抖音/H5 的能力差异统一成一套接口。
 * 业务页面只调用这里，不直接写 wx./my./tt. 全局对象。
 * uni-app 已抹平大部分 API，这里补充登录与上传的差异。
 */

type Platform = 'h5' | 'weixin' | 'alipay' | 'toutiao';

export function currentPlatform(): Platform {
  // #ifdef H5
  return 'h5';
  // #endif
  // #ifdef MP-WEIXIN
  return 'weixin';
  // #endif
  // #ifdef MP-ALIPAY
  return 'alipay';
  // #endif
  // #ifdef MP-TOUTIAO
  return 'toutiao';
  // #endif
  // @ts-ignore 兜底
  return 'h5';
}

/** 各端登录：拿到 code 后统一交给后端换自有 JWT。 */
export function loginCode(): Promise<string> {
  return new Promise((resolve, reject) => {
    // #ifdef H5
    // H5 阶段用昵称+密码注册/登录，不走 code
    reject(new Error('H5 使用昵称密码登录'));
    // #endif
    // #ifdef MP-WEIXIN
    uni.login({ provider: 'weixin', success: (r) => resolve(r.code), fail: reject });
    // #endif
    // #ifdef MP-ALIPAY
    // 支付宝 provider 未包含在 @dcloudio/types 的联合类型里，此处仅做类型断言（条件编译后运行时不变）
    uni.login({ provider: 'alipay' as any, success: (r) => resolve(r.code), fail: reject });
    // #endif
    // #ifdef MP-TOUTIAO
    tt.login({ success: (r) => resolve(r.code), fail: reject });
    // #endif
  });
}

/**
 * 选照片：uni.chooseImage 全端支持（H5/微信/抖音/支付宝/App）。
 * 注意：uni.chooseMedia 在 H5 端不存在，不要在这里使用。
 */
export function chooseImages(count = 9): Promise<{ tempFilePath: string; fileType: 'image'; size: number }[]> {
  return new Promise((resolve, reject) => {
    uni.chooseImage({
      count,
      sizeType: ['original', 'compressed'],
      sourceType: ['album', 'camera'],
      success: (res: any) =>
        resolve(
          (res.tempFilePaths || []).map((p: string) => ({
            tempFilePath: p,
            fileType: 'image' as const,
            size: 0,
          })),
        ),
      fail: reject,
    });
  });
}

/** 选视频：uni.chooseVideo 全端支持（单次一个）。 */
export function chooseVideo(): Promise<{ tempFilePath: string; fileType: 'video'; size: number }[]> {
  return new Promise((resolve, reject) => {
    uni.chooseVideo({
      sourceType: ['album', 'camera'],
      success: (res: any) =>
        resolve([{ tempFilePath: res.tempFilePath, fileType: 'video' as const, size: res.size || 0 }]),
      fail: reject,
    });
  });
}

/** 让用户选「照片」还是「视频」，再走对应全端 API，绕开 H5 缺失的 chooseMedia。 */
export function pickMediaKind(): Promise<'image' | 'video'> {
  return new Promise((resolve, reject) => {
    uni.showActionSheet({
      itemList: ['照片', '视频'],
      success: (r: any) => resolve(r.tapIndex === 1 ? 'video' : 'image'),
      fail: () => reject(new Error('已取消')),
    });
  });
}

/** 把本地临时文件读成 ArrayBuffer，供后端 octet-stream 直传（H5/小程序全端）。 */
export function readFileBuffer(filePath: string): Promise<ArrayBuffer> {
  return new Promise((resolve, reject) => {
    // #ifdef H5
    fetch(filePath)
      .then((r) => r.arrayBuffer())
      .then(resolve)
      .catch(reject);
    // #endif
    // #ifndef H5
    uni.getFileSystemManager().readFile({
      filePath,
      success: (r: any) => resolve(r.data as ArrayBuffer),
      fail: reject,
    });
    // #endif
  });
}

/** 纪念日提醒：各端订阅消息模板不同，这里只留统一入口。 */
export function requestSubscribe(templateId: string): Promise<boolean> {
  return new Promise((resolve) => {
    // #ifdef MP-WEIXIN
    uni.requestSubscribeMessage({
      tmplIds: [templateId],
      success: (r: any) => resolve(r[templateId] === 'accept'),
      fail: () => resolve(false),
    });
    // #endif
    // #ifndef MP-WEIXIN
    resolve(false);
    // #endif
  });
}
