"""
微信机器人核心模块
基于Wechaty实现微信消息的监听和处理
"""

import asyncio
from typing import Optional, Dict, Any
from loguru import logger
from wechaty import Wechaty, Contact, Message, Room
from wechaty.user import MessageType

from ..config import settings
from ..core.message_handler import MessageHandler
from ..core.reply_strategy import ReplyStrategyEngine
from ..utils.logger import setup_logger


class WechatBot:
    """微信机器人主类"""
    
    def __init__(self):
        """初始化机器人"""
        self.bot: Optional[Wechaty] = None
        self.message_handler = MessageHandler()
        self.reply_engine = ReplyStrategyEngine()
        self.is_running = False
        
        # 设置日志
        setup_logger()
        logger.info("微信机器人初始化完成")
    
    async def start(self):
        """启动机器人"""
        try:
            logger.info("正在启动微信机器人...")
            
            # 创建Wechaty实例
            self.bot = Wechaty(
                name="auto-reply-bot",
                # 这里可以添加更多配置
            )
            
            # 注册事件处理器
            self._register_handlers()
            
            # 启动机器人
            await self.bot.start()
            self.is_running = True
            
            logger.info("微信机器人启动成功！")
            
        except Exception as e:
            logger.error(f"启动微信机器人失败: {e}")
            raise
    
    async def stop(self):
        """停止机器人"""
        if self.bot and self.is_running:
            logger.info("正在停止微信机器人...")
            await self.bot.stop()
            self.is_running = False
            logger.info("微信机器人已停止")
    
    def _register_handlers(self):
        """注册事件处理器"""
        if not self.bot:
            return
        
        # 注册消息事件
        self.bot.on('message', self._on_message)
        
        # 注册登录事件
        self.bot.on('login', self._on_login)
        
        # 注册登出事件
        self.bot.on('logout', self._on_logout)
        
        # 注册错误事件
        self.bot.on('error', self._on_error)
        
        logger.info("事件处理器注册完成")
    
    async def _on_login(self, contact: Contact):
        """登录事件处理"""
        logger.info(f"机器人已登录: {contact.name}")
    
    async def _on_logout(self, contact: Contact):
        """登出事件处理"""
        logger.info(f"机器人已登出: {contact.name}")
    
    async def _on_error(self, error: Exception):
        """错误事件处理"""
        logger.error(f"机器人发生错误: {error}")
    
    async def _on_message(self, message: Message):
        """消息事件处理"""
        try:
            # 忽略自己发送的消息
            if message.is_self():
                return
            
            # 获取消息信息
            message_info = await self._extract_message_info(message)
            
            # 记录消息
            logger.info(f"收到消息: {message_info['content'][:50]}...")
            
            # 处理消息
            await self.message_handler.handle_message(message_info)
            
            # 生成回复
            reply = await self.reply_engine.generate_reply(message_info)
            
            if reply:
                # 发送回复
                await self._send_reply(message, reply)
                logger.info(f"已发送回复: {reply[:50]}...")
            
        except Exception as e:
            logger.error(f"处理消息时发生错误: {e}")
    
    async def _extract_message_info(self, message: Message) -> Dict[str, Any]:
        """提取消息信息"""
        try:
            # 获取发送者信息
            contact = message.talker()
            sender_name = await contact.name()
            sender_id = contact.contact_id
            
            # 获取消息内容
            content = message.text()
            message_type = message.type()
            
            # 获取房间信息（如果是群消息）
            room = message.room()
            room_info = None
            if room:
                room_name = await room.topic()
                room_id = room.room_id
                room_info = {
                    "room_id": room_id,
                    "room_name": room_name
                }
            
            # 获取消息时间
            timestamp = message.date()
            
            return {
                "message_id": message.message_id,
                "sender_id": sender_id,
                "sender_name": sender_name,
                "content": content,
                "message_type": message_type,
                "room_info": room_info,
                "timestamp": timestamp,
                "is_room_message": room is not None
            }
            
        except Exception as e:
            logger.error(f"提取消息信息失败: {e}")
            return {}
    
    async def _send_reply(self, original_message: Message, reply_content: str):
        """发送回复消息"""
        try:
            # 发送回复
            await original_message.say(reply_content)
            
        except Exception as e:
            logger.error(f"发送回复失败: {e}")
    
    async def send_message_to_contact(self, contact_id: str, content: str) -> bool:
        """向指定联系人发送消息"""
        try:
            if not self.bot:
                return False
            
            contact = await self.bot.Contact.find({"id": contact_id})
            if contact:
                await contact.say(content)
                logger.info(f"已向 {contact_id} 发送消息")
                return True
            else:
                logger.warning(f"未找到联系人: {contact_id}")
                return False
                
        except Exception as e:
            logger.error(f"发送消息失败: {e}")
            return False
    
    async def send_message_to_room(self, room_id: str, content: str) -> bool:
        """向指定群聊发送消息"""
        try:
            if not self.bot:
                return False
            
            room = await self.bot.Room.find({"id": room_id})
            if room:
                await room.say(content)
                logger.info(f"已向群聊 {room_id} 发送消息")
                return True
            else:
                logger.warning(f"未找到群聊: {room_id}")
                return False
                
        except Exception as e:
            logger.error(f"发送群消息失败: {e}")
            return False
    
    def get_status(self) -> Dict[str, Any]:
        """获取机器人状态"""
        return {
            "is_running": self.is_running,
            "bot_name": "auto-reply-bot",
            "version": settings.app.version
        }
