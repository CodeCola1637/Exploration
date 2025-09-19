/**
 * 消息监听器 - 监听微信网页版的新消息
 */

class MessageMonitor {
    constructor() {
        this.isMonitoring = false;
        this.observers = [];
        this.messageCallbacks = [];
        this.lastMessageCount = 0;
        this.processedMessages = new Set();
        
        this.init();
    }
    
    init() {
        console.log('[消息监听器] 初始化');
        this.startObserving();
    }
    
    startObserving() {
        if (this.isMonitoring) return;
        
        this.isMonitoring = true;
        
        // 监听聊天列表变化
        this.observeChatList();
        
        // 监听消息区域变化
        this.observeMessageArea();
        
        // 定期检查新消息
        this.startPeriodicCheck();
        
        console.log('[消息监听器] 开始监听');
    }
    
    stopObserving() {
        this.isMonitoring = false;
        
        // 停止所有观察器
        this.observers.forEach(observer => observer.disconnect());
        this.observers = [];
        
        console.log('[消息监听器] 停止监听');
    }
    
    observeChatList() {
        // 监听聊天列表的变化，检测新消息提示
        const chatListSelectors = [
            '.chat_list',
            '[data-testid="chat-list"]',
            '.contact_list'
        ];
        
        for (const selector of chatListSelectors) {
            const chatList = document.querySelector(selector);
            if (chatList) {
                const observer = new MutationObserver((mutations) => {
                    mutations.forEach((mutation) => {
                        if (mutation.type === 'childList' || mutation.type === 'attributes') {
                            this.checkForNewMessages();
                        }
                    });
                });
                
                observer.observe(chatList, {
                    childList: true,
                    subtree: true,
                    attributes: true,
                    attributeFilter: ['class']
                });
                
                this.observers.push(observer);
                console.log('[消息监听器] 聊天列表监听器已启动');
                break;
            }
        }
    }
    
    observeMessageArea() {
        // 监听消息区域的变化
        const messageAreaSelectors = [
            '.message_area',
            '[data-testid="message-area"]',
            '.chat_bd',
            '.message_list'
        ];
        
        for (const selector of messageAreaSelectors) {
            const messageArea = document.querySelector(selector);
            if (messageArea) {
                const observer = new MutationObserver((mutations) => {
                    mutations.forEach((mutation) => {
                        if (mutation.type === 'childList') {
                            mutation.addedNodes.forEach((node) => {
                                if (node.nodeType === Node.ELEMENT_NODE) {
                                    this.processNewMessageNode(node);
                                }
                            });
                        }
                    });
                });
                
                observer.observe(messageArea, {
                    childList: true,
                    subtree: true
                });
                
                this.observers.push(observer);
                console.log('[消息监听器] 消息区域监听器已启动');
                break;
            }
        }
    }
    
    startPeriodicCheck() {
        // 每5秒检查一次新消息（备用方案）
        setInterval(() => {
            if (this.isMonitoring) {
                this.checkForNewMessages();
            }
        }, 5000);
    }
    
    checkForNewMessages() {
        try {
            // 查找未读消息标识
            const unreadIndicators = document.querySelectorAll(
                '.unread_count, .red_dot, [data-testid="unread-count"], .msg_count'
            );
            
            unreadIndicators.forEach((indicator) => {
                const chatItem = indicator.closest('.chat_item, [data-testid="chat-item"], .contact_item');
                if (chatItem && !chatItem.dataset.processed) {
                    this.processUnreadChat(chatItem);
                    chatItem.dataset.processed = 'true';
                }
            });
            
        } catch (error) {
            console.error('[消息监听器] 检查新消息时出错:', error);
        }
    }
    
    processNewMessageNode(node) {
        try {
            // 检查是否是消息节点
            if (this.isMessageNode(node)) {
                const messageInfo = this.extractMessageInfo(node);
                if (messageInfo && !this.processedMessages.has(messageInfo.id)) {
                    this.processedMessages.add(messageInfo.id);
                    this.notifyNewMessage(messageInfo);
                }
            }
            
            // 递归检查子节点
            const messageNodes = node.querySelectorAll(
                '.message, [data-testid="message"], .msg_item, .bubble'
            );
            
            messageNodes.forEach((msgNode) => {
                const messageInfo = this.extractMessageInfo(msgNode);
                if (messageInfo && !this.processedMessages.has(messageInfo.id)) {
                    this.processedMessages.add(messageInfo.id);
                    this.notifyNewMessage(messageInfo);
                }
            });
            
        } catch (error) {
            console.error('[消息监听器] 处理新消息节点时出错:', error);
        }
    }
    
    processUnreadChat(chatItem) {
        try {
            // 点击聊天项以查看消息
            chatItem.click();
            
            // 等待消息加载后提取信息
            setTimeout(() => {
                this.extractLatestMessage();
            }, 500);
            
        } catch (error) {
            console.error('[消息监听器] 处理未读聊天时出错:', error);
        }
    }
    
