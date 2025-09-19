/**
 * 文本分析工具 - 文本处理和分析相关功能
 */

class TextAnalyzer {
    constructor() {
        // 停用词列表
        this.stopWords = new Set([
            '的', '了', '在', '是', '我', '你', '他', '她', '它', '们',
            '这', '那', '有', '和', '就', '都', '而', '及', '与', '或',
            '但', '却', '只', '也', '还', '又', '再', '才', '能', '会',
            '要', '可', '以', '为', '从', '把', '被', '让', '使', '给',
            '对', '向', '往', '到', '于', '由', '按', '照', '根据', '通过'
        ]);
        
        // 情感词典
        this.positiveWords = new Set([
            '好', '棒', '赞', '优秀', '完美', '满意', '开心', '高兴', '喜欢',
            '爱', '感谢', '谢谢', '不错', '可以', '同意', '支持', '赞成'
        ]);
        
        this.negativeWords = new Set([
            '不好', '糟糕', '差', '失望', '生气', '愤怒', '讨厌', '烦',
            '问题', '错误', '失败', '不行', '反对', '拒绝', '不满'
        ]);
        
        // 重要关键词
        this.importantKeywords = new Set([
            '紧急', '急', '重要', '马上', '立即', '尽快', '会议', '工作',
            '项目', '客户', '老板', '领导', '合同', '协议', '付款', '发票'
        ]);
    }
    
    /**
     * 提取关键词
     * @param {string} text - 输入文本
     * @param {number} maxKeywords - 最大关键词数量
     * @returns {string[]} 关键词数组
     */
    extractKeywords(text, maxKeywords = 10) {
        if (!text || typeof text !== 'string') {
            return [];
        }
        
        // 简单分词（按空格和标点符号分割）
        const words = text
            .toLowerCase()
            .replace(/[^\u4e00-\u9fff\w\s]/g, ' ') // 保留中文、英文、数字
            .split(/\s+/)
            .filter(word => word.length > 1 && !this.stopWords.has(word));
        
        // 统计词频
        const wordCount = {};
        words.forEach(word => {
            wordCount[word] = (wordCount[word] || 0) + 1;
        });
        
        // 按频率排序并返回前N个
        return Object.entries(wordCount)
            .sort((a, b) => b[1] - a[1])
            .slice(0, maxKeywords)
            .map(([word]) => word);
    }
    
    /**
     * 情感分析
     * @param {string} text - 输入文本
     * @returns {Object} 情感分析结果
     */
    analyzeSentiment(text) {
        if (!text || typeof text !== 'string') {
            return { sentiment: 'neutral', score: 0, confidence: 0 };
        }
        
        const lowerText = text.toLowerCase();
        
        let positiveCount = 0;
        let negativeCount = 0;
        
        // 统计正面词汇
        this.positiveWords.forEach(word => {
            const regex = new RegExp(word, 'g');
            const matches = lowerText.match(regex);
            if (matches) {
                positiveCount += matches.length;
            }
        });
        
        // 统计负面词汇
        this.negativeWords.forEach(word => {
            const regex = new RegExp(word, 'g');
            const matches = lowerText.match(regex);
            if (matches) {
                negativeCount += matches.length;
            }
        });
        
        // 计算情感倾向
        const totalWords = positiveCount + negativeCount;
        let sentiment = 'neutral';
        let score = 0;
        let confidence = 0;
        
        if (totalWords > 0) {
            if (positiveCount > negativeCount) {
                sentiment = 'positive';
                score = (positiveCount - negativeCount) / totalWords;
            } else if (negativeCount > positiveCount) {
                sentiment = 'negative';
                score = -(negativeCount - positiveCount) / totalWords;
            }
            
            confidence = Math.min(totalWords / 5, 1); // 最多5个情感词达到100%置信度
        }
        
        return {
            sentiment,
            score: Math.round(score * 100) / 100,
            confidence: Math.round(confidence * 100) / 100,
            positiveCount,
            negativeCount
        };
    }
    
    /**
     * 分析消息重要性
     * @param {string} text - 输入文本
     * @param {string} senderName - 发送者名称
     * @returns {Object} 重要性分析结果
     */
    analyzeImportance(text, senderName = '') {
        if (!text || typeof text !== 'string') {
            return { score: 0, level: 'low', reasons: [] };
        }
        
        const lowerText = text.toLowerCase();
        const lowerSender = senderName.toLowerCase();
        
        let score = 0;
        const reasons = [];
        
        // 检查重要关键词
        this.importantKeywords.forEach(keyword => {
            if (lowerText.includes(keyword)) {
                score += 0.3;
                reasons.push(`包含重要关键词: ${keyword}`);
            }
        });
        
        // 检查发送者重要性
        const importantSenders = ['老板', '领导', '经理', '总监', '客户'];
        importantSenders.forEach(sender => {
            if (lowerSender.includes(sender)) {
                score += 0.4;
                reasons.push(`重要发送者: ${sender}`);
            }
        });
        
        // 检查时间敏感性
        const timeKeywords = ['今天', '明天', '今晚', '现在', '马上', '立即'];
        timeKeywords.forEach(keyword => {
            if (lowerText.includes(keyword)) {
                score += 0.2;
                reasons.push(`时间敏感: ${keyword}`);
            }
        });
        
        // 检查问号数量（多个问号表示紧急）
        const questionMarks = (text.match(/[？?]/g) || []).length;
        if (questionMarks >= 2) {
            score += 0.2;
            reasons.push(`多个问号表示紧急`);
        }
        
        // 检查感叹号数量
        const exclamationMarks = (text.match(/[！!]/g) || []).length;
        if (exclamationMarks >= 2) {
            score += 0.1;
            reasons.push(`多个感叹号表示强调`);
        }
        
        // 限制分数范围
        score = Math.min(score, 1);
        
        // 确定重要性等级
        let level = 'low';
        if (score >= 0.7) {
            level = 'high';
        } else if (score >= 0.4) {
            level = 'medium';
        }
        
        return {
            score: Math.round(score * 100) / 100,
            level,
            reasons
        };
    }
    
