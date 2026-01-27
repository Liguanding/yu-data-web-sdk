import { SDKConfig, DEFAULT_CONFIG } from './config';
import { EventData, Plugin } from './types';
import { generateUUID, Logger, Storage } from '../utils/index';
import { DeviceInfoPlugin } from '../plugins/device';
import { AutoTrackPlugin } from '../plugins/autotrack';

export class WebSDK {
    public config: SDKConfig;
    private logger: Logger;
    private anonymousId: string;
    private loginId: string | null = null;
    private commonProperties: Record<string, any> = {};
    private dynamicProperties: Record<string, Function> = {}; // Store dynamic property functions
    private plugins: Plugin[] = [];
    private identities: Record<string, string> = {}; // Store bound identities
    private queue: any[] = [];
    private processing: boolean = false;

    constructor() {
        this.config = DEFAULT_CONFIG as SDKConfig;
        this.logger = new Logger(this.config.debug);
        this.anonymousId = Storage.get('web_sdk_distinct_id') || generateUUID();
        this.identities = JSON.parse(Storage.get('web_sdk_identities') || '{}');
        Storage.set('web_sdk_distinct_id', this.anonymousId);
    }

    public init(config: Partial<SDKConfig>) {
        this.config = { ...this.config, ...config };
        
        // Map new config fields to internal legacy fields if needed, or use them directly
        if (this.config.show_log !== undefined) {
            this.config.debug = this.config.show_log;
        }

        if (this.config.debug) {
            this.logger.enable();
        }
        
        this.logger.info('SDK Initialized', this.config);

        // Register source attribution common properties
        const sourceProps = this.parseSourceAttribution();
        if (Object.keys(sourceProps).length) {
            this.registerCommonProperties(sourceProps);
        }

        // Load Default Plugins
        this.use(DeviceInfoPlugin);
        
        // AutoTrack logic update based on heatmap config or legacy autoTrack
        if (this.config.autoTrack || (this.config.heatmap && this.config.heatmap.clickmap === 'default')) {
            this.use(AutoTrackPlugin);
        }
    }

    // Proxy for compatibility with sensors.quick('autoTrack')
    public quick(command: string, ...args: any[]) {
        if (command === 'autoTrack') {
            // Re-trigger auto track logic if needed or ensure it's enabled
            // For now, if autoTrack plugin is loaded, it handles things. 
            // If we need to support dynamic enable via quick, we might need to expose plugin methods.
            // Simplified: Just log for now as it's typically called after init.
            this.logger.info('quick autoTrack called');
        } else if (command === 'isReady') {
            if (typeof args[0] === 'function') {
                args[0]();
            }
        } else if (command === 'trackHeatMap') {
            const el = args[0] as HTMLElement;
            const props = args[1] || {};
            if (el) this.trackHeatMap(el, props);
        } else if (command === 'trackAllHeatMap') {
            const el = args[0] as HTMLElement;
            const props = args[1] || {};
            if (el) this.trackAllHeatMap(el, props);
        }
    }

    public use(plugin: Plugin) {
        this.logger.info(`Installing plugin: ${plugin.name}`);
        plugin.install(this);
        this.plugins.push(plugin);
    }

    // Modified to support dynamic properties
    public registerCommonProperties(props: Record<string, any>) {
        // Separate static and dynamic properties
        const staticProps: Record<string, any> = {};
        
        for (const key in props) {
            if (typeof props[key] === 'function') {
                this.dynamicProperties[key] = props[key];
            } else {
                staticProps[key] = props[key];
            }
        }
        
        this.commonProperties = { ...this.commonProperties, ...staticProps };
    }

    // Alias for registerCommonProperties
    public registerPage(props: Record<string, any>) {
        this.registerCommonProperties(props);
    }

    public clearCommonProperties() {
        this.commonProperties = {};
        this.dynamicProperties = {};
    }

    public login(userId: string) {
        this.loginId = userId;
        this.storeSet('web_sdk_login_id', userId);
        this.track('$SignUp', { $original_id: this.anonymousId }); // Optional standard event
    }

    public identify(id: string) {
        this.anonymousId = id;
        this.storeSet('web_sdk_distinct_id', this.anonymousId);
    }

