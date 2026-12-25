import { resolveConfig } from './config';
import type { ResolvedConfig, UbaConfig } from './config';
import { loadContext } from './context';
import type { ContextSnapshot } from './context';
import { Batcher } from './batcher';
import { SessionManager } from './session';
import { requestJson } from './transport';
import { mergeProperties, toRFC3339Ms, uuidV4 } from './utils';
import type {
  ClientInfo,
  EventType,
  FlushResult,
  ReportEvent,
  RiskEvent,
  TrackOptions,
} from './types';

let instance: UbaClient | undefined;

export class UbaClient {
  private readonly config: ResolvedConfig;
  private readonly context: ContextSnapshot;
  private readonly batcher: Batcher;
  private readonly session: SessionManager;

  private userId?: number;
  private readonly superProps: Record<string, string> = {};
  private consentGranted = false;
  private closed = false;
  private lastScreenAt: number | null = null;
  private readonly exposedFlags = new Set<string>();
  private exposedSessionId: string | null = null;
  private flags: Record<string, string> = {};

  private constructor(config: ResolvedConfig, context: ContextSnapshot) {
    this.config = config;
    this.context = context;
    this.session = new SessionManager(config.sessionTimeout);
    this.batcher = new Batcher(config, () => this.clientInfo(), (msg) => this.debugLog(msg));
  }

  static init(config: UbaConfig): UbaClient {
    const resolved = resolveConfig(config);
    const context = loadContext(resolved.platform);
    if (instance) instance.destroy();
    instance = new UbaClient(resolved, context);
    instance.batcher.restorePersisted();
    instance.batcher.start();
    if (resolved.autoTrackLaunch && context.deviceIdIsNew) {
      instance.track('app_launch', { first_launch: 'true' }, { eventCategory: 'app' });
    }
    return instance;
  }

  static getInstance(): UbaClient | undefined {
    return instance;
  }

  track(
    eventName: string,
    properties?: Record<string, string>,
    options?: TrackOptions,
  ): void {
    this.trackBehavior(eventName, properties, options);
  }

  trackBehavior(
    eventName: string,
    properties?: Record<string, string>,
    options?: TrackOptions,
  ): void {
    const event = this.buildBehaviorEvent(eventName, properties, options);
    if (!event) return;
    this.batcher.enqueue(event);
  }

  trackRisk(
    eventName: string,
    risk: RiskEvent,
    properties?: Record<string, string>,
    options?: TrackOptions,
  ): void {
    if (!this.shouldCollect(eventName)) return;
    this.batcher.enqueue({
      eventType: 'RISK' as EventType,
      eventId: uuidV4(),
      eventName,
      eventTime: toRFC3339Ms(new Date()),
      userId: options?.userId ?? this.userId,
      deviceId: options?.deviceId ?? this.context.deviceId,
      sessionId: options?.sessionId ?? this.session.current(),
      platform: options?.platform ?? this.context.platform,
      eventCategory: options?.eventCategory,
      properties: this.mergedProperties(properties, options),
      traceId: options?.traceId,
      risk,
    });
  }

  trackPageView(screenName: string, title?: string, referer?: string): void {
    const now = Date.now();
    const dwell = this.lastScreenAt === null ? undefined : now - this.lastScreenAt;
    this.lastScreenAt = now;
    const props: Record<string, string> = { pageUrl: screenName };
    if (title) props.title = title;
    if (referer) props.referer = referer;
    this.trackBehavior(this.config.pageViewEvent, props, {
      eventCategory: 'navigation',
      objectType: 'page',
      objectId: screenName,
      durationMs: dwell !== undefined && dwell > 0 ? dwell : undefined,
    });
  }

  identify(userId: number): void {
    this.userId = userId;
  }

  resetUser(): void {
    this.userId = undefined;
  }

  setSuperProperties(props: Record<string, string>): void {
    Object.assign(this.superProps, props);
  }

  clearSuperProperties(): void {
    for (const key of Object.keys(this.superProps)) delete this.superProps[key];
  }

  setConsent(granted: boolean): void {
    this.consentGranted = granted;
  }

  isCollecting(): boolean {
    return !this.closed && this.consentOk() && this.inSample();
  }

  handleBackground(): void {
    this.session.onBackground();
    void this.batcher.flush();
  }

  handleForeground(): void {
    this.session.onForeground();
  }

