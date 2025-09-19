"""
消息处理模块
负责消息的解析、分类和预处理
"""

import re
from typing import Dict, Any, List, Optional
from datetime import datetime
from loguru import logger

from ..config import settings
from ..models.message import MessageModel
from ..services.database import DatabaseService
from ..utils.text_analyzer import TextAnalyzer


class MessageHandler:
    """消息处理器"""
    
    def __init__(self):
        """初始化消息处理器"""
        self.db_service = DatabaseService()
        self.text_analyzer = TextAnalyzer()
        
        # 重要关键词列表
        self.important_keywords = [
            "紧急", "急事", "重要", "会议", "工作", "项目", "deadline",
            "老板", "领导", "客户", "合同", "协议", "付款", "发票"
        ]
        
        # 自动回复关键词列表
        self.auto_reply_keywords = [
            "在吗", "你好", "忙吗", "有空吗", "方便吗", "打扰了"
        ]
        
        logger.info("消息处理器初始化完成")
    
    async def handle_message(self, message_info: Dict[str, Any]) -> Dict[str, Any]:
        """处理消息"""
        try:
            # 消息预处理
            processed_message = await self._preprocess_message(message_info)
            
            # 消息分类
            message_category = await self._categorize_message(processed_message)
            
            # 重要性评估
            importance_score = await self._evaluate_importance(processed_message)
            
            # 情感分析
            sentiment = await self._analyze_sentiment(processed_message)
            
            # 保存消息到数据库
            await self._save_message(processed_message, message_category, importance_score, sentiment)
            
            # 返回处理结果
            return {
                "processed": True,
                "category": message_category,
                "importance_score": importance_score,
                "sentiment": sentiment,
                "should_auto_reply": await self._should_auto_reply(processed_message),
                "is_important": importance_score > 0.7
            }
            
        except Exception as e:
            logger.error(f"处理消息失败: {e}")
            return {"processed": False, "error": str(e)}
    
    async def _preprocess_message(self, message_info: Dict[str, Any]) -> Dict[str, Any]:
        """消息预处理"""
        content = message_info.get("content", "")
        
        # 清理文本
        cleaned_content = self._clean_text(content)
        
        # 提取关键词
        keywords = self.text_analyzer.extract_keywords(cleaned_content)
        
        # 检测消息类型
        message_type = self._detect_message_type(content)
        
        return {
            **message_info,
            "cleaned_content": cleaned_content,
            "keywords": keywords,
            "detected_type": message_type,
            "processed_at": datetime.now()
        }
    
    def _clean_text(self, text: str) -> str:
        """清理文本"""
        if not text:
            return ""
        
        # 移除多余空格
        text = re.sub(r'\s+', ' ', text.strip())
        
        # 移除特殊字符（保留中文、英文、数字、基本标点）
        text = re.sub(r'[^\u4e00-\u9fff\w\s.,!?;:()（）【】""''""''，。！？；：]', '', text)
        
        return text
    
    def _detect_message_type(self, content: str) -> str:
        """检测消息类型"""
        if not content:
            return "empty"
        
        # 检测是否为问候语
        greetings = ["你好", "hi", "hello", "早上好", "下午好", "晚上好"]
        if any(greeting in content.lower() for greeting in greetings):
            return "greeting"
        
        # 检测是否为问题
        question_words = ["吗", "？", "?", "什么", "怎么", "为什么", "如何"]
        if any(word in content for word in question_words):
            return "question"
        
        # 检测是否为请求
        request_words = ["请", "帮忙", "能否", "可以", "麻烦"]
        if any(word in content for word in request_words):
            return "request"
        
        # 检测是否为通知
        notification_words = ["通知", "提醒", "记得", "别忘了"]
        if any(word in content for word in notification_words):
            return "notification"
        
        return "general"
    
    async def _categorize_message(self, message_info: Dict[str, Any]) -> str:
        """消息分类"""
        content = message_info.get("cleaned_content", "")
        sender_name = message_info.get("sender_name", "")
        is_room_message = message_info.get("is_room_message", False)
        
        # 群消息分类
        if is_room_message:
            room_name = message_info.get("room_info", {}).get("room_name", "")
            
            # 工作群
            if any(word in room_name for word in ["工作", "项目", "团队", "部门"]):
                return "work_group"
            
            # 朋友群
            if any(word in room_name for word in ["朋友", "同学", "聚会", "聊天"]):
                return "friend_group"
            
            # 家庭群
            if any(word in room_name for word in ["家庭", "家人", "亲戚"]):
                return "family_group"
            
            return "other_group"
        
        # 私聊分类
        # 这里可以根据联系人名称或历史记录进行分类
        # 暂时使用简单规则
        if any(word in sender_name for word in ["工作", "同事", "老板"]):
            return "work_contact"
        
        if any(word in sender_name for word in ["家人", "父母", "亲戚"]):
            return "family_contact"
        
        return "friend_contact"
    
    async def _evaluate_importance(self, message_info: Dict[str, Any]) -> float:
        """评估消息重要性"""
        content = message_info.get("cleaned_content", "")
        sender_name = message_info.get("sender_name", "")
        category = message_info.get("category", "")
        keywords = message_info.get("keywords", [])
        
        importance_score = 0.0
        
        # 基于关键词的重要性评分
        for keyword in self.important_keywords:
            if keyword in content:
                importance_score += 0.2
        
        # 基于发送者的重要性评分
        if category == "work_contact":
            importance_score += 0.3
        elif category == "family_contact":
            importance_score += 0.2
        
        # 基于消息类型的评分
        detected_type = message_info.get("detected_type", "")
        if detected_type == "request":
            importance_score += 0.2
        elif detected_type == "notification":
            importance_score += 0.3
        
        # 基于时间的评分（工作时间消息更重要）
        current_hour = datetime.now().hour
        if 9 <= current_hour <= 18:  # 工作时间
            importance_score += 0.1
        
        # 限制分数范围
        return min(importance_score, 1.0)
    
    async def _analyze_sentiment(self, message_info: Dict[str, Any]) -> Dict[str, Any]:
        """情感分析"""
        content = message_info.get("cleaned_content", "")
        
        # 简单的情感分析（后续可以集成更复杂的AI模型）
        positive_words = ["好", "棒", "赞", "开心", "高兴", "满意", "谢谢"]
        negative_words = ["不好", "糟糕", "生气", "失望", "问题", "错误", "失败"]
        
        positive_count = sum(1 for word in positive_words if word in content)
        negative_count = sum(1 for word in negative_words if word in content)
        
        if positive_count > negative_count:
            sentiment = "positive"
            score = 0.7
        elif negative_count > positive_count:
            sentiment = "negative"
            score = -0.7
        else:
            sentiment = "neutral"
            score = 0.0
        
        return {
            "sentiment": sentiment,
            "score": score,
            "positive_count": positive_count,
            "negative_count": negative_count
        }
    
    async def _should_auto_reply(self, message_info: Dict[str, Any]) -> bool:
        """判断是否应该自动回复"""
        content = message_info.get("cleaned_content", "")
        category = message_info.get("category", "")
        
        # 检查是否包含自动回复关键词
        for keyword in self.auto_reply_keywords:
            if keyword in content:
                return True
        
        # 根据消息类型判断
        detected_type = message_info.get("detected_type", "")
        if detected_type in ["greeting", "question"]:
            return True
        
        # 根据联系人类型判断
        if category in ["friend_contact", "family_contact"]:
            return True
        
        return False
    
    async def _save_message(self, message_info: Dict[str, Any], category: str, 
                          importance_score: float, sentiment: Dict[str, Any]):
        """保存消息到数据库"""
        try:
            message_data = {
                "message_id": message_info.get("message_id"),
                "sender_id": message_info.get("sender_id"),
                "sender_name": message_info.get("sender_name"),
                "content": message_info.get("content"),
                "cleaned_content": message_info.get("cleaned_content"),
                "message_type": message_info.get("message_type"),
                "category": category,
                "importance_score": importance_score,
                "sentiment": sentiment.get("sentiment"),
                "sentiment_score": sentiment.get("score"),
                "is_room_message": message_info.get("is_room_message"),
                "room_info": message_info.get("room_info"),
                "timestamp": message_info.get("timestamp"),
                "processed_at": message_info.get("processed_at")
            }
            
            await self.db_service.save_message(message_data)
            
        except Exception as e:
            logger.error(f"保存消息失败: {e}")
    
    async def get_message_history(self, sender_id: str, limit: int = 10) -> List[Dict[str, Any]]:
        """获取消息历史"""
        try:
            return await self.db_service.get_message_history(sender_id, limit)
        except Exception as e:
            logger.error(f"获取消息历史失败: {e}")
            return []
    
    async def get_important_messages(self, hours: int = 24) -> List[Dict[str, Any]]:
        """获取重要消息"""
        try:
            return await self.db_service.get_important_messages(hours)
        except Exception as e:
            logger.error(f"获取重要消息失败: {e}")
            return []
