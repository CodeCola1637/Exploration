/**
 * 内容脚本 - 微信网页版消息监听和自动回复
 */

class WechatAssistant {
    constructor() {
        this.isEnabled = false;
        this.lastProcessedMessage = null;
        this.lastProcessedContent = null; // 防止重复处理相同内容
        this.messageObserver = null;
        this.processedMessages = new Set();
        this.messageReplyCount = new Map(); // 记录每条消息的回复次数
        this.chatLastReplyTime = new Map(); // 记录每个聊天的最后回复时间
        this.replyTemplates = [
            "收到你的消息了，稍后回复。",
            "我现在不在线，有急事请电话联系。",
            "谢谢你的消息，我会尽快回复。"
        ];
        this.replyInterval = 5000; // 每个聊天的回复间隔
        this.maxRepliesPerMessage = 2; // 每条消息最多回复2次
        this.isReplying = false; // 防止并发回复
        
        this.init();
    }
    
    async init() {
        try {
            console.log('[微信助手] 正在初始化...');
            
            // 等待页面加载完成
            await this.waitForWechatLoad();
            
            // 加载配置
            await this.loadConfig();
            
            // 启动消息监听
            this.startMonitoring();
            
            console.log('[微信助手] 初始化完成');
            
        } catch (error) {
            console.error('[微信助手] 初始化失败:', error);
        }
    }
    
    async waitForWechatLoad() {
        return new Promise((resolve) => {
            const checkLoad = () => {
                // 检查微信网页版是否加载完成
                const chatList = document.querySelector('.chat_list') || 
                                document.querySelector('[data-testid="chat-list"]') ||
                                document.querySelector('.contact_list') ||
                                document.querySelector('.chat-list') ||
                                document.querySelector('#chatList');
                
                if (chatList) {
                    console.log('[微信助手] 微信页面加载完成');
                    setTimeout(resolve, 2000); // 额外等待2秒确保完全加载
                } else {
                    setTimeout(checkLoad, 1000);
                }
            };
            
            checkLoad();
        });
    }
    
    async loadConfig() {
        try {
            const result = await chrome.storage.local.get(['wechat_assistant_config']);
            const config = result.wechat_assistant_config || {};
            
            this.isEnabled = config.enabled || false;
            this.replyTemplates = config.templates || this.replyTemplates;
            this.replyInterval = config.replyInterval || 30000;
            
            console.log('[微信助手] 配置加载完成:', config);
            
        } catch (error) {
            console.error('[微信助手] 配置加载失败:', error);
        }
    }
    
    startMonitoring() {
        if (!this.isEnabled) {
            console.log('[微信助手] 自动回复未启用');
            return;
        }
        
        console.log('[微信助手] 开始监听消息');
        
        // 监听消息区域的变化
        this.observeMessages();
        
        // 定期检查新消息
        this.startPeriodicCheck();
    }
    
    observeMessages() {
        // 查找消息容器
        const messageContainer = this.findMessageContainer();
        if (!messageContainer) {
            console.warn('[微信助手] 未找到消息容器，将定期重试');
            setTimeout(() => this.observeMessages(), 5000);
            return;
        }
        
        console.log('[微信助手] 找到消息容器，开始监听');
        
        // 创建观察器
        this.messageObserver = new MutationObserver((mutations) => {
            mutations.forEach((mutation) => {
                if (mutation.type === 'childList') {
                    mutation.addedNodes.forEach((node) => {
                        if (node.nodeType === Node.ELEMENT_NODE) {
                            this.checkForNewMessage(node);
                        }
                    });
                }
            });
        });
        
        // 开始观察
        this.messageObserver.observe(messageContainer, {
            childList: true,
            subtree: true
        });
    }
    
    findMessageContainer() {
        const selectors = [
            '.chat_bd',
            '.message_list',
            '[data-testid="message-list"]',
            '.chat-messages',
            '#chatArea .bd',
            '.chat_content .bd'
        ];
        
        for (const selector of selectors) {
            const element = document.querySelector(selector);
            if (element) {
                console.log(`[微信助手] 使用选择器找到消息容器: ${selector}`);
                return element;
            }
        }
        
        return null;
    }
    
    checkForNewMessage(node) {
        // 检查是否是新消息
        if (this.isIncomingMessage(node)) {
            const messageInfo = this.extractMessageInfo(node);
            if (messageInfo && !this.processedMessages.has(messageInfo.id)) {
                this.processedMessages.add(messageInfo.id);
                this.handleNewMessage(messageInfo);
            }
        }
    }
    
