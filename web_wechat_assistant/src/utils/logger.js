/**
 * 日志工具 - 统一的日志管理
 */

class Logger {
    constructor(prefix = '[微信助手]') {
        this.prefix = prefix;
        this.levels = {
            DEBUG: 0,
            INFO: 1,
            WARN: 2,
            ERROR: 3
        };
        this.currentLevel = this.levels.INFO;
    }
    
    setLevel(level) {
        if (typeof level === 'string') {
            this.currentLevel = this.levels[level.toUpperCase()] || this.levels.INFO;
        } else {
            this.currentLevel = level;
        }
    }
    
    debug(message, ...args) {
        if (this.currentLevel <= this.levels.DEBUG) {
            console.debug(`${this.prefix} [DEBUG]`, message, ...args);
            this.sendToBackground('DEBUG', message, args);
        }
    }
    
    info(message, ...args) {
        if (this.currentLevel <= this.levels.INFO) {
            console.info(`${this.prefix} [INFO]`, message, ...args);
            this.sendToBackground('INFO', message, args);
        }
    }
    
    warn(message, ...args) {
        if (this.currentLevel <= this.levels.WARN) {
            console.warn(`${this.prefix} [WARN]`, message, ...args);
            this.sendToBackground('WARN', message, args);
        }
    }
    
    error(message, ...args) {
        if (this.currentLevel <= this.levels.ERROR) {
            console.error(`${this.prefix} [ERROR]`, message, ...args);
            this.sendToBackground('ERROR', message, args);
        }
    }
    
    sendToBackground(level, message, extra) {
        try {
            if (typeof chrome !== 'undefined' && chrome.runtime) {
                chrome.runtime.sendMessage({
                    action: 'logMessage',
                    data: {
                        level,
                        message,
                        extra,
                        timestamp: new Date().toISOString()
                    }
                }).catch(() => {
                    // 忽略错误，可能是后台脚本未加载
                });
            }
        } catch (error) {
            // 忽略错误
        }
    }
}

// 创建全局日志实例
const logger = new Logger();

// 导出日志实例
if (typeof window !== 'undefined') {
    window.Logger = Logger;
    window.logger = logger;
}