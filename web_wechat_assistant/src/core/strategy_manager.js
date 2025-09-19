/**
 * 策略管理器 - 管理自动回复策略
 */

class StrategyManager {
    constructor() {
        this.strategies = {};
        this.workHours = { start: '09:00', end: '18:00' };
        this.replyHistory = new Map();
        
        this.init();
    }
    
    async init() {
        console.log('[策略管理器] 初始化');
        await this.loadStrategies();
    }
    
    async loadStrategies(customStrategies = null) {
        try {
            const config = await StorageService.getConfig();
            
            this.strategies = customStrategies || config.strategies || this.getDefaultStrategies();
            this.workHours = config.workHours || this.workHours;
            
            console.log('[策略管理器] 策略加载完成:', this.strategies);
        } catch (error) {
            console.error('[策略管理器] 加载策略失败:', error);
            this.strategies = this.getDefaultStrategies();
        }
    }
    
    getDefaultStrategies() {
        return {
            individual: {
                enabled: true,
                useAI: true,
                replyDelay: 3000,
                maxRepliesPerHour: 10,
                workHoursOnly: true
            },
            group: {
                enabled: false,
                useAI: false,
                replyDelay: 5000,
                maxRepliesPerHour: 3,
                workHoursOnly: true
            },
            contacts: {
                // 特定联系人策略
                // 'contact_id': { enabled: true, priority: 'high', ... }
            }
        };
    }
    
    async shouldAutoReply(messageInfo) {
        try {
            console.log('[策略管理器] 检查是否应该自动回复:', messageInfo);
            
            // 基础检查
            if (!this.isBasicCheckPassed(messageInfo)) {
                return false;
            }
            
            // 工作时间检查
            if (!this.isWorkingHours()) {
                console.log('[策略管理器] 不在工作时间');
                return false;
            }
            
            // 获取适用策略
            const strategy = this.getApplicableStrategy(messageInfo);
            if (!strategy.enabled) {
                console.log('[策略管理器] 策略未启用');
                return false;
            }
            
            // 频率限制检查
            if (!this.checkRateLimit(messageInfo.sender.id, strategy)) {
                console.log('[策略管理器] 超出回复频率限制');
                return false;
            }
            
            // 重复回复检查
            if (this.hasRecentReply(messageInfo.sender.id)) {
                console.log('[策略管理器] 最近已回复过');
                return false;
            }
            
            // 消息内容检查
            if (!this.isValidMessageContent(messageInfo.content)) {
                console.log('[策略管理器] 消息内容不适合自动回复');
                return false;
            }
            
            console.log('[策略管理器] 通过所有检查，可以自动回复');
            return true;
            
        } catch (error) {
            console.error('[策略管理器] 检查自动回复策略失败:', error);
            return false;
        }
    }
    
    isBasicCheckPassed(messageInfo) {
        // 检查消息是否有效
        if (!messageInfo || !messageInfo.content || !messageInfo.sender) {
            return false;
        }
        
        // 检查消息长度
        if (messageInfo.content.length < 2 || messageInfo.content.length > 500) {
            return false;
        }
        
        // 检查是否是系统消息
        if (this.isSystemMessage(messageInfo.content)) {
            return false;
        }
        
        return true;
    }
    
    isSystemMessage(content) {
        const systemKeywords = [
            '撤回了一条消息',
            '开启了朋友验证',
            '你们已经是好友',
            '拍了拍',
            '红包',
            '转账',
            '语音通话',
            '视频通话'
        ];
        
        return systemKeywords.some(keyword => content.includes(keyword));
    }
    
    isWorkingHours() {
        if (!this.workHours.enabled) {
            return true; // 如果未启用工作时间限制，则始终允许
        }
        
        const now = new Date();
        const currentTime = now.getHours() * 100 + now.getMinutes();
        
        const startTime = this.parseTime(this.workHours.start);
        const endTime = this.parseTime(this.workHours.end);
        
        return currentTime >= startTime && currentTime <= endTime;
    }
    
    parseTime(timeStr) {
        const [hours, minutes] = timeStr.split(':').map(Number);
        return hours * 100 + minutes;
    }
    
    getApplicableStrategy(messageInfo) {
        const senderId = messageInfo.sender.id;
        
        // 检查是否有特定联系人策略
        if (this.strategies.contacts && this.strategies.contacts[senderId]) {
            return {
                ...this.strategies.individual,
                ...this.strategies.contacts[senderId]
            };
        }
        
        // 根据消息类型选择策略
        if (messageInfo.sender.isGroup) {
            return this.strategies.group;
        } else {
            return this.strategies.individual;
        }
    }
    
    checkRateLimit(senderId, strategy) {
        const maxReplies = strategy.maxRepliesPerHour || 10;
        const now = Date.now();
        const oneHourAgo = now - 60 * 60 * 1000;
        
        // 获取该联系人的回复历史
        const senderHistory = this.replyHistory.get(senderId) || [];
        
        // 统计一小时内的回复次数
        const recentReplies = senderHistory.filter(timestamp => timestamp > oneHourAgo);
        
        return recentReplies.length < maxReplies;
    }
    