    public logout() {
        this.loginId = null;
        this.storeRemove('web_sdk_login_id');
        // Clear bound identities on logout as per documentation implies "reset" or new session context usually
        // But strict "logout" in simple mode just clears loginId. 
        // In full mode, it clears loginId and identities.
        this.identities = {};
        this.storeRemove('web_sdk_identities');
    }

    // --- Identity Binding APIs ---
    
    public bind(key: string, value: string) {
        // 1. Update local identities
        this.identities[key] = value;
        this.storeSet('web_sdk_identities', JSON.stringify(this.identities));
        
        // 2. Track $BindID event
        this.track('$BindID', {
            [`${key}`]: value // Dynamic key for identity
        }, 'track_id_bind');
    }

    public unbind(key: string, value: string) {
        // 1. Update local identities
        if (this.identities[key] === value) {
            delete this.identities[key];
            this.storeSet('web_sdk_identities', JSON.stringify(this.identities));
        }

        // 2. Track $UnbindID event
        this.track('$UnbindID', {
            [`${key}`]: value
        }, 'track_id_unbind');
    }

    public resetAnonymousIdentity(id?: string) {
        const newId = id || generateUUID();
        this.anonymousId = newId;
        this.storeSet('web_sdk_distinct_id', this.anonymousId);
        
        // Also need to clear identities usually? Documentation says:
        // "神策 SDK 会将 “anonymous_id”、“distinct_id”、“$identity_anonymous_id”、“$identity_cookie_id” 修改为接口调用时传入的值"
        // It implies a reset of the anonymous identity context.
    }

    // --- User Profile APIs ---

    public setProfile(properties: Record<string, any>) {
        this.track('$profile_set', properties, 'profile_set');
    }
    
    public setProfileOnce(properties: Record<string, any>) {
        this.track('$profile_set_once', properties, 'profile_set_once');
    }

    public incrementProfile(properties: Record<string, number> | string) {
        let props: Record<string, number> = {};
        if (typeof properties === 'string') {
            props[properties] = 1;
        } else {
            props = properties;
        }
        this.track('$profile_increment', props, 'profile_increment');
    }

    public appendProfile(properties: Record<string, any[] | any>) {
        this.track('$profile_append', properties, 'profile_append');
    }

    public deleteProfile() {
        this.track('$profile_delete', {}, 'profile_delete');
    }

    public unsetProfile(properties: string[] | string) {
        const props: Record<string, any> = {};
        if (Array.isArray(properties)) {
            properties.forEach(p => props[p] = true);
        } else {
            props[properties] = true;
        }
        this.track('$profile_unset', props, 'profile_unset');
    }

    public trackHeatMap(element: HTMLElement, properties: Record<string, any> = {}) {
        const props = this.buildClickProperties(element);
        Object.assign(props, properties);
        this.track('$WebClick', props);
    }

    public trackAllHeatMap(element: HTMLElement, properties: Record<string, any> = {}) {
        const props = this.buildClickProperties(element);
        Object.assign(props, properties);
        this.track('$WebClick', props);
    }

    private buildClickProperties(element: HTMLElement): Record<string, any> {
        return {
            $element_id: element.id,
            $element_class_name: element.className,
            $element_content: this.getElementContent(element),
            $element_type: element.tagName,
            $element_selector: this.getSelector(element),
            $url: window.location.href,
            $title: document.title
        };
    }

    private getElementContent(element: HTMLElement): string {
        if (element.tagName === 'INPUT' || element.tagName === 'TEXTAREA') {
            return (element as any).value || '';
        }
        return element.innerText || '';
    }

    private getSelector(element: HTMLElement): string {
        if (this.config.heatmap && this.config.heatmap.element_selector !== 'not_use_id' && element.id) {
            return '#' + element.id;
        }
        if (element.className && typeof element.className === 'string') {
            return '.' + element.className.split(' ').join('.');
        }
        return element.tagName.toLowerCase();
    }

    // --- Tracking ---