    /**
     * 消息分类
     * @param {string} text - 输入文本
     * @returns {string} 消息类型
     */
    classifyMessage(text) {
        if (!text || typeof text !== 'string') {
            return 'unknown';
        }
        
        const lowerText = text.toLowerCase();
        
        // 问候语
        const greetings = ['你好', 'hi', 'hello', '早上好', '下午好', '晚上好', '在吗', '在不在'];
        if (greetings.some(greeting => lowerText.includes(greeting))) {
            return 'greeting';
        }
        
        // 问题
        const questionWords = ['吗', '？', '?', '什么', '怎么', '为什么', '如何', '怎样', '哪里', '谁'];
        if (questionWords.some(word => lowerText.includes(word))) {
            return 'question';
        }
        
        // 请求
        const requestWords = ['请', '帮忙', '能否', '可以', '麻烦', '帮我', '求', '拜托'];
        if (requestWords.some(word => lowerText.includes(word))) {
            return 'request';
        }
        
        // 通知
        const notificationWords = ['通知', '提醒', '记得', '别忘了', '注意', '会议', '安排'];
        if (notificationWords.some(word => lowerText.includes(word))) {
            return 'notification';
        }
        
        // 感谢
        const thankWords = ['谢谢', '感谢', '多谢', 'thanks', 'thank you'];
        if (thankWords.some(word => lowerText.includes(word))) {
            return 'thanks';
        }
        
        // 确认
        const confirmWords = ['好的', '收到', '明白', '知道了', 'ok', 'okay'];
        if (confirmWords.some(word => lowerText.includes(word))) {
            return 'confirmation';
        }
        
        return 'general';
    }
    
    /**
     * 清理文本
     * @param {string} text - 输入文本
     * @returns {string} 清理后的文本
     */
    cleanText(text) {
        if (!text || typeof text !== 'string') {
            return '';
        }
        
        return text
            .trim()
            .replace(/\s+/g, ' ') // 合并多个空格
            .replace(/[^\u4e00-\u9fff\w\s.,!?;:()（）【】""''""''，。！？；：]/g, '') // 移除特殊字符
            .trim();
    }
    
    /**
     * 检测语言
     * @param {string} text - 输入文本
     * @returns {string} 语言类型
     */
    detectLanguage(text) {
        if (!text || typeof text !== 'string') {
            return 'unknown';
        }
        
        const chineseChars = (text.match(/[\u4e00-\u9fff]/g) || []).length;
        const englishChars = (text.match(/[a-zA-Z]/g) || []).length;
        const totalChars = text.length;
        
        if (chineseChars / totalChars > 0.3) {
            return 'chinese';
        } else if (englishChars / totalChars > 0.5) {
            return 'english';
        } else {
            return 'mixed';
        }
    }
    
    /**
     * 提取联系方式
     * @param {string} text - 输入文本
     * @returns {Object} 联系方式信息
     */
    extractContactInfo(text) {
        if (!text || typeof text !== 'string') {
            return { phones: [], emails: [], urls: [] };
        }
        
        const result = {
            phones: [],
            emails: [],
            urls: []
        };
        
        // 提取手机号
        const phoneRegex = /1[3-9]\d{9}/g;
        const phones = text.match(phoneRegex);
        if (phones) {
            result.phones = [...new Set(phones)];
        }
        
        // 提取邮箱
        const emailRegex = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g;
        const emails = text.match(emailRegex);
        if (emails) {
            result.emails = [...new Set(emails)];
        }
        
        // 提取URL
        const urlRegex = /https?:\/\/[^\s]+/g;
        const urls = text.match(urlRegex);
        if (urls) {
            result.urls = [...new Set(urls)];
        }
        
        return result;
    }
    
    /**
     * 计算文本相似度
     * @param {string} text1 - 文本1
     * @param {string} text2 - 文本2
     * @returns {number} 相似度分数 (0-1)
     */
    calculateSimilarity(text1, text2) {
        if (!text1 || !text2) return 0;
        
        const words1 = new Set(this.extractKeywords(text1, 20));
        const words2 = new Set(this.extractKeywords(text2, 20));
        
        const intersection = new Set([...words1].filter(x => words2.has(x)));
        const union = new Set([...words1, ...words2]);
        
        return union.size > 0 ? intersection.size / union.size : 0;
    }
}

// 导出工具类
if (typeof window !== 'undefined') {
    window.TextAnalyzer = TextAnalyzer;
}