import { Plugin } from '../core/types';
import { HeatmapConfig } from '../core/config';

export const AutoTrackPlugin: Plugin = {
    name: 'AutoTrack',
    install: (sdk: any) => {
        // Legacy autoTrack boolean support is handled in index.ts via plugin loading
        // Here we can access sdk.config.heatmap for advanced config
        const heatmapConfig: HeatmapConfig = sdk.config.heatmap || {};
        
        // --- Page View ---
        const trackPageView = () => {
            if (sdk.config.disablePageview) return;
            const props = {
                $url: window.location.href,
                $title: document.title,
                $path: window.location.pathname,
                $referrer: document.referrer
            };
            sdk.track('$pageview', props);
        };

        // Initial Load
        if (document.readyState === 'complete') {
            trackPageView();
        } else {
            window.addEventListener('load', trackPageView);
        }

        // SPA Support (History API)
        if (sdk.config.is_track_single_page) {
            const originalPushState = history.pushState;
            history.pushState = function (...args) {
                originalPushState.apply(this, args);
                // Wrap in timeout to ensure URL update
                setTimeout(trackPageView, 0);
            };

            const originalReplaceState = history.replaceState;
            history.replaceState = function (...args) {
                originalReplaceState.apply(this, args);
                setTimeout(trackPageView, 0);
            };

            window.addEventListener('popstate', trackPageView);
            window.addEventListener('hashchange', trackPageView);
        }

        // --- Web Click ---
        // Check legacy disableClick or heatmap config
        const isClickEnabled = !sdk.config.disableClick && (heatmapConfig.clickmap !== 'not_collect');
        
        if (isClickEnabled) {
            document.addEventListener('click', (e: MouseEvent) => {
                const heatmapConfigLocal: HeatmapConfig = sdk.config.heatmap || {};
                const target = e.target as HTMLElement;
                // Page filter: collect_url
                if (heatmapConfigLocal.collect_url && !heatmapConfigLocal.collect_url()) {
                    return;
                }
                
                // 1. Check if element should be collected (heatmap.collect_element)
                if (heatmapConfigLocal.collect_element && !heatmapConfigLocal.collect_element(target)) {
                    return;
                }

                // 2. Identify clickable element
                let elementToTrack: HTMLElement | null = null;
                
                // Check if target itself is trackable
                if (isTrackable(target, heatmapConfigLocal)) {
                    elementToTrack = target;
                } else {
                    // Traverse up to find trackable parent
                    let current = target.parentElement;
                    while (current && current !== document.body) {
                        if (isTrackable(current, heatmapConfigLocal)) {
                            elementToTrack = current;
                            break;
                        }
                        current = current.parentElement;
                    }
                }

                if (!elementToTrack) return;

                // 3. Build Properties
                const props: Record<string, any> = {
                    $element_id: elementToTrack.id,
                    $element_class_name: elementToTrack.className,
                    $element_content: getElementContent(elementToTrack, heatmapConfigLocal),
                    $element_type: elementToTrack.tagName,
                    $element_selector: getSelector(elementToTrack, heatmapConfigLocal),
                    $page_x: e.pageX,
                    $page_y: e.pageY,
                    $url: window.location.href,
                    $title: document.title
                };

                // 4. Custom Properties (heatmap.custom_property)
                if (heatmapConfigLocal.custom_property) {
                    const customProps = heatmapConfigLocal.custom_property(elementToTrack);
                    if (customProps) {
                        Object.assign(props, customProps);
                    }
                }

                sdk.track('$WebClick', props);
            }, true);
        }

        // --- Web Stay (Duration) ---
        const isStayEnabled = !sdk.config.disableStay && (heatmapConfig.scroll_notice_map !== 'not_collect');
        if (isStayEnabled) {
            let lastStart = Date.now();
            let inactivityTimer: any = null;
            let totalStayMs = 0;
            const delay = typeof heatmapConfig.scroll_delay_time === 'number' ? heatmapConfig.scroll_delay_time : 4000;
            const maxDurationSec = typeof heatmapConfig.scroll_event_duration === 'number' ? heatmapConfig.scroll_event_duration : 18000;

            const emitStay = () => {
                const now = Date.now();
                const duration = now - lastStart;
                if (duration >= delay) {
                    totalStayMs += duration;
                    const capped = Math.min(totalStayMs, maxDurationSec * 1000);
                    sdk.track('$WebStay', {
                        $duration: capped,
                        $url: window.location.href,
                        $title: document.title
                    });
                    lastStart = now;
                }
            };

            const scheduleInactivity = () => {
                if (inactivityTimer) clearTimeout(inactivityTimer);
                inactivityTimer = setTimeout(emitStay, delay);
            };

            window.addEventListener('scroll', () => {
                scheduleInactivity();
            }, { passive: true });

            // Unload or tab hidden: flush
            const flush = () => {
                emitStay();
            };
            window.addEventListener('beforeunload', flush);
            document.addEventListener('visibilitychange', () => {
                if (document.visibilityState === 'hidden') {
                    flush();
                } else {
                    lastStart = Date.now();
                    scheduleInactivity();
                }
            });
            // Initial schedule
            scheduleInactivity();
        }
    }
};

// Helper: Check if element is trackable based on config
function isTrackable(element: HTMLElement, config: HeatmapConfig): boolean {
    const tagName = element.tagName.toLowerCase();
    
    // 1. Check data-sensors-click attribute
    if (element.hasAttribute('data-sensors-click')) return true;

    // 1.1 track_attr attributes
    if (Array.isArray(config.track_attr)) {
        for (const attr of config.track_attr) {
            if (element.hasAttribute(attr)) return true;
        }
    }

    // 2. Default tags
    if (['a', 'button', 'input', 'textarea'].includes(tagName)) return true;

    // 3. Configured tags (collect_tags) with optional max_level
    if (config.collect_tags && config.collect_tags[tagName]) {
        const rule = config.collect_tags[tagName] as any;
        if (rule === true) {
            return true;
        }
        if (typeof rule === 'object' && typeof rule.max_level === 'number') {
            // Count depth from element to document.body
            let depth = 0;
            let current: HTMLElement | null = element;
            while (current && current !== document.body && depth <= rule.max_level) {
                current = current.parentElement;
                depth++;
            }
            return depth <= rule.max_level + 1; // within limit
        }
    }

    return false;
}

// Helper: Get Element Content
function getElementContent(element: HTMLElement, config: HeatmapConfig): string {
    // Check if input collection is allowed
    if (element.tagName === 'INPUT' || element.tagName === 'TEXTAREA') {
        if (config.collect_input && config.collect_input(element)) {
            return (element as any).value || '';
        }
        return '';
    }
    return element.innerText || '';
}

// Helper: Get Selector
function getSelector(element: HTMLElement, config: HeatmapConfig): string {
    if (config.element_selector !== 'not_use_id' && element.id) {
        return '#' + element.id;
    }
    if (element.className && typeof element.className === 'string') {
        return '.' + element.className.split(' ').join('.');
    }
    return element.tagName.toLowerCase();
}
