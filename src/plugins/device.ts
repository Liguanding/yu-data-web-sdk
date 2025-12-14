import { Plugin } from '../core/types';

export const DeviceInfoPlugin: Plugin = {
    name: 'DeviceInfo',
    install: (sdk: any) => {
        const ua = navigator.userAgent;
        const width = window.screen.width;
        const height = window.screen.height;
        const language = navigator.language;
        
        let os = 'Unknown';
        if (ua.indexOf('Win') !== -1) os = 'Windows';
        else if (ua.indexOf('Mac') !== -1) os = 'MacOS';
        else if (ua.indexOf('Linux') !== -1) os = 'Linux';
        else if (ua.indexOf('Android') !== -1) os = 'Android';
        else if (ua.indexOf('like Mac') !== -1) os = 'iOS';

        let browser = 'Unknown';
        if (ua.indexOf('Chrome') !== -1) browser = 'Chrome';
        else if (ua.indexOf('Firefox') !== -1) browser = 'Firefox';
        else if (ua.indexOf('Safari') !== -1 && ua.indexOf('Chrome') === -1) browser = 'Safari';
        else if (ua.indexOf('Edge') !== -1) browser = 'Edge';

        const info = {
            $os: os,
            $browser: browser,
            $screen_width: width,
            $screen_height: height,
            $language: language,
            $user_agent: ua,
        };

        sdk.registerCommonProperties(info);
    }
};
