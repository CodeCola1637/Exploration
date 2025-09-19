/**
 * 存储服务 - 处理数据存储和配置管理
 */

class StorageService {
    constructor() {
        this.storageArea = chrome.storage.local;
        this.configKey = 'wechat_assistant_config';
        this.messagesKey = 'wechat_assistant_messages';
        this.repliesKey = 'wechat_assistant_replies';
        this.contactsKey = 'wechat_assistant_contacts';
    }
    
    // 配置管理
    static async getConfig() {
        try {
            const service = new StorageService();
            const result = await service.storageArea.get(service.configKey);
            return result[service.configKey] || service.getDefaultConfig();
        } catch (error) {
            console.error('[存储服务] 获取配置失败:', error);
            return new StorageService().getDefaultConfig();
        }
    }
    
    static async setConfig(config) {
        try {
            const service = new StorageService();
            await service.storageArea.set({
                [service.configKey]: config
            });
            console.log('[存储服务] 配置保存成功');
            return true;
        } catch (error) {
            console.error('[存储服务] 保存配置失败:', error);
            return false;
        }
    }
    
    getDefaultConfig() {
        return {
            enabled: false,
            workHours: {
                enabled: true,
                start: '09:00',
                end: '18:00'
            },
            strategies: {
                individual: {
                    enabled: true,
                    useAI: true,
                    replyDelay: 3000 // 3秒延迟
                },
                group: {
                    enabled: false,
                    useAI: false,
                    replyDelay: 5000 // 5秒延迟
                }
            },
            ai: {
                apiKey: '',
                baseUrl: 'https://api.openai.com/v1',
                model: 'gpt-3.5-turbo',
                maxTokens: 150,
                temperature: 0.7
            },
            templates: {
                greeting: [
                    "你好！我现在不在线，稍后会回复你。",
                    "Hi！收到你的消息了，稍后回复。"
                ],
                question: [
                    "收到你的问题了，我需要时间思考一下，稍后回复。",
                    "好问题！我稍后详细回复你。"
                ],
                request: [
                    "收到你的请求了，我会尽快处理。",
                    "好的，我会处理这件事，稍后回复。"
                ],
                work: [
                    "收到您的消息，我会尽快回复。",
                    "好的，我会及时处理这件事。"
                ],
                casual: [
                    "哈哈，收到！稍后聊～",
                    "好的好的，稍后回你！"
                ],
                default: [
                    "收到你的消息了，稍后回复。",
                    "好的，我稍后回复你。"
                ]
            },
            notifications: {
                enabled: true,
                importantOnly: true,
                sound: true
            }
        };
    }
    
    // 消息存储
    static async saveMessage(messageData) {
        try {
            const service = new StorageService();
            const messages = await service.getMessages();
            
            // 添加新消息
            messages.unshift({
                ...messageData,
                id: messageData.id || Date.now().toString(),
                savedAt: new Date().toISOString()
            });
            
            // 限制存储数量（最多保存1000条）
            if (messages.length > 1000) {
                messages.splice(1000);
            }
            
            await service.storageArea.set({
                [service.messagesKey]: messages
            });
            
            return true;
        } catch (error) {
            console.error('[存储服务] 保存消息失败:', error);
            return false;
        }
    }
    
    async getMessages(limit = 100) {
        try {
            const result = await this.storageArea.get(this.messagesKey);
            const messages = result[this.messagesKey] || [];
            return messages.slice(0, limit);
        } catch (error) {
            console.error('[存储服务] 获取消息失败:', error);
            return [];
        }
    }
    
    // 回复记录存储
    static async saveReplyLog(replyData) {
        try {
            const service = new StorageService();
            const replies = await service.getReplies();
            
            replies.unshift({
                ...replyData,
                id: replyData.id || Date.now().toString(),
                savedAt: new Date().toISOString()
            });
            
            // 限制存储数量（最多保存500条）
            if (replies.length > 500) {
                replies.splice(500);
            }
            
            await service.storageArea.set({
                [service.repliesKey]: replies
            });
            
            return true;
        } catch (error) {
            console.error('[存储服务] 保存回复记录失败:', error);
            return false;
        }
    }
    
    async getReplies(limit = 50) {
        try {
            const result = await this.storageArea.get(this.repliesKey);
            const replies = result[this.repliesKey] || [];
            return replies.slice(0, limit);
        } catch (error) {
            console.error('[存储服务] 获取回复记录失败:', error);
            return [];
        }
    }
    
