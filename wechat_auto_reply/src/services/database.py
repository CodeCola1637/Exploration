"""
数据库服务模块
负责数据库连接、操作和事务管理
"""

import asyncio
from typing import List, Dict, Any, Optional
from datetime import datetime, timedelta
from sqlalchemy import create_engine, select, update, delete, and_, or_, desc
from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession
from sqlalchemy.orm import sessionmaker
from loguru import logger

from ..config import settings
from ..models.message import MessageModel
from ..models.reply import ReplyModel
from ..models.contact import ContactModel


class DatabaseService:
    """数据库服务类"""
    
    def __init__(self):
        """初始化数据库服务"""
        self.engine = None
        self.async_session = None
        self._initialize_database()
    
    def _initialize_database(self):
        """初始化数据库连接"""
        try:
            # 创建数据库引擎
            if settings.database.url.startswith("sqlite"):
                # SQLite配置
                self.engine = create_engine(
                    settings.database.url,
                    echo=settings.database.echo,
                    connect_args={"check_same_thread": False}
                )
            else:
                # 其他数据库配置
                self.engine = create_engine(
                    settings.database.url,
                    echo=settings.database.echo
                )
            
            # 创建会话工厂
            SessionLocal = sessionmaker(
                autocommit=False,
                autoflush=False,
                bind=self.engine
            )
            self.SessionLocal = SessionLocal
            
            # 创建表
            self._create_tables()
            
            logger.info("数据库服务初始化完成")
            
        except Exception as e:
            logger.error(f"数据库初始化失败: {e}")
            raise
    
    def _create_tables(self):
        """创建数据库表"""
        try:
            from ..models.message import Base as MessageBase
            from ..models.reply import Base as ReplyBase
            from ..models.contact import Base as ContactBase
            
            # 创建所有表
            MessageBase.metadata.create_all(bind=self.engine)
            ReplyBase.metadata.create_all(bind=self.engine)
            ContactBase.metadata.create_all(bind=self.engine)
            
            logger.info("数据库表创建完成")
            
        except Exception as e:
            logger.error(f"创建数据库表失败: {e}")
            raise
    
    def get_session(self):
        """获取数据库会话"""
        return self.SessionLocal()
    
    async def save_message(self, message_data: Dict[str, Any]) -> bool:
        """保存消息"""
        try:
            with self.get_session() as session:
                # 检查消息是否已存在
                existing_message = session.query(MessageModel).filter(
                    MessageModel.message_id == message_data.get("message_id")
                ).first()
                
                if existing_message:
                    logger.warning(f"消息已存在: {message_data.get('message_id')}")
                    return False
                
                # 创建新消息
                message = MessageModel.from_dict(message_data)
                session.add(message)
                session.commit()
                
                logger.info(f"消息保存成功: {message_data.get('message_id')}")
                return True
                
        except Exception as e:
            logger.error(f"保存消息失败: {e}")
            return False
    
    async def save_reply(self, reply_data: Dict[str, Any]) -> bool:
        """保存回复"""
        try:
            with self.get_session() as session:
                reply = ReplyModel.from_dict(reply_data)
                session.add(reply)
                session.commit()
                
                logger.info(f"回复保存成功: {reply_data.get('original_message_id')}")
                return True
                
        except Exception as e:
            logger.error(f"保存回复失败: {e}")
            return False
    
    async def save_contact(self, contact_data: Dict[str, Any]) -> bool:
        """保存联系人"""
        try:
            with self.get_session() as session:
                # 检查联系人是否已存在
                existing_contact = session.query(ContactModel).filter(
                    ContactModel.contact_id == contact_data.get("contact_id")
                ).first()
                
                if existing_contact:
                    # 更新现有联系人
                    for key, value in contact_data.items():
                        if hasattr(existing_contact, key):
                            setattr(existing_contact, key, value)
                    existing_contact.updated_at = datetime.utcnow()
                else:
                    # 创建新联系人
                    contact = ContactModel.from_dict(contact_data)
                    session.add(contact)
                
                session.commit()
                logger.info(f"联系人保存成功: {contact_data.get('contact_id')}")
                return True
                
        except Exception as e:
            logger.error(f"保存联系人失败: {e}")
            return False
    
    async def get_message_history(self, sender_id: str, limit: int = 10) -> List[Dict[str, Any]]:
        """获取消息历史"""
        try:
            with self.get_session() as session:
                messages = session.query(MessageModel).filter(
                    MessageModel.sender_id == sender_id
                ).order_by(desc(MessageModel.timestamp)).limit(limit).all()
                
                return [message.to_dict() for message in messages]
                
        except Exception as e:
            logger.error(f"获取消息历史失败: {e}")
            return []
    
    async def get_important_messages(self, hours: int = 24) -> List[Dict[str, Any]]:
        """获取重要消息"""
        try:
            with self.get_session() as session:
                cutoff_time = datetime.utcnow() - timedelta(hours=hours)
                
                messages = session.query(MessageModel).filter(
                    and_(
                        MessageModel.importance_score >= 0.7,
                        MessageModel.timestamp >= cutoff_time
                    )
                ).order_by(desc(MessageModel.importance_score)).all()
                
                return [message.to_dict() for message in messages]
                
        except Exception as e:
            logger.error(f"获取重要消息失败: {e}")
            return []
    
    async def get_recent_replies(self, sender_id: str, minutes: int = 30) -> List[Dict[str, Any]]:
        """获取最近的回复"""
        try:
            with self.get_session() as session:
                cutoff_time = datetime.utcnow() - timedelta(minutes=minutes)
                
                replies = session.query(ReplyModel).filter(
                    and_(
                        ReplyModel.sender_id == sender_id,
                        ReplyModel.timestamp >= cutoff_time
                    )
                ).all()
                
                return [reply.to_dict() for reply in replies]
                
        except Exception as e:
            logger.error(f"获取最近回复失败: {e}")
            return []
    
    async def get_contact_by_id(self, contact_id: str) -> Optional[Dict[str, Any]]:
        """根据ID获取联系人"""
        try:
            with self.get_session() as session:
                contact = session.query(ContactModel).filter(
                    ContactModel.contact_id == contact_id
                ).first()
                
                return contact.to_dict() if contact else None
                
        except Exception as e:
            logger.error(f"获取联系人失败: {e}")
            return None
    
    async def get_contacts_by_category(self, category: str) -> List[Dict[str, Any]]:
        """根据分类获取联系人"""
        try:
            with self.get_session() as session:
                contacts = session.query(ContactModel).filter(
                    ContactModel.category == category
                ).all()
                
                return [contact.to_dict() for contact in contacts]
                
        except Exception as e:
            logger.error(f"获取联系人列表失败: {e}")
            return []
    
    async def update_contact_strategy(self, contact_id: str, strategy: Dict[str, Any]) -> bool:
        """更新联系人策略"""
        try:
            with self.get_session() as session:
                contact = session.query(ContactModel).filter(
                    ContactModel.contact_id == contact_id
                ).first()
                
                if contact:
                    contact.custom_reply_strategy = strategy
                    contact.updated_at = datetime.utcnow()
                    session.commit()
                    logger.info(f"联系人策略更新成功: {contact_id}")
                    return True
                else:
                    logger.warning(f"联系人不存在: {contact_id}")
                    return False
                    
        except Exception as e:
            logger.error(f"更新联系人策略失败: {e}")
            return False
    
    async def get_statistics(self) -> Dict[str, Any]:
        """获取统计信息"""
        try:
            with self.get_session() as session:
                # 消息统计
                total_messages = session.query(MessageModel).count()
                important_messages = session.query(MessageModel).filter(
                    MessageModel.importance_score >= 0.7
                ).count()
                
                # 回复统计
                total_replies = session.query(ReplyModel).count()
                auto_replies = session.query(ReplyModel).filter(
                    ReplyModel.reply_type == "auto"
                ).count()
                
                # 联系人统计
                total_contacts = session.query(ContactModel).count()
                active_contacts = session.query(ContactModel).filter(
                    ContactModel.auto_reply_enabled == True
                ).count()
                
                return {
                    "total_messages": total_messages,
                    "important_messages": important_messages,
                    "total_replies": total_replies,
                    "auto_replies": auto_replies,
                    "total_contacts": total_contacts,
                    "active_contacts": active_contacts
                }
                
        except Exception as e:
            logger.error(f"获取统计信息失败: {e}")
            return {}
    
    async def cleanup_old_data(self, days: int = 30):
        """清理旧数据"""
        try:
            with self.get_session() as session:
                cutoff_time = datetime.utcnow() - timedelta(days=days)
                
                # 删除旧消息（保留重要消息）
                old_messages = session.query(MessageModel).filter(
                    and_(
                        MessageModel.timestamp < cutoff_time,
                        MessageModel.importance_score < 0.5
                    )
                ).delete()
                
                # 删除旧回复
                old_replies = session.query(ReplyModel).filter(
                    ReplyModel.timestamp < cutoff_time
                ).delete()
                
                session.commit()
                
                logger.info(f"数据清理完成: 删除 {old_messages} 条消息, {old_replies} 条回复")
                
        except Exception as e:
            logger.error(f"数据清理失败: {e}")
    
    def close(self):
        """关闭数据库连接"""
        if self.engine:
            self.engine.dispose()
            logger.info("数据库连接已关闭")
