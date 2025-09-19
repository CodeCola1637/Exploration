/**
 * DOM工具 - DOM操作相关的工具函数
 */

class DOMUtils {
    /**
     * 等待元素出现
     * @param {string} selector - CSS选择器
     * @param {number} timeout - 超时时间（毫秒）
     * @param {Element} parent - 父元素，默认为document
     * @returns {Promise<Element>}
     */
    static waitForElement(selector, timeout = 10000, parent = document) {
        return new Promise((resolve, reject) => {
            const element = parent.querySelector(selector);
            if (element) {
                resolve(element);
                return;
            }
            
            const observer = new MutationObserver((mutations) => {
                const element = parent.querySelector(selector);
                if (element) {
                    observer.disconnect();
                    resolve(element);
                }
            });
            
            observer.observe(parent, {
                childList: true,
                subtree: true
            });
            
            setTimeout(() => {
                observer.disconnect();
                reject(new Error(`Element ${selector} not found within ${timeout}ms`));
            }, timeout);
        });
    }
    
    /**
     * 等待元素消失
     * @param {string} selector - CSS选择器
     * @param {number} timeout - 超时时间（毫秒）
     * @param {Element} parent - 父元素，默认为document
     * @returns {Promise<void>}
     */
    static waitForElementToDisappear(selector, timeout = 10000, parent = document) {
        return new Promise((resolve, reject) => {
            const element = parent.querySelector(selector);
            if (!element) {
                resolve();
                return;
            }
            
            const observer = new MutationObserver((mutations) => {
                const element = parent.querySelector(selector);
                if (!element) {
                    observer.disconnect();
                    resolve();
                }
            });
            
            observer.observe(parent, {
                childList: true,
                subtree: true
            });
            
            setTimeout(() => {
                observer.disconnect();
                reject(new Error(`Element ${selector} still exists after ${timeout}ms`));
            }, timeout);
        });
    }
    
    /**
     * 查找元素（支持多个选择器）
     * @param {string[]} selectors - CSS选择器数组
     * @param {Element} parent - 父元素，默认为document
     * @returns {Element|null}
     */
    static findElement(selectors, parent = document) {
        for (const selector of selectors) {
            const element = parent.querySelector(selector);
            if (element && element.offsetParent !== null) {
                return element;
            }
        }
        return null;
    }
    
    /**
     * 查找所有元素（支持多个选择器）
     * @param {string[]} selectors - CSS选择器数组
     * @param {Element} parent - 父元素，默认为document
     * @returns {Element[]}
     */
    static findElements(selectors, parent = document) {
        const elements = [];
        for (const selector of selectors) {
            const found = parent.querySelectorAll(selector);
            elements.push(...Array.from(found).filter(el => el.offsetParent !== null));
        }
        return elements;
    }
    
    /**
     * 模拟点击事件
     * @param {Element} element - 要点击的元素
     * @param {Object} options - 点击选项
     */
    static simulateClick(element, options = {}) {
        const event = new MouseEvent('click', {
            bubbles: true,
            cancelable: true,
            view: window,
            ...options
        });
        
        element.dispatchEvent(event);
    }
    
    /**
     * 模拟输入事件
     * @param {Element} element - 输入元素
     * @param {string} value - 输入值
     */
    static simulateInput(element, value) {
        // 设置焦点
        element.focus();
        
        // 清空现有内容
        if (element.contentEditable === 'true') {
            element.innerHTML = '';
            element.textContent = value;
        } else {
            element.value = value;
        }
        
        // 触发输入事件
        const inputEvent = new InputEvent('input', {
            bubbles: true,
            cancelable: true,
            inputType: 'insertText',
            data: value
        });
        
        element.dispatchEvent(inputEvent);
        
        // 触发change事件
        const changeEvent = new Event('change', {
            bubbles: true,
            cancelable: true
        });
        
        element.dispatchEvent(changeEvent);
    }
    
    /**
     * 模拟键盘事件
     * @param {Element} element - 目标元素
     * @param {string} key - 按键
     * @param {Object} options - 事件选项
     */
    static simulateKeyboard(element, key, options = {}) {
        const keyboardEvent = new KeyboardEvent('keydown', {
            bubbles: true,
            cancelable: true,
            key: key,
            code: key,
            ...options
        });
        
        element.dispatchEvent(keyboardEvent);
    }
    
    /**
     * 获取元素的文本内容（处理各种情况）
     * @param {Element} element - 目标元素
     * @returns {string}
     */
    static getTextContent(element) {
        if (!element) return '';
        
        // 尝试不同的文本获取方式
        return element.textContent?.trim() || 
               element.innerText?.trim() || 
               element.innerHTML?.replace(/<[^>]*>/g, '').trim() || 
               '';
    }
    
    /**
     * 检查元素是否可见
     * @param {Element} element - 目标元素
     * @returns {boolean}
     */
    static isVisible(element) {
        if (!element) return false;
        
        const style = window.getComputedStyle(element);
        return style.display !== 'none' && 
               style.visibility !== 'hidden' && 
               style.opacity !== '0' &&
               element.offsetParent !== null;
    }
    
    /**
     * 滚动到元素位置
     * @param {Element} element - 目标元素
     * @param {Object} options - 滚动选项
     */
    static scrollToElement(element, options = {}) {
        if (!element) return;
        
        element.scrollIntoView({
            behavior: 'smooth',
            block: 'center',
            inline: 'nearest',
            ...options
        });
    }
    
    /**
     * 创建观察器
     * @param {Element} target - 观察目标
     * @param {Function} callback - 回调函数
     * @param {Object} options - 观察选项
     * @returns {MutationObserver}
     */
    static createObserver(target, callback, options = {}) {
        const observer = new MutationObserver(callback);
        
        observer.observe(target, {
            childList: true,
            subtree: true,
            attributes: true,
            ...options
        });
        
        return observer;
    }
    
    /**
     * 延迟执行
     * @param {number} ms - 延迟时间（毫秒）
     * @returns {Promise<void>}
     */
    static delay(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }
    
    /**
     * 生成随机延迟
     * @param {number} min - 最小延迟（毫秒）
     * @param {number} max - 最大延迟（毫秒）
     * @returns {Promise<void>}
     */
    static randomDelay(min = 500, max = 2000) {
        const delay = Math.random() * (max - min) + min;
        return this.delay(delay);
    }
    
    /**
     * 检查页面是否加载完成
     * @returns {Promise<void>}
     */
    static waitForPageLoad() {
        return new Promise((resolve) => {
            if (document.readyState === 'complete') {
                resolve();
            } else {
                window.addEventListener('load', resolve, { once: true });
            }
        });
    }
}

// 导出工具类
if (typeof window !== 'undefined') {
    window.DOMUtils = DOMUtils;
}