    // 联系人管理
    static async saveContact(contactData) {
        try {
            const service = new StorageService();
            const contacts = await service.getContacts();
            
            // 查找是否已存在
            const existingIndex = contacts.findIndex(c => c.id === contactData.id);
            
            if (existingIndex >= 0) {
                // 更新现有联系人
                contacts[existingIndex] = {
                    ...contacts[existingIndex],
                    ...contactData,
                    updatedAt: new Date().toISOString()
                };
            } else {
                // 添加新联系人
                contacts.push({
                    ...contactData,
                    createdAt: new Date().toISOString(),
                    updatedAt: new Date().toISOString()
                });
            }
            
            await service.storageArea.set({
                [service.contactsKey]: contacts
            });
            
            return true;
        } catch (error) {
            console.error('[存储服务] 保存联系人失败:', error);
            return false;
        }
    }
    
    async getContacts() {
        try {
            const result = await this.storageArea.get(this.contactsKey);
            return result[this.contactsKey] || [];
        } catch (error) {
            console.error('[存储服务] 获取联系人失败:', error);
            return [];
        }
    }
    
    static async getContact(contactId) {
        try {
            const service = new StorageService();
            const contacts = await service.getContacts();
            return contacts.find(c => c.id === contactId) || null;
        } catch (error) {
            console.error('[存储服务] 获取联系人失败:', error);
            return null;
        }
    }
    
    // 统计数据
    static async getStats() {
        try {
            const service = new StorageService();
            const [messages, replies, contacts] = await Promise.all([
                service.getMessages(),
                service.getReplies(),
                service.getContacts()
            ]);
            
            // 计算今日统计
            const today = new Date().toDateString();
            const todayMessages = messages.filter(m => 
                new Date(m.timestamp).toDateString() === today
            );
            const todayReplies = replies.filter(r => 
                new Date(r.timestamp).toDateString() === today
            );
            
            return {
                total: {
                    messages: messages.length,
                    replies: replies.length,
                    contacts: contacts.length
                },
                today: {
                    messages: todayMessages.length,
                    replies: todayReplies.length
                },
                replyRate: messages.length > 0 ? 
                    (replies.length / messages.length * 100).toFixed(1) : 0
            };
        } catch (error) {
            console.error('[存储服务] 获取统计数据失败:', error);
            return {
                total: { messages: 0, replies: 0, contacts: 0 },
                today: { messages: 0, replies: 0 },
                replyRate: 0
            };
        }
    }
    
    // 数据清理
    static async cleanupOldData(daysToKeep = 30) {
        try {
            const service = new StorageService();
            const cutoffDate = new Date();
            cutoffDate.setDate(cutoffDate.getDate() - daysToKeep);
            
            // 清理旧消息
            const messages = await service.getMessages(10000);
            const recentMessages = messages.filter(m => 
                new Date(m.timestamp) > cutoffDate
            );
            
            // 清理旧回复
            const replies = await service.getReplies(5000);
            const recentReplies = replies.filter(r => 
                new Date(r.timestamp) > cutoffDate
            );
            
            // 保存清理后的数据
            await service.storageArea.set({
                [service.messagesKey]: recentMessages,
                [service.repliesKey]: recentReplies
            });
            
            console.log(`[存储服务] 数据清理完成，保留 ${daysToKeep} 天内的数据`);
            return true;
        } catch (error) {
            console.error('[存储服务] 数据清理失败:', error);
            return false;
        }
    }
    
    // 导出数据
    static async exportData() {
        try {
            const service = new StorageService();
            const [config, messages, replies, contacts] = await Promise.all([
                StorageService.getConfig(),
                service.getMessages(10000),
                service.getReplies(5000),
                service.getContacts()
            ]);
            
            const exportData = {
                version: '1.0.0',
                exportTime: new Date().toISOString(),
                config: config,
                data: {
                    messages: messages,
                    replies: replies,
                    contacts: contacts
                }
            };
            
            return exportData;
        } catch (error) {
            console.error('[存储服务] 导出数据失败:', error);
            return null;
        }
    }
    
    // 导入数据
    static async importData(importData) {
        try {
            if (!importData || !importData.data) {
                throw new Error('导入数据格式错误');
            }
            
            const service = new StorageService();
            const { config, data } = importData;
            
            // 导入配置
            if (config) {
                await StorageService.setConfig(config);
            }
            
            // 导入数据
            if (data.messages) {
                await service.storageArea.set({
                    [service.messagesKey]: data.messages
                });
            }
            
            if (data.replies) {
                await service.storageArea.set({
                    [service.repliesKey]: data.replies
                });
            }
            
            if (data.contacts) {
                await service.storageArea.set({
                    [service.contactsKey]: data.contacts
                });
            }
            
            console.log('[存储服务] 数据导入完成');
            return true;
        } catch (error) {
            console.error('[存储服务] 导入数据失败:', error);
            return false;
        }
    }
    
    // 重置所有数据
    static async resetAllData() {
        try {
            const service = new StorageService();
            await service.storageArea.clear();
            console.log('[存储服务] 所有数据已重置');
            return true;
        } catch (error) {
            console.error('[存储服务] 重置数据失败:', error);
            return false;
        }
    }
}