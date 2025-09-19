"""
自动回复策略引擎
负责根据消息内容和策略生成合适的回复
"""

import random
from typing import Dict, Any, Optional, List
from datetime import datetime, time
from loguru import logger

from ..config import settings
from ..services.ai_service import AIService
from ..services.database import DatabaseService


class ReplyStrategyEngine:
    """自动回复策略引擎"""
    
    def __init__(self):
        """初始化策略引擎"""
        self.ai_service = AIService()
        self.db_service = DatabaseService()
        
        # 基础回复模板 - 测试版本，统一回复"好的"
        self.reply_templates = {
            "greeting": ["好的"],
            "question": ["好的"],
            "request": ["好的"],
            "notification": ["好的"],
            "default": ["好的"]
        }
        
        # 工作时间配置
        self.work_hours = {
            "start": time(9, 0),   # 9:00
            "end": time(18, 0)     # 18:00
        }
        
        # 联系人回复策略 - 测试版本，只回复个人消息
        self.contact_strategies = {
            "work_contact": {
                "priority": "high",
                "template_style": "professional",
                "auto_reply_enabled": True
            },
            "family_contact": {
                "priority": "high", 
                "template_style": "warm",
                "auto_reply_enabled": True
            },
            "friend_contact": {
                "priority": "medium",
                "template_style": "casual",
                "auto_reply_enabled": True
            },
            "work_group": {
                "priority": "high",
                "template_style": "professional",
                "auto_reply_enabled": False  # 群消息不自动回复
            },
            "family_group": {
                "priority": "medium",
                "template_style": "warm", 
                "auto_reply_enabled": False  # 群消息不自动回复
            },
            "friend_group": {
                "priority": "low",
                "template_style": "casual",
                "auto_reply_enabled": False  # 群消息不自动回复
            }
        }
        
        logger.info("自动回复策略引擎初始化完成")
    
    async def generate_reply(self, message_info: Dict[str, Any]) -> Optional[str]:
        """生成自动回复"""
        try:
            # 检查是否应该自动回复
            if not await self._should_generate_reply(message_info):
                return None
            
            # 获取回复策略
            strategy = await self._get_reply_strategy(message_info)
            
            # 生成回复内容
            reply_content = await self._generate_reply_content(message_info, strategy)
            
            # 记录回复
            await self._log_reply(message_info, reply_content)
            
            return reply_content
            
        except Exception as e:
            logger.error(f"生成自动回复失败: {e}")
            return None
    
    async def _should_generate_reply(self, message_info: Dict[str, Any]) -> bool:
        """判断是否应该生成回复"""
        # 检查是否在工作时间
        if not self._is_work_time():
            logger.info("不在工作时间，不生成回复")
            return False
        
        # 检查联系人策略
        category = message_info.get("category", "")
        strategy = self.contact_strategies.get(category, {})
        
        logger.info(f"检查回复策略: category={category}, strategy={strategy}")
        
        if not strategy.get("auto_reply_enabled", False):
            logger.info(f"联系人策略禁用自动回复: {category}")
            return False
        
        # 检查消息类型
        detected_type = message_info.get("detected_type", "")
        if detected_type == "empty":
            logger.info("消息类型为空，不生成回复")
            return False
        
        # 检查是否已经回复过（避免重复回复）
        sender_id = message_info.get("sender_id")
        if await self._has_recent_reply(sender_id):
            logger.info(f"最近已回复过 {sender_id}，不重复回复")
            return False
        
        logger.info("所有检查通过，可以生成回复")
        return True
    
    def _is_work_time(self) -> bool:
        """判断是否在工作时间 - 测试版本，始终返回True"""
        return True  # 测试时始终允许回复
    
    async def _get_reply_strategy(self, message_info: Dict[str, Any]) -> Dict[str, Any]:
        """获取回复策略"""
        category = message_info.get("category", "")
        detected_type = message_info.get("detected_type", "")
        
        # 获取联系人策略
        contact_strategy = self.contact_strategies.get(category, {})
        
        # 获取消息类型策略
        message_type_strategy = {
            "template_type": detected_type,
            "style": contact_strategy.get("template_style", "default")
        }
        
        return {
            **contact_strategy,
            **message_type_strategy
        }
    
    async def _generate_reply_content(self, message_info: Dict[str, Any], 
                                    strategy: Dict[str, Any]) -> str:
        """生成回复内容"""
        detected_type = message_info.get("detected_type", "")
        content = message_info.get("cleaned_content", "")
        sender_name = message_info.get("sender_name", "")
        
        # 选择回复方式
        if strategy.get("priority") == "high" and settings.openai.api_key:
            # 高优先级消息使用AI生成回复
            return await self._generate_ai_reply(message_info, strategy)
        else:
            # 使用模板回复
            return await self._generate_template_reply(detected_type, strategy, sender_name)
    
    async def _generate_ai_reply(self, message_info: Dict[str, Any], 
                               strategy: Dict[str, Any]) -> str:
        """使用AI生成回复"""
        try:
            content = message_info.get("cleaned_content", "")
            sender_name = message_info.get("sender_name", "")
            detected_type = message_info.get("detected_type", "")
            
            # 构建AI提示词
            prompt = self._build_ai_prompt(content, sender_name, detected_type, strategy)
            
            # 调用AI服务
            ai_reply = await self.ai_service.generate_reply(prompt)
            
            if ai_reply:
                return ai_reply
            
            # AI回复失败，回退到模板回复
            return await self._generate_template_reply(detected_type, strategy, sender_name)
            
        except Exception as e:
            logger.error(f"AI生成回复失败: {e}")
            return await self._generate_template_reply(
                message_info.get("detected_type", "default"), 
                strategy, 
                message_info.get("sender_name", "")
            )
    
    def _build_ai_prompt(self, content: str, sender_name: str, 
                        detected_type: str, strategy: Dict[str, Any]) -> str:
        """构建AI提示词"""
        style = strategy.get("template_style", "default")
        
        prompt = f"""
你是一个智能助手，需要帮我生成微信自动回复。

消息内容：{content}
发送者：{sender_name}
消息类型：{detected_type}
回复风格：{style}

请生成一个简短、礼貌的自动回复，要求：
1. 长度控制在20字以内
2. 语气要符合{style}风格
3. 表示收到了消息，稍后会回复
4. 不要透露这是自动回复

回复：
"""
        return prompt.strip()
    
    async def _generate_template_reply(self, detected_type: str, 
                                     strategy: Dict[str, Any], 
                                     sender_name: str) -> str:
        """使用模板生成回复"""
        # 获取模板列表
        templates = self.reply_templates.get(detected_type, self.reply_templates["default"])
        
        # 根据风格调整模板
        style = strategy.get("template_style", "default")
        if style == "professional":
            templates = [t for t in templates if "你好" in t or "收到" in t]
        elif style == "warm":
            templates = [t for t in templates if "谢谢" in t or "好的" in t]
        
        # 随机选择一个模板
        if templates:
            reply = random.choice(templates)
        else:
            reply = random.choice(self.reply_templates["default"])
        
        # 个性化处理
        if sender_name and "{name}" in reply:
            reply = reply.replace("{name}", sender_name)
        
        return reply
    
    async def _has_recent_reply(self, sender_id: str, minutes: int = 30) -> bool:
        """检查是否最近已经回复过 - 测试版本，始终返回False"""
        return False  # 测试时允许重复回复
    
    async def _log_reply(self, message_info: Dict[str, Any], reply_content: str):
        """记录回复"""
        try:
            reply_data = {
                "original_message_id": message_info.get("message_id"),
                "sender_id": message_info.get("sender_id"),
                "sender_name": message_info.get("sender_name"),
                "reply_content": reply_content,
                "reply_type": "auto",
                "timestamp": datetime.now()
            }
            
            await self.db_service.save_reply(reply_data)
            
        except Exception as e:
            logger.error(f"记录回复失败: {e}")
    
    async def update_strategy(self, category: str, strategy_config: Dict[str, Any]):
        """更新回复策略"""
        try:
            if category in self.contact_strategies:
                self.contact_strategies[category].update(strategy_config)
                logger.info(f"已更新 {category} 的回复策略")
            else:
                logger.warning(f"未知的联系人类型: {category}")
        except Exception as e:
            logger.error(f"更新策略失败: {e}")
    
    async def get_strategy_status(self) -> Dict[str, Any]:
        """获取策略状态"""
        return {
            "contact_strategies": self.contact_strategies,
            "work_hours": self.work_hours,
            "is_work_time": self._is_work_time(),
            "ai_enabled": bool(settings.openai.api_key)
        }
