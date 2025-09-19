/**
 * 回复引擎 - 生成自动回复内容
 */

class ReplyEngine {
    constructor() {
        this.aiService = null;
        this.templates = {};
        this.replyHistory = new Map();
        
        this.init();
    }
    
    async init() {
        console.log('[回复引擎] 初始化');
        
        // 初始化AI服务
        this.aiService = new AIService();
        
        // 加载默认模板
        await this.loadDefaultTemplates();
    }
    
    async loadDefaultTemplates() {
        this.templates = {
            greeting: [
                "你好！我现在不在线，稍后会回复你。",
                "Hi！收到你的消息了，稍后回复。",
                "你好！我暂时不在，稍后联系你。"
            ],
            question: [
                "收到你的问题了，我需要时间思考一下，稍后回复。",
                "这个问题很有意思，让我想想再回复你。",
                "好问题！我稍后详细回复你。"
            ],
            request: [
                "收到你的请求了，我会尽快处理。",
                "好的，我会处理这件事，稍后回复。",
                "明白了，我会尽快回复你。"
            ],
            work: [
                "收到您的消息，我会尽快回复。",
                "好的，我会及时处理这件事。",
                "收到，稍后详细回复。"
            ],
            casual: [
                "哈哈，收到！稍后聊～",
                "好的好的，稍后回你！",
                "收到收到，等我一下～"
            ],
            default: [
                "收到你的消息了，稍后回复。",
                "好的，我稍后回复你。",
                "收到，稍后联系。"
            ]
        };
        
        console.log('[回复引擎] 默认模板加载完成');
    }
    
    async loadTemplates(customTemplates) {
        if (customTemplates) {
            this.templates = { ...this.templates, ...customTemplates };
            console.log('[回复引擎] 自定义模板加载完成');
        }
    }
    
    async generateReply(messageInfo) {
        try {
            console.log('[回复引擎] 开始生成回复:', messageInfo);
            
            // 检查是否最近已经回复过
            if (this.hasRecentReply(messageInfo.sender.id)) {
                console.log('[回复引擎] 最近已回复过，跳过');
                return null;
            }
            
            // 分析消息类型和情感
            const analysis = await this.analyzeMessage(messageInfo);
            
            // 选择回复策略
            const strategy = this.selectReplyStrategy(messageInfo, analysis);
            
            // 生成回复内容
            let replyContent;
            if (strategy.useAI && this.aiService.isAvailable()) {
                replyContent = await this.generateAIReply(messageInfo, analysis, strategy);
            }
            
            // 如果AI回复失败或不可用，使用模板回复
            if (!replyContent) {
                replyContent = this.generateTemplateReply(analysis, strategy);
            }
            
            // 记录回复历史
            this.recordReply(messageInfo.sender.id, replyContent);
            
            console.log('[回复引擎] 回复生成完成:', replyContent);
            return replyContent;
            
        } catch (error) {
            console.error('[回复引擎] 生成回复失败:', error);
            return this.templates.default[0];
        }
    }
    
    async analyzeMessage(messageInfo) {
        const content = messageInfo.content.toLowerCase();
        
        // 消息类型分析
        let messageType = 'default';
        
        if (this.isGreeting(content)) {
            messageType = 'greeting';
        } else if (this.isQuestion(content)) {
            messageType = 'question';
        } else if (this.isRequest(content)) {
            messageType = 'request';
        }
        
        // 紧急程度分析
        const urgency = this.analyzeUrgency(content);
        
        // 情感分析
        const sentiment = this.analyzeSentiment(content);
        
        return {
            messageType,
            urgency,
            sentiment,
            keywords: this.extractKeywords(content)
        };
    }
    
    isGreeting(content) {
        const greetings = ['你好', 'hi', 'hello', '早上好', '下午好', '晚上好', '在吗', '在不在'];
        return greetings.some(greeting => content.includes(greeting));
    }
    
    isQuestion(content) {
        const questionWords = ['吗', '？', '?', '什么', '怎么', '为什么', '如何', '怎样'];
        return questionWords.some(word => content.includes(word));
    }
    
    isRequest(content) {
        const requestWords = ['请', '帮忙', '能否', '可以', '麻烦', '帮我', '求'];
        return requestWords.some(word => content.includes(word));
    }
    
    analyzeUrgency(content) {
        const urgentWords = ['紧急', '急', '重要', '马上', '立即', '尽快', 'asap'];
        const urgentCount = urgentWords.filter(word => content.includes(word)).length;
        
        if (urgentCount >= 2) return 'high';
        if (urgentCount >= 1) return 'medium';
        return 'low';
    }
    
