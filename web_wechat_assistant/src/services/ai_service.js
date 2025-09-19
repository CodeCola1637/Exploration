/**
 * AI服务 - 处理AI相关功能
 */

class AIService {
    constructor() {
        this.apiKey = null;
        this.baseUrl = 'https://api.openai.com/v1';
        this.model = 'gpt-3.5-turbo';
        this.maxTokens = 150;
        this.temperature = 0.7;
        
        this.init();
    }
    
    async init() {
        // 从存储中加载配置
        const config = await StorageService.getConfig();
        if (config.ai) {
            this.apiKey = config.ai.apiKey;
            this.baseUrl = config.ai.baseUrl || this.baseUrl;
            this.model = config.ai.model || this.model;
            this.maxTokens = config.ai.maxTokens || this.maxTokens;
            this.temperature = config.ai.temperature || this.temperature;
        }
        
        console.log('[AI服务] 初始化完成, 可用:', this.isAvailable());
    }
    
    isAvailable() {
        return Boolean(this.apiKey);
    }
    
    async generateReply(prompt) {
        if (!this.isAvailable()) {
            console.warn('[AI服务] API密钥未配置');
            return null;
        }
        
        try {
            const response = await this.callOpenAI(prompt);
            return this.extractReplyFromResponse(response);
            
        } catch (error) {
            console.error('[AI服务] 生成回复失败:', error);
            return null;
        }
    }
    
    async callOpenAI(prompt) {
        const requestBody = {
            model: this.model,
            messages: [
                {
                    role: 'system',
                    content: '你是一个智能助手，帮助用户生成简短、礼貌的微信自动回复。回复要自然、不要透露这是自动回复。'
                },
                {
                    role: 'user',
                    content: prompt
                }
            ],
            max_tokens: this.maxTokens,
            temperature: this.temperature,
            top_p: 1,
            frequency_penalty: 0,
            presence_penalty: 0
        };
        
        const response = await fetch(`${this.baseUrl}/chat/completions`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${this.apiKey}`
            },
            body: JSON.stringify(requestBody)
        });
        
        if (!response.ok) {
            throw new Error(`API请求失败: ${response.status} ${response.statusText}`);
        }
        
        return await response.json();
    }
    
    extractReplyFromResponse(response) {
        try {
            const content = response.choices?.[0]?.message?.content;
            if (!content) {
                throw new Error('响应中没有找到内容');
            }
            
            // 清理回复内容
            let reply = content.trim();
            
            // 移除可能的引号
            if ((reply.startsWith('"') && reply.endsWith('"')) ||
                (reply.startsWith("'") && reply.endsWith("'"))) {
                reply = reply.slice(1, -1);
            }
            
            // 限制长度
            if (reply.length > 100) {
                reply = reply.substring(0, 97) + '...';
            }
            
            return reply;
            
        } catch (error) {
            console.error('[AI服务] 解析响应失败:', error);
            return null;
        }
    }
    
    async analyzeSentiment(text) {
        if (!this.isAvailable()) {
            return this.fallbackSentimentAnalysis(text);
        }
        
        try {
            const prompt = `请分析以下文本的情感倾向，只回答：positive（积极）、negative（消极）或 neutral（中性）：\n\n${text}`;
            const response = await this.callOpenAI(prompt);
            const sentiment = this.extractReplyFromResponse(response)?.toLowerCase();
            
            if (['positive', 'negative', 'neutral'].includes(sentiment)) {
                return sentiment;
            }
            
            return this.fallbackSentimentAnalysis(text);
            
        } catch (error) {
            console.error('[AI服务] 情感分析失败:', error);
            return this.fallbackSentimentAnalysis(text);
        }
    }
    
    fallbackSentimentAnalysis(text) {
        const positiveWords = ['好', '棒', '赞', '开心', '高兴', '满意', '谢谢', '感谢', '喜欢', '爱'];
        const negativeWords = ['不好', '糟糕', '生气', '失望', '问题', '错误', '失败', '讨厌', '烦'];
        
        const positiveCount = positiveWords.filter(word => text.includes(word)).length;
        const negativeCount = negativeWords.filter(word => text.includes(word)).length;
        
        if (positiveCount > negativeCount) return 'positive';
        if (negativeCount > positiveCount) return 'negative';
        return 'neutral';
    }
    
    async classifyMessage(text) {
        if (!this.isAvailable()) {
            return this.fallbackMessageClassification(text);
        }
        
        try {
            const prompt = `请将以下消息分类，只回答：greeting（问候）、question（问题）、request（请求）、notification（通知）或 general（一般）：\n\n${text}`;
            const response = await this.callOpenAI(prompt);
            const classification = this.extractReplyFromResponse(response)?.toLowerCase();
            
            if (['greeting', 'question', 'request', 'notification', 'general'].includes(classification)) {
                return classification;
            }
            
            return this.fallbackMessageClassification(text);
            
        } catch (error) {
            console.error('[AI服务] 消息分类失败:', error);
            return this.fallbackMessageClassification(text);
        }
    }
    
    fallbackMessageClassification(text) {
        const lowerText = text.toLowerCase();
        
        // 问候语
        if (['你好', 'hi', 'hello', '早上好', '下午好', '晚上好', '在吗'].some(word => lowerText.includes(word))) {
            return 'greeting';
        }
        
        // 问题
        if (['吗', '？', '?', '什么', '怎么', '为什么', '如何'].some(word => lowerText.includes(word))) {
            return 'question';
        }
        
        // 请求
        if (['请', '帮忙', '能否', '可以', '麻烦'].some(word => lowerText.includes(word))) {
            return 'request';
        }
        
        // 通知
        if (['通知', '提醒', '记得', '别忘了'].some(word => lowerText.includes(word))) {
            return 'notification';
        }
        
        return 'general';
    }
    
    async updateConfig(newConfig) {
        this.apiKey = newConfig.apiKey || this.apiKey;
        this.baseUrl = newConfig.baseUrl || this.baseUrl;
        this.model = newConfig.model || this.model;
        this.maxTokens = newConfig.maxTokens || this.maxTokens;
        this.temperature = newConfig.temperature || this.temperature;
        
        // 保存到存储
        const config = await StorageService.getConfig();
        config.ai = {
            apiKey: this.apiKey,
            baseUrl: this.baseUrl,
            model: this.model,
            maxTokens: this.maxTokens,
            temperature: this.temperature
        };
        await StorageService.setConfig(config);
        
        console.log('[AI服务] 配置已更新');
    }
    
    getStatus() {
        return {
            available: this.isAvailable(),
            model: this.model,
            baseUrl: this.baseUrl,
            maxTokens: this.maxTokens,
            temperature: this.temperature
        };
    }
    
    // 测试API连接
    async testConnection() {
        if (!this.isAvailable()) {
            return { success: false, error: 'API密钥未配置' };
        }
        
        try {
            const response = await this.callOpenAI('测试连接，请回复"连接成功"');
            const reply = this.extractReplyFromResponse(response);
            
            return {
                success: true,
                message: '连接测试成功',
                reply: reply
            };
            
        } catch (error) {
            return {
                success: false,
                error: error.message
            };
        }
    }
}