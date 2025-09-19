"""
文本分析工具模块
"""

import re
import jieba
from typing import List, Dict, Any
from collections import Counter


class TextAnalyzer:
    """文本分析器"""
    
    def __init__(self):
        """初始化文本分析器"""
        # 停用词列表
        self.stop_words = {
            "的", "了", "在", "是", "我", "你", "他", "她", "它", "们", "这", "那", 
            "有", "和", "就", "都", "而", "及", "与", "或", "但", "如果", "因为", 
            "所以", "然后", "但是", "不过", "而且", "或者", "虽然", "尽管", "即使",
            "只要", "除非", "无论", "不管", "除了", "关于", "对于", "通过", "根据",
            "按照", "依据", "由于", "为了", "以便", "以免", "除非", "直到", "自从"
        }
        
        # 情感词典
        self.positive_words = {
            "好", "棒", "赞", "优秀", "完美", "满意", "开心", "高兴", "快乐", "兴奋",
            "喜欢", "爱", "感谢", "谢谢", "不错", "很好", "太好了", "太棒了", "赞一个",
            "支持", "同意", "正确", "对", "是的", "当然", "肯定", "确定", "明白"
        }
        
        self.negative_words = {
            "不好", "糟糕", "差", "烂", "失败", "错误", "问题", "麻烦", "困难", "复杂",
            "生气", "愤怒", "失望", "沮丧", "难过", "伤心", "痛苦", "讨厌", "恨", "烦",
            "不同意", "反对", "错误", "不对", "不是", "没有", "不能", "不会", "不行"
        }
    
    def extract_keywords(self, text: str, top_k: int = 10) -> List[str]:
        """提取关键词"""
        if not text:
            return []
        
        try:
            # 分词
            words = jieba.lcut(text)
            
            # 过滤停用词和短词
            filtered_words = [
                word for word in words 
                if len(word) > 1 and word not in self.stop_words
            ]
            
            # 统计词频
            word_count = Counter(filtered_words)
            
            # 返回前k个关键词
            return [word for word, count in word_count.most_common(top_k)]
            
        except Exception as e:
            print(f"关键词提取失败: {e}")
            return []
    
    def analyze_sentiment(self, text: str) -> Dict[str, Any]:
        """情感分析"""
        if not text:
            return {"sentiment": "neutral", "score": 0.0, "confidence": 0.0}
        
        try:
            positive_count = sum(1 for word in self.positive_words if word in text)
            negative_count = sum(1 for word in self.negative_words if word in text)
            
            total_words = len(text)
            if total_words == 0:
                return {"sentiment": "neutral", "score": 0.0, "confidence": 0.0}
            
            # 计算情感分数
            sentiment_score = (positive_count - negative_count) / total_words
            
            # 确定情感类型
            if sentiment_score > 0.1:
                sentiment = "positive"
                confidence = min(abs(sentiment_score) * 10, 1.0)
            elif sentiment_score < -0.1:
                sentiment = "negative"
                confidence = min(abs(sentiment_score) * 10, 1.0)
            else:
                sentiment = "neutral"
                confidence = 0.5
            
            return {
                "sentiment": sentiment,
                "score": sentiment_score,
                "confidence": confidence,
                "positive_count": positive_count,
                "negative_count": negative_count
            }
            
        except Exception as e:
            print(f"情感分析失败: {e}")
            return {"sentiment": "neutral", "score": 0.0, "confidence": 0.0}
    
    def classify_message_type(self, text: str) -> str:
        """消息类型分类"""
        if not text:
            return "empty"
        
        # 问候语
        greetings = ["你好", "hi", "hello", "早上好", "下午好", "晚上好", "嗨"]
        if any(greeting in text.lower() for greeting in greetings):
            return "greeting"
        
        # 问题
        question_words = ["吗", "？", "?", "什么", "怎么", "为什么", "如何", "哪里", "哪个", "谁"]
        if any(word in text for word in question_words):
            return "question"
        
        # 请求
        request_words = ["请", "帮忙", "能否", "可以", "麻烦", "帮", "求", "需要"]
        if any(word in text for word in request_words):
            return "request"
        
        # 通知
        notification_words = ["通知", "提醒", "记得", "别忘了", "注意", "重要", "紧急"]
        if any(word in text for word in notification_words):
            return "notification"
        
        # 感谢
        thanks_words = ["谢谢", "感谢", "多谢", "谢了", "thanks", "thank you"]
        if any(word in text.lower() for word in thanks_words):
            return "thanks"
        
        return "general"
    
    def extract_entities(self, text: str) -> Dict[str, List[str]]:
        """实体提取"""
        if not text:
            return {}
        
        entities = {
            "time": [],
            "location": [],
            "person": [],
            "organization": [],
            "number": []
        }
        
        try:
            # 时间实体
            time_patterns = [
                r'\d{4}年\d{1,2}月\d{1,2}日',
                r'\d{1,2}月\d{1,2}日',
                r'\d{1,2}:\d{2}',
                r'今天', r'明天', r'后天', r'昨天', r'前天',
                r'上午', r'下午', r'晚上', r'中午'
            ]
            
            for pattern in time_patterns:
                matches = re.findall(pattern, text)
                entities["time"].extend(matches)
            
            # 数字实体
            number_pattern = r'\d+'
            numbers = re.findall(number_pattern, text)
            entities["number"].extend(numbers)
            
            # 地点实体（简单匹配）
            location_words = ["北京", "上海", "广州", "深圳", "杭州", "南京", "武汉", "成都", "重庆", "西安"]
            for word in location_words:
                if word in text:
                    entities["location"].append(word)
            
            # 人名实体（简单匹配，实际应用中需要使用更复杂的NLP模型）
            person_words = ["张", "王", "李", "赵", "刘", "陈", "杨", "黄", "周", "吴"]
            for word in person_words:
                if word in text:
                    entities["person"].append(word)
            
            return entities
            
        except Exception as e:
            print(f"实体提取失败: {e}")
            return entities
    
    def calculate_importance(self, text: str, keywords: List[str] = None) -> float:
        """计算消息重要性"""
        if not text:
            return 0.0
        
        importance_score = 0.0
        
        # 基于关键词的重要性
        important_keywords = [
            "紧急", "急事", "重要", "会议", "工作", "项目", "deadline",
            "老板", "领导", "客户", "合同", "协议", "付款", "发票",
            "面试", "考试", "成绩", "结果", "通知", "决定"
        ]
        
        for keyword in important_keywords:
            if keyword in text:
                importance_score += 0.2
        
        # 基于消息类型的重要性
        message_type = self.classify_message_type(text)
        type_importance = {
            "notification": 0.3,
            "request": 0.2,
            "question": 0.1,
            "greeting": 0.05,
            "thanks": 0.05,
            "general": 0.0
        }
        importance_score += type_importance.get(message_type, 0.0)
        
        # 基于长度的重要性（长消息可能更重要）
        if len(text) > 100:
            importance_score += 0.1
        elif len(text) > 50:
            importance_score += 0.05
        
        # 限制分数范围
        return min(importance_score, 1.0)
    
    def clean_text(self, text: str) -> str:
        """清理文本"""
        if not text:
            return ""
        
        # 移除多余空格
        text = re.sub(r'\s+', ' ', text.strip())
        
        # 移除特殊字符（保留中文、英文、数字、基本标点）
        text = re.sub(r'[^\u4e00-\u9fff\w\s.,!?;:()（）【】""''""''，。！？；：]', '', text)
        
        return text