    isIncomingMessage(node) {
        // 更严格地检查是否是接收到的消息（不是自己发送的）
        
        // 1. 检查自己发送的消息标识
        const selfMessageSelectors = [
            '.message.me', // 自己发送的消息
            '.msg.me',
            '.chat_item.me',
            '.message.self',
            '.msg.self',
            '[data-testid="message-me"]',
            '.message-out', // 发出的消息
            '.msg-out',
            '.bubble-out'
        ];
        
        // 如果包含自己发送的消息标识，则不是接收消息
        for (const selector of selfMessageSelectors) {
            if (node.matches && node.matches(selector)) {
                console.log('[微信助手] 跳过自己发送的消息 (CSS类匹配)');
                return false;
            }
            if (node.querySelector && node.querySelector(selector)) {
                console.log('[微信助手] 跳过自己发送的消息 (子元素匹配)');
                return false;
            }
        }
        
        // 2. 检查消息位置（右侧通常是自己发送的）
        const style = window.getComputedStyle(node);
        if (style.textAlign === 'right' || style.float === 'right') {
            console.log('[微信助手] 跳过右侧消息（可能是自己发送的）');
            return false;
        }
        
        // 3. 检查消息内容是否是自动回复模板
        const content = node.textContent || node.innerText || '';
        const autoReplyKeywords = [
            '收到你的消息了',
            '我现在不在线',
            '谢谢你的消息',
            '稍后回复',
            '有急事请电话联系',
            '我会尽快回复'
        ];
        
        for (const keyword of autoReplyKeywords) {
            if (content.includes(keyword)) {
                console.log('[微信助手] 跳过自动回复消息内容');
                return false;
            }
        }
        
        // 4. 检查是否是消息元素
        const incomingSelectors = [
            '.message',
            '.msg',
            '.chat_item',
            '[data-testid="message"]',
            '.bubble',
            '.message-in', // 接收的消息
            '.msg-in',
            '.bubble-in'
        ];
        
        for (const selector of incomingSelectors) {
            if (node.matches && node.matches(selector)) {
                console.log('[微信助手] 识别为接收消息');
                return true;
            }
        }
        
        return false;
    }
    
    extractMessageInfo(node) {
        try {
            // 提取消息内容
            const contentSelectors = [
                '.message_content',
                '.msg_content',
                '.bubble_content',
                '.text',
                '[data-testid="message-text"]'
            ];
            
            let content = '';
            for (const selector of contentSelectors) {
                const contentElement = node.querySelector(selector);
                if (contentElement) {
                    content = contentElement.textContent || contentElement.innerText || '';
                    break;
                }
            }
            
            if (!content) {
                content = node.textContent || node.innerText || '';
            }
            
            content = content.trim();
            
            if (!content) {
                return null;
            }
            
            // 生成稳定的消息ID - 基于内容和时间戳
            const timeElement = node.querySelector('.time, .timestamp, [data-time]');
            let timestamp = new Date().toISOString();
            
            if (timeElement) {
                const timeText = timeElement.textContent || timeElement.getAttribute('data-time');
                if (timeText) {
                    timestamp = timeText;
                }
            }
            
            // 使用安全的消息ID生成方法（支持中文字符）
            const messageId = this.generateSafeMessageId(content, timestamp);
            
            return {
                id: messageId,
                content: content,
                timestamp: timestamp,
                sender: {
                    name: '未知用户',
                    type: 'individual'
                }
            };
            
        } catch (error) {
            console.error('[微信助手] 提取消息信息失败:', error);
            return null;
        }
    }
    
