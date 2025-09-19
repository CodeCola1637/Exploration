"""
模拟微信机器人
用于测试整个流程，不依赖真实的微信接口
"""

import asyncio
import random
from typing import Optional, Dict, Any
from datetime import datetime
from loguru import logger

from ..config import settings
from ..core.message_handler import MessageHandler
from ..core.reply_strategy import ReplyStrategyEngine
from ..utils.logger import setup_logger


class MockWechatBot:
    """模拟微信机器人"""
    
    def __init__(self):
        """初始化模拟机器人"""
        self.message_handler = MessageHandler()
        self.reply_engine = ReplyStrategyEngine()
        self.is_running = False
        
        # 模拟联系人数据
        self.mock_contacts = [
            {"id": "contact_001", "name": "张三", "type": "friend"},
            {"id": "contact_002", "name": "李四", "type": "work"},
            {"id": "contact_003", "name": "王五", "type": "family"},
        ]
        
        # 模拟消息数据
        self.mock_messages = [
            "你好",
            "在吗？",
            "有个问题想问你",
            "今天天气怎么样？",
            "晚上一起吃饭吧",
            "工作忙吗？",
            "谢谢你的帮助",
            "明天见",
        ]
        
        # 设置日志
        setup_logger()
        logger.info("模拟微信机器人初始化完成")
    
    async def start(self):
        """启动模拟机器人"""
        try:
            logger.info("正在启动模拟微信机器人...")
            self.is_running = True
            
            logger.info("模拟微信机器人启动成功！")
            logger.info("开始模拟消息接收...")
            
            # 模拟消息接收
            await self._simulate_messages()
            
        except Exception as e:
            logger.error(f"启动模拟机器人失败: {e}")
            raise
    
    async def stop(self):
        """停止机器人"""
        if self.is_running:
            logger.info("正在停止模拟微信机器人...")
            self.is_running = False
            logger.info("模拟微信机器人已停止")
    
    async def _simulate_messages(self):
        """模拟消息接收"""
        message_count = 0
        
        while self.is_running and message_count < 5:  # 模拟接收5条消息
            try:
                # 随机选择联系人和消息
                contact = random.choice(self.mock_contacts)
                message_content = random.choice(self.mock_messages)
                
                # 构造消息信息
                message_info = {
                    "message_id": f"msg_{message_count:03d}",
                    "sender_id": contact["id"],
                    "sender_name": contact["name"],
                    "content": message_content,
                    "message_type": "text",
                    "is_room_message": False,  # 只模拟个人消息
                    "room_info": None,
                    "timestamp": datetime.now()
                }
                
                logger.info(f"模拟收到消息: {contact['name']} -> {message_content}")
                
                # 处理消息
                await self._process_message(message_info)
                
                message_count += 1
                
                # 等待一段时间再处理下一条消息
                await asyncio.sleep(2)
                
            except Exception as e:
                logger.error(f"模拟消息处理失败: {e}")
                break
        
        logger.info("模拟消息接收完成")
    
    async def _process_message(self, message_info: Dict[str, Any]):
        """处理消息"""
        try:
            # 调用消息处理器
            result = await self.message_handler.handle_message(message_info)
            
            if result.get("processed"):
                logger.info(f"消息处理成功: {result}")
                
                # 将处理结果合并到原始消息信息中
                enhanced_message_info = {**message_info, **result}
                
                # 生成回复
                reply = await self.reply_engine.generate_reply(enhanced_message_info)
                
                if reply:
                    logger.info(f"生成回复: {reply}")
                    # 这里可以添加发送回复的逻辑
                else:
                    logger.info("未生成回复")
            else:
                logger.warning(f"消息处理失败: {result}")
                
        except Exception as e:
            logger.error(f"处理消息时发生错误: {e}")
    
    def get_status(self) -> Dict[str, Any]:
        """获取机器人状态"""
        return {
            "is_running": self.is_running,
            "bot_name": "mock-wechat-bot",
            "version": settings.app.version,
            "type": "mock"
        }
