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
    uni.login({ provider: 'alipay', success: (r) => resolve(r.code), fail: reject });
    // #endif
    // #ifdef MP-TOUTIAO
    tt.login({ success: (r) => resolve(r.code), fail: reject });
    // #endif
  });
}

/** 选图/视频：uni.chooseMedia 统一，各端参数差异在此收口。 */
export function chooseMedia(count = 9): Promise<{ tempFilePath: string; fileType: 'image' | 'video'; size: number }[]> {
  return new Promise((resolve, reject) => {
    uni.chooseMedia({
      count,
      mediaType: ['image', 'video'],
      sourceType: ['album', 'camera'],
      success: (res: any) =>
        resolve(
          (res.tempFiles || []).map((f: any) => ({
            tempFilePath: f.tempFilePath,
            fileType: f.fileType || 'image',
            size: f.size || 0,
          })),
        ),
      fail: reject,
    });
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