    public track(eventName: string, properties: Record<string, any> = {}, type: string = 'track') {
        // Resolve dynamic properties
        const dynamicProps: Record<string, any> = {};
        for (const key in this.dynamicProperties) {
            try {
                const val = this.dynamicProperties[key]();
                if (this.config.debug) {
                     this.logger.info(`Dynamic Property Evaluated: key=${key}, val=${val}`);
                }
                if (val !== undefined && typeof val !== 'function') { // Simple check
                    dynamicProps[key] = val;
                }
            } catch (e) {
                // Ignore error
            }
        }

        const originEventData: EventData = {
            event: eventName,
            type: type as any, // Relax type check for custom types like track_id_bind
            properties: this.applyStringLimit({
                ...this.commonProperties,
                ...dynamicProps,
                ...properties,
                $time: Date.now(),
            }),
            time: Date.now(),
            distinct_id: this.loginId || this.anonymousId,
            anonymous_id: this.anonymousId,
            login_id: this.loginId || undefined,
            // Add identities field for full user association
            identities: {
                $identity_anonymous_id: this.anonymousId,
                $identity_cookie_id: this.anonymousId,
                ...(this.loginId ? { $identity_login_id: this.loginId } : {}),
                ...this.identities
            }
        } as any; // Cast to any to allow extra fields like identities

        this.logger.info(`Track Event: ${eventName}`, originEventData);
        
        const eventData = {
            event_type: eventName,
            event_data: JSON.stringify(originEventData)
        };

        this.send(eventData);
    }

    public getPresetProperties(): Record<string, any> {
        return {
            $url: window.location.href,
            $title: document.title,
            $referrer: document.referrer,
            $screen_width: window.screen.width,
            $screen_height: window.screen.height,
            $sdk_version: '1.0.0'
        };
    }

    private send(data: any) {
        const type = this.config.send_type || 'beacon';
        if (type !== 'sls') {
            const url = this.config.server_url;
            if (!url) {
                this.logger.warn('Server URL not configured. Dropping event.');
                return;
            }
        } else {
            if (!this.isSLSConfigValid()) {
                this.logger.warn('SLS config not valid. Dropping event.');
                return;
            }
        }
        const enqueue = () => {
            this.queue.push(data);
            if (!this.processing) {
                this.processing = true;
                const delay = this.config.queue_timeout || 0;
                setTimeout(() => this.flush(), delay);
            }
        };

        enqueue();
    }

    private flush() {
        const next = this.queue.shift();
        if (!next) {
            this.processing = false;
            return;
        }
        const type = this.config.send_type || 'beacon';

        const payload = JSON.stringify(next);
        const onDone = () => {
            if (this.queue.length > 0) {
                const delay = this.config.queue_timeout || 0;
                setTimeout(() => this.flush(), delay);
            } else {
                this.processing = false;
            }
        };

        if (type === 'sls') {
            this.sendSLS(next, onDone);
            return;
        }

        const url = this.config.server_url;
        if (type === 'beacon') {
            const blob = new Blob([payload], { type: 'application/json' });
            const ok = navigator.sendBeacon(url, blob);
            if (!ok) {
                this.sendAjax(url, payload).finally(onDone);
            } else {
                onDone();
            }
            return;
        }

        if (type === 'ajax') {
            this.sendAjax(url, payload).finally(onDone);
            return;
        }

        if (type === 'image') {
            try {
                const img = new Image();
                img.onload = () => onDone();
                img.onerror = () => onDone();
                const q = encodeURIComponent(payload);
                img.src = `${url}?data=${q}`;
            } catch {
                onDone();
            }
            return;
        }

        this.sendAjax(url, payload).finally(onDone);
    }

    private isSLSConfigValid(): boolean {
        const c = this.config.sls;
        if (!c) return false;
        if (c.endpoint) return true;
        return !!(c.project && c.logstore && c.region);
    }

    private buildSLSUrl(data: EventData): string {
        const c = this.config.sls!;
        const base = c.endpoint ? c.endpoint : `https://${c.project}.${c.region}.log.aliyuncs.com`;
        const path = `/logstores/${c.logstore}/track`;
        const params: Record<string, any> = { APIVersion: '0.6.0', __topic__: data.event };
        const props: Record<string, any> = { ...data.properties, distinct_id: data.distinct_id, anonymous_id: data.anonymous_id };
        for (const k in props) {
            const v = props[k];
            if (v === undefined || v === null) continue;
            params[k] = typeof v === 'object' ? JSON.stringify(v) : v;
        }
        const qs = this.toQuery(params);
        return `${base}${path}?${qs}`;
    }