  async loadFlags(): Promise<Record<string, string>> {
    const body: Record<string, unknown> = {
      appId: this.config.appId,
      appSecret: this.config.appSecret,
      deviceId: this.context.deviceId,
    };
    if (this.userId != null) body.userId = this.userId;
    const res = await requestJson(
      this.config.flagsUrl(),
      JSON.stringify(body),
      this.config.timeout,
    );
    if (res.statusCode >= 200 && res.statusCode < 300) {
      const data = res.body as { flags?: Record<string, string> } | undefined;
      if (data && typeof data === 'object' && data.flags) {
        this.flags = { ...data.flags };
      } else {
        this.flags = {};
      }
    } else {
      this.debugLog(`拉取 flags 失败：HTTP ${res.statusCode}`);
    }
    return { ...this.flags };
  }

  getFlag(key: string): string | undefined {
    const variant = this.flags[key];
    if (variant !== undefined) this.trackFlagExposure(key, variant);
    return variant;
  }

  isFeatureEnabled(key: string): boolean {
    const v = this.flags[key];
    return v !== undefined && v !== '' && v !== 'control';
  }

  async flush(): Promise<FlushResult> {
    return this.batcher.flush();
  }

  pendingCount(): number {
    return this.batcher.size();
  }

  destroy(): void {
    this.closed = true;
    this.batcher.close();
    if (instance === this) instance = undefined;
  }

  private clientInfo(): ClientInfo {
    return { userAgent: this.context.userAgent };
  }

  private consentOk(): boolean {
    return !this.config.requireConsent || this.consentGranted;
  }

  private inSample(): boolean {
    return this.session.inSample(this.config.sampleRate);
  }

  private shouldCollect(eventName: string): boolean {
    if (this.closed) return false;
    if (!this.consentOk()) {
      this.debugLog(`consent 未授权，丢弃事件 ${eventName}`);
      return false;
    }
    return this.inSample();
  }

  private buildBehaviorEvent(
    eventName: string,
    properties?: Record<string, string>,
    options?: TrackOptions,
  ): ReportEvent | undefined {
    if (!this.shouldCollect(eventName)) return undefined;
    const opts = options ?? {};
    const behavior: NonNullable<ReportEvent['behavior']> = {
      eventAction: opts.eventAction,
      objectType: opts.objectType,
      objectId: opts.objectId,
      objectName: opts.objectName,
      os: this.context.os,
      appVersion: this.config.appVersion,
      channel: this.config.channel,
      network: opts.network,
      durationMs: opts.durationMs,
      amount: opts.amount,
      quantity: opts.quantity,
      score: opts.score,
      metrics: opts.metrics,
      opResult: opts.opResult,
      errorCode: opts.errorCode,
      serverId: opts.serverId,
      level: opts.level,
    };
    return {
      eventType: 'BEHAVIOR' as EventType,
      eventId: uuidV4(),
      eventName,
      eventTime: toRFC3339Ms(new Date()),
      userId: opts.userId ?? this.userId,
      deviceId: opts.deviceId ?? this.context.deviceId,
      sessionId: opts.sessionId ?? this.session.current(),
      platform: opts.platform ?? this.context.platform,
      eventCategory: opts.eventCategory,
      properties: this.mergedProperties(properties, opts),
      metrics: opts.metrics,
      traceId: opts.traceId,
      eventAction: opts.eventAction,
      objectType: opts.objectType,
      objectId: opts.objectId,
      objectName: opts.objectName,
      amount: opts.amount,
      opResult: opts.opResult,
      errorCode: opts.errorCode,
      behavior,
    };
  }

  private mergedProperties(
    properties?: Record<string, string>,
    options?: TrackOptions,
  ): Record<string, string> | undefined {
    const merged = mergeProperties(this.superProps, properties);
    if (options?.properties) Object.assign(merged, options.properties);
    return Object.keys(merged).length > 0 ? merged : undefined;
  }

  private trackFlagExposure(key: string, variant: string): void {
    const sessionId = this.session.current();
    if (this.exposedSessionId !== sessionId) {
      this.exposedFlags.clear();
      this.exposedSessionId = sessionId;
    }
    if (this.exposedFlags.has(key)) return;
    this.exposedFlags.add(key);
    this.track('$feature_flag', { flag_key: key, variant }, { eventCategory: 'experiment' });
  }

  private debugLog(message: string): void {
    if (!this.config.debug) return;
    (globalThis as { console?: { log?: (...a: unknown[]) => void } }).console?.log?.(
      '[uba-wechat]',
      message,
    );
  }
}
