import type { TrackOptions } from './types';

export type { TrackOptions };

export interface UbaConfig {
  appId: string;
  appSecret: string;
  endpoint: string;
  path?: string;
  flagsPath?: string;
  batchSize?: number;
  flushInterval?: number;
  maxRetries?: number;
  timeout?: number;
  retryBaseDelay?: number;
  debug?: boolean;
  persistQueue?: boolean;
  maxPersistedEvents?: number;
  maxBatchBytes?: number;
  appVersion?: string;
  channel?: string;
  autoTrackLaunch?: boolean;
  pageViewEvent?: string;
  sessionTimeout?: number;
  sampleRate?: number;
  requireConsent?: boolean;
  platform?: 'mini_program' | 'mini_game' | string;
}

export interface ResolvedConfig {
  appId: string;
  appSecret: string;
  endpoint: string;
  path: string;
  flagsPath: string;
  batchSize: number;
  flushInterval: number;
  maxRetries: number;
  timeout: number;
  retryBaseDelay: number;
  debug: boolean;
  persistQueue: boolean;
  maxPersistedEvents: number;
  maxBatchBytes: number;
  appVersion?: string;
  channel?: string;
  autoTrackLaunch: boolean;
  pageViewEvent: string;
  sessionTimeout: number;
  sampleRate: number;
  requireConsent: boolean;
  platform?: string;

  reportUrl(): string;
  flagsUrl(): string;
}

export function resolveConfig(input: UbaConfig): ResolvedConfig {
  if (!input.appId) throw new Error('uba-wechat: appId 不能为空');
  if (!input.appSecret) throw new Error('uba-wechat: appSecret 不能为空');
  if (!input.endpoint) throw new Error('uba-wechat: endpoint 不能为空');
  const timeout = input.timeout ?? 8000;
  if (timeout <= 0 || timeout >= 10000) {
    throw new Error('uba-wechat: timeout 必须 > 0 且 < 10000（服务端超时 10s）');
  }
  const maxBatchBytes = input.maxBatchBytes ?? 900 * 1024;
  if (maxBatchBytes <= 0 || maxBatchBytes >= 1024 * 1024) {
    throw new Error('uba-wechat: maxBatchBytes 必须压在 1MiB 以内');
  }
  const endpoint = input.endpoint.replace(/\/+$/, '');
  return {
    appId: input.appId,
    appSecret: input.appSecret,
    endpoint,
    path: input.path ?? '/uba/v1/report',
    flagsPath: input.flagsPath ?? '/uba/v1/flags',
    batchSize: input.batchSize ?? 20,
    flushInterval: input.flushInterval ?? 5000,
    maxRetries: input.maxRetries ?? 3,
    timeout,
    retryBaseDelay: input.retryBaseDelay ?? 1000,
    debug: input.debug ?? false,
    persistQueue: input.persistQueue ?? true,
    maxPersistedEvents: input.maxPersistedEvents ?? 500,
    maxBatchBytes,
    appVersion: input.appVersion,
    channel: input.channel,
    autoTrackLaunch: input.autoTrackLaunch ?? false,
    pageViewEvent: input.pageViewEvent ?? 'page_view',
    sessionTimeout: input.sessionTimeout ?? 30000,
    sampleRate: input.sampleRate ?? 1,
    requireConsent: input.requireConsent ?? false,
    platform: input.platform,
    reportUrl: () => endpoint + (input.path ?? '/uba/v1/report'),
    flagsUrl: () => endpoint + (input.flagsPath ?? '/uba/v1/flags'),
  };
}
