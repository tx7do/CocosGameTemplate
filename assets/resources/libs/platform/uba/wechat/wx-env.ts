export interface WxRequestOptions {
  url: string;
  method?: string;
  data?: unknown;
  header?: Record<string, string>;
  timeout?: number;
  success?: (res: WxRequestResult) => void;
  fail?: (err: { errMsg: string }) => void;
}

export interface WxRequestResult {
  statusCode: number;
  data: unknown;
  errMsg?: string;
}

export interface WxSystemInfo {
  platform?: string;
  system?: string;
  model?: string;
  SDKVersion?: string;
  [key: string]: unknown;
}

export interface WxApi {
  request(options: WxRequestOptions): void;
  getStorageSync(key: string): unknown;
  setStorageSync(key: string, value: unknown): void;
  removeStorageSync(key: string): void;
  getSystemInfoSync(): WxSystemInfo;
  onShow?(cb: () => void): void;
  onHide?(cb: () => void): void;
}

let injected: WxApi | undefined;

export function injectWx(api: WxApi): void {
  injected = api;
}

export function getWx(): WxApi {
  if (injected) return injected;
  const g = globalThis as unknown as { wx?: WxApi };
  if (!g.wx || typeof g.wx.request !== 'function') {
    throw new Error('uba-wechat: 当前环境没有可用的 wx API，仅支持微信小程序/小游戏');
  }
  return g.wx;
}

export function isMiniProgramHost(): boolean {
  const g = globalThis as unknown as { Page?: unknown };
  return typeof g.Page === 'function';
}