    private toQuery(params: Record<string, any>): string {
        const pairs: string[] = [];
        for (const k in params) {
            const v = params[k];
            pairs.push(encodeURIComponent(k) + '=' + encodeURIComponent(String(v)));
        }
        return pairs.join('&');
    }

    private sendSLS(data: any, onDone: Function) {
        const c = this.config.sls!;
        // Handle wrapped data if present
        let eventData = data;
        if (data.event_data && typeof data.event_data === 'string') {
            try {
                eventData = JSON.parse(data.event_data);
            } catch {
                // Ignore parse error, maybe log?
            }
        }
        
        const method = c.method || 'get';
        if (method === 'get') {
            try {
                const url = this.buildSLSUrl(eventData);
                const img = new Image();
                img.onload = () => onDone();
                img.onerror = () => onDone();
                img.src = url;
            } catch {
                onDone();
            }
            return;
        }
        const url = (c.endpoint ? c.endpoint : `https://${c.project}.${c.region}.log.aliyuncs.com`) + `/logstores/${c.logstore}/track?APIVersion=0.6.0`;
        const payload = JSON.stringify({ __topic__: eventData.event, ...eventData.properties, distinct_id: eventData.distinct_id, anonymous_id: eventData.anonymous_id });
        const controller = typeof AbortController !== 'undefined' ? new AbortController() : undefined as any;
        const timeout = this.config.datasend_timeout || 8000;
        const timer = controller ? setTimeout(() => controller.abort(), timeout) : null;
        fetch(url, {
            method: 'POST',
            body: payload,
            headers: { 'Content-Type': 'application/json' },
            keepalive: true,
            signal: controller ? controller.signal : undefined
        }).catch(() => {}).finally(() => {
            if (timer) clearTimeout(timer as any);
            onDone();
        });
    }

    private sendAjax(url: string, payload: string) {
        const controller = typeof AbortController !== 'undefined' ? new AbortController() : undefined as any;
        const timeout = this.config.datasend_timeout || 8000;
        const timer = controller ? setTimeout(() => controller.abort(), timeout) : null;
        return fetch(url, {
            method: 'POST',
            body: payload,
            headers: { 'Content-Type': 'application/json' },
            keepalive: true,
            signal: controller ? controller.signal : undefined
        }).catch(err => {
            this.logger.error('Failed to send event', err);
        }).finally(() => {
            if (timer) clearTimeout(timer as any);
        });
    }

    private storeSet(key: string, value: string) {
        if (this.config.cross_subdomain) {
            const domain = this.getRootDomain();
            if (domain) {
                document.cookie = `${key}=${encodeURIComponent(value)};path=/;domain=.${domain}`;
                return;
            }
        }
        Storage.set(key, value);
    }

    private storeRemove(key: string) {
        if (this.config.cross_subdomain) {
            const domain = this.getRootDomain();
            if (domain) {
                document.cookie = `${key}=;expires=Thu, 01 Jan 1970 00:00:00 GMT;path=/;domain=.${domain}`;
                return;
            }
        }
        Storage.remove(key);
    }

    private getRootDomain(): string | null {
        const host = window.location.hostname;
        if (/^\d+\.\d+\.\d+\.\d+$/.test(host) || host === 'localhost') return null;
        const parts = host.split('.');
        if (parts.length <= 2) return host;
        return parts.slice(parts.length - 2).join('.');
    }

    private parseSourceAttribution(): Record<string, any> {
        const url = new URL(window.location.href);
        const qp = url.searchParams;
        const props: Record<string, any> = {};
        const utms = ['utm_source','utm_medium','utm_campaign','utm_term','utm_content'];
        utms.forEach(k => {
            const v = qp.get(k);
            if (v) props[k] = v;
        });
        if (Array.isArray(this.config.source_channel)) {
            this.config.source_channel.forEach(k => {
                const v = qp.get(k);
                if (v) props[k] = v;
            });
        }
        return props;
    }

    private applyStringLimit(props: Record<string, any>): Record<string, any> {
        const max = this.config.max_string_length || 1024;
        const out: Record<string, any> = {};
        for (const k in props) {
            const v = props[k];
            if (typeof v === 'string' && v.length > max) {
                out[k] = v.slice(0, max);
            } else {
                out[k] = v;
            }
        }
        return out;
    }
}

// Export a singleton instance by default, but allow class access
export const sdk = new WebSDK();
    