    hasRecentReply(senderId, minutes = 30) {
        const senderHistory = this.replyHistory.get(senderId) || [];
        if (senderHistory.length === 0) return false;
        
        const lastReplyTime = Math.max(...senderHistory);
        const timeDiff = Date.now() - lastReplyTime;
        
        return timeDiff < minutes * 60 * 1000;
    }
    
    isValidMessageContent(content) {
        // 过滤不适合自动回复的内容
        const invalidPatterns = [
            /^[0-9]+$/, // 纯数字
            /^[a-zA-Z]+$/, // 纯英文字母
            /^[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]+$/, // 纯符号
            /^(哈){3,}/, // 重复的"哈"
            /^(呵){3,}/, // 重复的"呵"
            /^(额){3,}/, // 重复的"额"
        ];
        
        // 检查是否匹配无效模式
        if (invalidPatterns.some(pattern => pattern.test(content))) {
            return false;
        }
        
        // 检查是否包含敏感词
        const sensitiveWords = ['密码', '验证码', '银行卡', '身份证'];
        if (sensitiveWords.some(word => content.includes(word))) {
            return false;
        }
        
        return true;
    }
    
    recordReply(senderId) {
        const now = Date.now();
        const senderHistory = this.replyHistory.get(senderId) || [];
        
        senderHistory.push(now);
        
        // 只保留最近24小时的记录
        const oneDayAgo = now - 24 * 60 * 60 * 1000;
        const recentHistory = senderHistory.filter(timestamp => timestamp > oneDayAgo);
        
        this.replyHistory.set(senderId, recentHistory);
        
        console.log(`[策略管理器] 记录回复: ${senderId}, 历史记录: ${recentHistory.length}`);
    }
    
    getReplyDelay(messageInfo) {
        const strategy = this.getApplicableStrategy(messageInfo);
        const baseDelay = strategy.replyDelay || 3000;
        
        // 添加随机延迟，模拟真实用户行为
        const randomDelay = Math.random() * 2000; // 0-2秒随机延迟
        
        return baseDelay + randomDelay;
    }
    
    // 策略管理方法
    async updateStrategy(type, newStrategy) {
        try {
            this.strategies[type] = { ...this.strategies[type], ...newStrategy };
            
            // 保存到存储
            const config = await StorageService.getConfig();
            config.strategies = this.strategies;
            await StorageService.setConfig(config);
            
            console.log(`[策略管理器] 策略已更新: ${type}`, newStrategy);
            return true;
        } catch (error) {
            console.error('[策略管理器] 更新策略失败:', error);
            return false;
        }
    }
    
    async setContactStrategy(contactId, strategy) {
        try {
            if (!this.strategies.contacts) {
                this.strategies.contacts = {};
            }
            
            this.strategies.contacts[contactId] = strategy;
            
            // 保存到存储
            const config = await StorageService.getConfig();
            config.strategies = this.strategies;
            await StorageService.setConfig(config);
            
            console.log(`[策略管理器] 联系人策略已设置: ${contactId}`, strategy);
            return true;
        } catch (error) {
            console.error('[策略管理器] 设置联系人策略失败:', error);
            return false;
        }
    }
    
    async updateWorkHours(workHours) {
        try {
            this.workHours = workHours;
            
            // 保存到存储
            const config = await StorageService.getConfig();
            config.workHours = this.workHours;
            await StorageService.setConfig(config);
            
            console.log('[策略管理器] 工作时间已更新:', workHours);
            return true;
        } catch (error) {
            console.error('[策略管理器] 更新工作时间失败:', error);
            return false;
        }
    }
    
    // 获取策略状态
    getStrategyStatus() {
        return {
            strategies: this.strategies,
            workHours: this.workHours,
            isWorkingHours: this.isWorkingHours(),
            replyHistoryCount: this.replyHistory.size
        };
    }
    
    // 获取统计信息
    getReplyStats() {
        const stats = {
            totalContacts: this.replyHistory.size,
            totalReplies: 0,
            todayReplies: 0
        };
        
        const today = new Date().toDateString();
        const todayStart = new Date(today).getTime();
        
        for (const [contactId, history] of this.replyHistory.entries()) {
            stats.totalReplies += history.length;
            stats.todayReplies += history.filter(timestamp => timestamp >= todayStart).length;
        }
        
        return stats;
    }
    
    // 清理过期数据
    cleanupHistory() {
        const now = Date.now();
        const oneDayAgo = now - 24 * 60 * 60 * 1000;
        
        for (const [contactId, history] of this.replyHistory.entries()) {
            const recentHistory = history.filter(timestamp => timestamp > oneDayAgo);
            
            if (recentHistory.length === 0) {
                this.replyHistory.delete(contactId);
            } else {
                this.replyHistory.set(contactId, recentHistory);
            }
        }
        
        console.log('[策略管理器] 历史记录清理完成');
    }
}

// 定期清理历史记录
setInterval(() => {
    if (window.strategyManager) {
        window.strategyManager.cleanupHistory();
    }
}, 60 * 60 * 1000); // 每小时清理一次