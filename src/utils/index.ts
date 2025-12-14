
export const generateUUID = (): string => {
  let d = new Date().getTime();
  let d2 = ((typeof performance !== 'undefined') && performance.now && (performance.now() * 1000)) || 0;
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
      let r = Math.random() * 16;
      if (d > 0) {
          r = (d + r) % 16 | 0;
          d = Math.floor(d / 16);
      } else {
          r = (d2 + r) % 16 | 0;
          d2 = Math.floor(d2 / 16);
      }
      return (c === 'x' ? r : (r & 0x3 | 0x8)).toString(16);
  });
};

export class Logger {
    private enabled: boolean = false;

    constructor(enabled: boolean = false) {
        this.enabled = enabled;
    }

    enable() {
        this.enabled = true;
    }

    disable() {
        this.enabled = false;
    }

    info(...args: any[]) {
        if (this.enabled) {
            console.log('[WebSDK]', ...args);
        }
    }

    error(...args: any[]) {
        if (this.enabled) {
            console.error('[WebSDK]', ...args);
        }
    }

    warn(...args: any[]) {
        if (this.enabled) {
            console.warn('[WebSDK]', ...args);
        }
    }
}

export const Storage = {
    get(key: string): string | null {
        return localStorage.getItem(key);
    },
    set(key: string, value: string): void {
        localStorage.setItem(key, value);
    },
    remove(key: string): void {
        localStorage.removeItem(key);
    }
}