    // 生成安全的消息ID，支持中文字符
    generateSafeMessageId(content, timestamp) {
        try {
            // 使用简单哈希算法处理中文字符
            const combined = `${content}_${timestamp}`;
            let hash = 0;
            
            for (let i = 0; i < combined.length; i++) {
                const char = combined.charCodeAt(i);
                hash = ((hash << 5) - hash) + char;
                hash = hash & hash; // 转换为32位整数
            }
            
            // 转换为正数并生成ID
            const positiveHash = Math.abs(hash).toString(36);
            const timeHash = Date.now().toString(36);
            
            return `msg_${positiveHash}_${timeHash}`;
        } catch (error) {
            // 备用方案：使用时间戳和随机数
            console.warn('[微信助手] 消息ID生成失败，使用备用方案:', error);
            return `msg_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
        }
    }
    
    async handleNewMessage(messageInfo) {
        try {
            console.log('[微信助手] 收到新消息:', messageInfo);
            
            // 检查是否需要自动回复
            if (!this.shouldAutoReply(messageInfo)) {
                console.log('[微信助手] 根据策略，不需要自动回复');
                return;
            }
            
            // 防止并发回复
            if (this.isReplying) {
                console.log('[微信助手] 正在回复中，跳过此消息');
                return;
            }
            
            this.isReplying = true;
            
            // 生成回复内容
            const replyContent = this.generateReply(messageInfo);
            if (!replyContent) {
                console.log('[微信助手] 未能生成回复内容');
                this.isReplying = false;
                return;
            }
            
            // 延迟发送回复，模拟真实用户行为
            const delay = 2000 + Math.random() * 3000; // 2-5秒随机延迟
            setTimeout(async () => {
                const success = await this.sendReply(replyContent);
                if (success) {
                    console.log('[微信助手] 自动回复发送成功:', replyContent);
                    
                    // 更新当前聊天的最后回复时间
                    const chatId = this.getCurrentChatId();
                    this.chatLastReplyTime.set(chatId, Date.now());
                    console.log(`[微信助手] 更新聊天 ${chatId} 的回复时间`);
                    
                    // 更新消息回复计数
                    const messageKey = `${messageInfo.content}_${messageInfo.timestamp}`;
                    const currentCount = this.messageReplyCount.get(messageKey) || 0;
                    this.messageReplyCount.set(messageKey, currentCount + 1);
                    
                    console.log(`[微信助手] 消息回复计数: ${currentCount + 1}/${this.maxRepliesPerMessage}`);
                    
                    // 记录回复
                    this.logReply(messageInfo, replyContent);
                } else {
                    console.error('[微信助手] 自动回复发送失败');
                }
                
                this.isReplying = false;
            }, delay);
            
        } catch (error) {
            console.error('[微信助手] 处理消息失败:', error);
            this.isReplying = false;
        }
    }
    
    shouldAutoReply(messageInfo) {
        // 获取当前聊天标识
        const chatId = this.getCurrentChatId();
        
        // 检查当前聊天的回复间隔（每个聊天独立计算）
        const now = Date.now();
        const lastReplyTime = this.chatLastReplyTime.get(chatId) || 0;
        if (now - lastReplyTime < this.replyInterval) {
            console.log(`[微信助手] 聊天 ${chatId} 回复间隔未到，跳过回复`);
            return false;
        }
        
        // 检查每条消息的回复次数限制
        const messageKey = `${messageInfo.content}_${messageInfo.timestamp}`;
        const currentReplyCount = this.messageReplyCount.get(messageKey) || 0;
        
        if (currentReplyCount >= this.maxRepliesPerMessage) {
            console.log(`[微信助手] 消息已回复${currentReplyCount}次，达到上限，跳过回复`);
            return false;
        }
        
        // 检查消息内容
        const content = messageInfo.content.toLowerCase();
        
        // 跳过系统消息
        if (content.includes('撤回了一条消息') || 
            content.includes('加入了群聊') || 
            content.includes('退出了群聊') ||
            content.includes('拍了拍') ||
            content.includes('红包') ||
            content.includes('转账')) {
            return false;
        }
        
        // 跳过空消息或特殊消息
        if (!content || content.length < 1) {
            return false;
        }
        
        return true;
    }
    
    // 获取当前聊天的唯一标识
    getCurrentChatId() {
        try {
            // 尝试多种方式获取当前聊天标识
            
            // 方法1: 查找当前激活的聊天项
            const activeChatSelectors = [
                '.chat_item.active',
                '.contact_item.active',
                '.chat-item.active',
                '.conversation.active',
                '[data-testid="chat-item"].active'
            ];
            
            for (const selector of activeChatSelectors) {
                const activeChat = document.querySelector(selector);
                if (activeChat) {
                    // 尝试获取聊天名称或ID
                    const nameElement = activeChat.querySelector('.chat_name, .contact_name, .nickname, .username');
                    if (nameElement) {
                        const chatName = nameElement.textContent.trim();
                        if (chatName) {
                            return `chat_${chatName}`;
                        }
                    }
                    
                    // 使用元素的data属性或其他标识
                    const chatId = activeChat.getAttribute('data-id') || 
                                  activeChat.getAttribute('data-chat-id') ||
                                  activeChat.getAttribute('id');
                    if (chatId) {
                        return `chat_${chatId}`;
                    }
                }
            }
            
            // 方法2: 从URL或页面标题获取
            const url = window.location.href;
            const urlMatch = url.match(/chat[=/]([^&?/]+)/);
            if (urlMatch) {
                return `chat_${urlMatch[1]}`;
            }
            
            // 方法3: 查找聊天标题
            const titleSelectors = [
                '.chat_title',
                '.conversation_title',
                '.chat-header .title',
                '[data-testid="chat-title"]'
            ];
            
            for (const selector of titleSelectors) {
                const titleElement = document.querySelector(selector);
                if (titleElement) {
                    const title = titleElement.textContent.trim();
                    if (title) {
                        return `chat_${title}`;
                    }
                }
            }
            
            // 备用方案: 使用默认标识
            return 'chat_default';
            
        } catch (error) {
            console.warn('[微信助手] 获取聊天ID失败:', error);
            return 'chat_default';
        }
    }
    
    generateReply(messageInfo) {
        // 简单的回复逻辑
        const content = messageInfo.content.toLowerCase();
        
        // 根据消息内容选择合适的回复
        if (content.includes('你好') || content.includes('在吗') || content.includes('hi')) {
            return "你好！我现在不在线，稍后会回复你。";
        } else if (content.includes('谢谢') || content.includes('感谢')) {
            return "不客气！有其他问题随时联系我。";
        } else if (content.includes('？') || content.includes('?')) {
            return "收到你的问题了，我需要时间思考一下，稍后回复。";
        } else {
            // 随机选择一个模板回复
            const randomIndex = Math.floor(Math.random() * this.replyTemplates.length);
            return this.replyTemplates[randomIndex];
        }
    }
    
    async sendReply(replyContent) {
        try {
            // 查找输入框
            const inputBox = this.findInputBox();
            if (!inputBox) {
                console.error('[微信助手] 未找到输入框');
                return false;
            }
            
            console.log('[微信助手] 找到输入框，准备发送回复');
            
            // 模拟用户输入
            await this.simulateTyping(inputBox, replyContent);
            
            // 等待一下让输入生效
            await new Promise(resolve => setTimeout(resolve, 500));
            
            // 查找发送按钮并点击
            const sendButton = this.findSendButton();
            if (!sendButton) {
                console.error('[微信助手] 未找到发送按钮');
                return false;
            }
            
            console.log('[微信助手] 找到发送按钮，准备发送');
            
            // 点击发送按钮
            sendButton.click();
            
            return true;
            
        } catch (error) {
            console.error('[微信助手] 发送回复时出错:', error);
            return false;
        }
    }
    
    findInputBox() {
        // 尝试多种选择器来找到输入框
        const selectors = [
            '[data-testid="input-box"]',
            '.input_area .input',
            '#editArea',
            '[contenteditable="true"]',
            '.chat_input_area textarea',
            '.input_box .input',
            '.chat-input textarea',
            '.message-input',
            '#chatTextarea'
        ];
        
        for (const selector of selectors) {
            const element = document.querySelector(selector);
            if (element && element.offsetParent !== null) {
                console.log(`[微信助手] 使用选择器找到输入框: ${selector}`);
                return element;
            }
        }
        
        console.warn('[微信助手] 未找到输入框');
        return null;
    }
    
    findSendButton() {
        // 尝试多种选择器来找到发送按钮
        const selectors = [
            '[data-testid="send-button"]',
            '.btn_send',
            '.send_btn',
            'button[title="发送"]',
            '.chat_input_area .btn',
            '.send-button',
            'button:contains("发送")',
            '.chat-send-btn'
        ];
        
        for (const selector of selectors) {
            const element = document.querySelector(selector);
            if (element && element.offsetParent !== null) {
                console.log(`[微信助手] 使用选择器找到发送按钮: ${selector}`);
                return element;
            }
        }
        
        // 尝试通过文本内容查找
        const buttons = document.querySelectorAll('button');
        for (const button of buttons) {
            if (button.textContent.includes('发送') || button.title === '发送') {
                console.log('[微信助手] 通过文本内容找到发送按钮');
                return button;
            }
        }
        
        console.warn('[微信助手] 未找到发送按钮');
        return null;
    }
    
    async simulateTyping(inputBox, text) {
        try {
            // 设置焦点
            inputBox.focus();
            
            // 清空输入框
            if (inputBox.contentEditable === 'true') {
                inputBox.innerHTML = '';
                inputBox.textContent = text;
            } else {
                inputBox.value = text;
            }
            
            // 触发输入事件
            const events = ['input', 'change', 'keyup'];
            events.forEach(eventType => {
                const event = new Event(eventType, { bubbles: true });
                inputBox.dispatchEvent(event);
            });
            
            console.log('[微信助手] 模拟输入完成:', text);
            
        } catch (error) {
            console.error('[微信助手] 模拟输入失败:', error);
        }
    }
    
    startPeriodicCheck() {
        // 每60秒检查一次是否有新消息（大幅降低频率，避免重复处理）
        setInterval(() => {
            if (this.isEnabled) {
                this.checkForMissedMessages();
            }
        }, 60000);
    }
    
    checkForMissedMessages() {
        // 检查是否有遗漏的消息 - 只在MutationObserver失效时作为备用
        const messageContainer = this.findMessageContainer();
        if (!messageContainer) return;
        
        // 只检查最近5分钟内的消息，避免处理历史消息
        const fiveMinutesAgo = Date.now() - 5 * 60 * 1000;
        const messages = messageContainer.querySelectorAll('.message, .msg, .chat_item');
        
        // 只检查最后3条消息
        const recentMessages = Array.from(messages).slice(-3);
        
        for (const message of recentMessages) {
            if (this.isIncomingMessage(message)) {
                const messageInfo = this.extractMessageInfo(message);
                if (messageInfo && !this.processedMessages.has(messageInfo.id)) {
                    // 检查消息时间，避免处理旧消息
                    const messageTime = new Date(messageInfo.timestamp).getTime();
                    if (messageTime > fiveMinutesAgo) {
                        this.processedMessages.add(messageInfo.id);
                        console.log('[微信助手] 定期检查发现新消息:', messageInfo.content);
                        this.handleNewMessage(messageInfo);
                    }
                }
            }
        }
    }
    
    async logReply(messageInfo, replyContent) {
        try {
            const replyLog = {
                id: Date.now().toString(),
                originalMessage: messageInfo,
                replyContent: replyContent,
                timestamp: new Date().toISOString(),
                type: 'auto'
            };
            
            // 保存到本地存储
            const result = await chrome.storage.local.get(['wechat_reply_logs']);
            const logs = result.wechat_reply_logs || [];
            logs.push(replyLog);
            
            // 只保留最近100条记录
            if (logs.length > 100) {
                logs.splice(0, logs.length - 100);
            }
            
            await chrome.storage.local.set({ wechat_reply_logs: logs });
            
        } catch (error) {
            console.error('[微信助手] 记录回复失败:', error);
        }
    }
    
    // 公共方法，供popup调用
    async toggleEnabled() {
        this.isEnabled = !this.isEnabled;
        
        const config = { enabled: this.isEnabled };
        await chrome.storage.local.set({ wechat_assistant_config: config });
        
        if (this.isEnabled) {
            this.startMonitoring();
        } else {
            if (this.messageObserver) {
                this.messageObserver.disconnect();
                this.messageObserver = null;
            }
        }
        
        console.log(`[微信助手] 自动回复已${this.isEnabled ? '启用' : '禁用'}`);
        return this.isEnabled;
    }
    
    getStatus() {
        return {
            enabled: this.isEnabled,
            monitoring: this.messageObserver !== null,
            lastMessage: this.lastProcessedMessage,
            processedCount: this.processedMessages.size,
            chatCount: this.chatLastReplyTime.size
        };
    }
}

// 初始化助手
let wechatAssistant;

// 等待DOM加载完成
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
        wechatAssistant = new WechatAssistant();
    });
} else {
    wechatAssistant = new WechatAssistant();
}

// 监听来自popup的消息
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request.action === 'toggleEnabled') {
        wechatAssistant.toggleEnabled().then(enabled => {
            sendResponse({ enabled });
        });
        return true;
    } else if (request.action === 'getStatus') {
        sendResponse(wechatAssistant.getStatus());
    }
});

console.log('[微信助手] 内容脚本加载完成');