    analyzeSentiment(content) {
        const positiveWords = ['好', '棒', '赞', '开心', '高兴', '满意', '谢谢', '感谢'];
        const negativeWords = ['不好', '糟糕', '生气', '失望', '问题', '错误', '失败'];
        
        const positiveCount = positiveWords.filter(word => content.includes(word)).length;
        const negativeCount = negativeWords.filter(word => content.includes(word)).length;
        
        if (positiveCount > negativeCount) return 'positive';
        if (negativeCount > positiveCount) return 'negative';
        return 'neutral';
    }
    
    extractKeywords(content) {
        // 简单的关键词提取
        const keywords = [];
        const importantWords = ['工作', '项目', '会议', '文件', '报告', '客户', '合同', '付款'];
        
        importantWords.forEach(word => {
            if (content.includes(word)) {
                keywords.push(word);
            }
        });
        
        return keywords;
    }
    
    selectReplyStrategy(messageInfo, analysis) {
        const sender = messageInfo.sender;
        
        // 基础策略
        let strategy = {
            useAI: false,
            style: 'default',
            priority: 'normal'
        };
        
        // 根据发送者类型调整策略
        if (sender.isGroup) {
            strategy.useAI = false; // 群聊不使用AI
            strategy.style = 'casual';
        } else {
            // 个人聊天
            if (this.isWorkContact(sender.name)) {
                strategy.useAI = true;
                strategy.style = 'work';
                strategy.priority = 'high';
            } else {
                strategy.useAI = true;
                strategy.style = 'casual';
            }
        }
        
        // 根据紧急程度调整
        if (analysis.urgency === 'high') {
            strategy.useAI = true;
            strategy.priority = 'high';
        }
        
        return strategy;
    }
    
    isWorkContact(senderName) {
        const workKeywords = ['经理', '总监', '老板', '领导', '同事', '客户', '合作'];
        return workKeywords.some(keyword => senderName.includes(keyword));
    }
    
    async generateAIReply(messageInfo, analysis, strategy) {
        try {
            const prompt = this.buildAIPrompt(messageInfo, analysis, strategy);
            const aiReply = await this.aiService.generateReply(prompt);
            
            if (aiReply && aiReply.length > 0 && aiReply.length <= 100) {
                return aiReply;
            }
            
            return null;
            
        } catch (error) {
            console.error('[回复引擎] AI回复生成失败:', error);
            return null;
        }
    }
    
    buildAIPrompt(messageInfo, analysis, strategy) {
        const { content, sender } = messageInfo;
        const { messageType, urgency, sentiment } = analysis;
        
        let prompt = `请为以下微信消息生成一个简短的自动回复：

消息内容：${content}
发送者：${sender.name}
消息类型：${messageType}
紧急程度：${urgency}
情感倾向：${sentiment}
回复风格：${strategy.style}

要求：
1. 回复长度控制在30字以内
2. 语气要${strategy.style === 'work' ? '专业礼貌' : '友好随和'}
3. 表示收到消息，稍后会详细回复
4. 不要透露这是自动回复
5. 根据消息内容适当调整回复`;

        if (urgency === 'high') {
            prompt += '\n6. 由于消息较紧急，回复要体现重视';
        }
        
        return prompt;
    }
    
    generateTemplateReply(analysis, strategy) {
        const { messageType } = analysis;
        const { style } = strategy;
        
        // 选择模板类型
        let templateType = messageType;
        if (style === 'work') {
            templateType = 'work';
        } else if (style === 'casual') {
            templateType = 'casual';
        }
        
        // 获取模板列表
        const templates = this.templates[templateType] || this.templates.default;
        
        // 随机选择一个模板
        const randomIndex = Math.floor(Math.random() * templates.length);
        return templates[randomIndex];
    }
    
    hasRecentReply(senderId, minutes = 30) {
        const replyRecord = this.replyHistory.get(senderId);
        if (!replyRecord) return false;
        
        const timeDiff = Date.now() - replyRecord.timestamp;
        return timeDiff < minutes * 60 * 1000;
    }
    
    recordReply(senderId, content) {
        this.replyHistory.set(senderId, {
            content,
            timestamp: Date.now()
        });
        
        // 清理过期记录
        this.cleanupReplyHistory();
    }
    
    cleanupReplyHistory() {
        const now = Date.now();
        const maxAge = 24 * 60 * 60 * 1000; // 24小时
        
        for (const [senderId, record] of this.replyHistory.entries()) {
            if (now - record.timestamp > maxAge) {
                this.replyHistory.delete(senderId);
            }
        }
    }
    
    // 公共方法
    updateTemplates(newTemplates) {
        this.templates = { ...this.templates, ...newTemplates };
        console.log('[回复引擎] 模板已更新');
    }
    
    getReplyStats() {
        return {
            templateCount: Object.keys(this.templates).length,
            replyHistoryCount: this.replyHistory.size,
            aiAvailable: this.aiService?.isAvailable() || false
        };
    }
}