    extractLatestMessage() {
        try {
            // 查找最新的消息
            const messageSelectors = [
                '.message:last-child',
                '[data-testid="message"]:last-child',
                '.msg_item:last-child',
                '.bubble:last-child'
            ];
            
            for (const selector of messageSelectors) {
                const latestMessage = document.querySelector(selector);
                if (latestMessage && !this.isOwnMessage(latestMessage)) {
                    const messageInfo = this.extractMessageInfo(latestMessage);
                    if (messageInfo && !this.processedMessages.has(messageInfo.id)) {
                        this.processedMessages.add(messageInfo.id);
                        this.notifyNewMessage(messageInfo);
                        break;
                    }
                }
            }
            
        } catch (error) {
            console.error('[消息监听器] 提取最新消息时出错:', error);
        }
    }
    
    isMessageNode(node) {
        const messageClasses = ['message', 'msg_item', 'bubble'];
        const messageTestIds = ['message'];
        
        return messageClasses.some(cls => node.classList?.contains(cls)) ||
               messageTestIds.some(testId => node.dataset?.testid === testId);
    }
    
    isOwnMessage(messageNode) {
        // 检查是否是自己发送的消息
        const ownMessageClasses = ['me', 'self', 'own', 'sent'];
        
        return ownMessageClasses.some(cls => 
            messageNode.classList?.contains(cls) ||
            messageNode.closest(`.${cls}`)
        );
    }
    
    extractMessageInfo(messageNode) {
        try {
            if (this.isOwnMessage(messageNode)) {
                return null; // 忽略自己的消息
            }
            
            // 提取消息内容
            const contentSelectors = [
                '.message_content',
                '[data-testid="message-content"]',
                '.msg_content',
                '.bubble_content',
                '.text'
            ];
            
            let content = '';
            for (const selector of contentSelectors) {
                const contentElement = messageNode.querySelector(selector);
                if (contentElement) {
                    content = contentElement.textContent?.trim() || '';
                    break;
                }
            }
            
            if (!content) {
                content = messageNode.textContent?.trim() || '';
            }
            
            // 提取发送者信息
            const senderInfo = this.extractSenderInfo();
            
            // 生成消息ID
            const messageId = this.generateMessageId(content, senderInfo.name);
            
            return {
                id: messageId,
                content: content,
                sender: senderInfo,
                timestamp: new Date().toISOString(),
                element: messageNode
            };
            
        } catch (error) {
            console.error('[消息监听器] 提取消息信息时出错:', error);
            return null;
        }
    }
    
    extractSenderInfo() {
        try {
            // 从当前聊天窗口提取发送者信息
            const senderSelectors = [
                '.chat_title',
                '[data-testid="chat-title"]',
                '.contact_name',
                '.nickname'
            ];
            
            let senderName = '未知联系人';
            for (const selector of senderSelectors) {
                const senderElement = document.querySelector(selector);
                if (senderElement) {
                    senderName = senderElement.textContent?.trim() || senderName;
                    break;
                }
            }
            
            // 判断是否是群聊
            const isGroup = this.isGroupChat();
            
            return {
                name: senderName,
                id: this.generateSenderId(senderName),
                isGroup: isGroup,
                type: isGroup ? 'group' : 'individual'
            };
            
        } catch (error) {
            console.error('[消息监听器] 提取发送者信息时出错:', error);
            return {
                name: '未知联系人',
                id: 'unknown',
                isGroup: false,
                type: 'individual'
            };
        }
    }
    
    isGroupChat() {
        // 检查是否是群聊
        const groupIndicators = [
            '.group_icon',
            '[data-testid="group-icon"]',
            '.chat_group',
            '.group_chat'
        ];
        
        return groupIndicators.some(selector => document.querySelector(selector));
    }
    
    generateMessageId(content, senderName) {
        const timestamp = Date.now();
        const hash = this.simpleHash(content + senderName + timestamp);
        return `msg_${hash}_${timestamp}`;
    }
    
    generateSenderId(senderName) {
        return `sender_${this.simpleHash(senderName)}`;
    }
    
    simpleHash(str) {
        let hash = 0;
        for (let i = 0; i < str.length; i++) {
            const char = str.charCodeAt(i);
            hash = ((hash << 5) - hash) + char;
            hash = hash & hash; // 转换为32位整数
        }
        return Math.abs(hash).toString(36);
    }
    
    onNewMessage(callback) {
        this.messageCallbacks.push(callback);
    }
    
    notifyNewMessage(messageInfo) {
        console.log('[消息监听器] 检测到新消息:', messageInfo);
        
        this.messageCallbacks.forEach(callback => {
            try {
                callback(messageInfo);
            } catch (error) {
                console.error('[消息监听器] 回调函数执行失败:', error);
            }
        });
    }
    
    // 清理过期的已处理消息ID（避免内存泄漏）
    cleanupProcessedMessages() {
        if (this.processedMessages.size > 1000) {
            const messagesArray = Array.from(this.processedMessages);
            const keepCount = 500;
            const toKeep = messagesArray.slice(-keepCount);
            
            this.processedMessages.clear();
            toKeep.forEach(id => this.processedMessages.add(id));
            
            console.log('[消息监听器] 清理已处理消息ID');
        }
    }
}

// 定期清理
setInterval(() => {
    if (window.messageMonitor) {
        window.messageMonitor.cleanupProcessedMessages();
    }
}, 60000); // 每分钟清理一次