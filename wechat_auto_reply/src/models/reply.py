"""
回复数据模型
"""

from datetime import datetime
from typing import Optional, Dict, Any
from sqlalchemy import Column, Integer, String, Text, DateTime, Boolean
from sqlalchemy.ext.declarative import declarative_base

Base = declarative_base()


class ReplyModel(Base):
    """回复模型"""
    __tablename__ = "replies"
    
    id = Column(Integer, primary_key=True, index=True)
    original_message_id = Column(String(100), index=True, nullable=False)
    sender_id = Column(String(100), index=True, nullable=False)
    sender_name = Column(String(100), nullable=False)
    reply_content = Column(Text, nullable=False)
    reply_type = Column(String(20), default="auto")  # auto, manual, ai
    is_sent = Column(Boolean, default=False)
    sent_at = Column(DateTime)
    timestamp = Column(DateTime, default=datetime.utcnow)
    created_at = Column(DateTime, default=datetime.utcnow)
    
    def to_dict(self) -> Dict[str, Any]:
        """转换为字典"""
        return {
            "id": self.id,
            "original_message_id": self.original_message_id,
            "sender_id": self.sender_id,
            "sender_name": self.sender_name,
            "reply_content": self.reply_content,
            "reply_type": self.reply_type,
            "is_sent": self.is_sent,
            "sent_at": self.sent_at.isoformat() if self.sent_at else None,
            "timestamp": self.timestamp.isoformat() if self.timestamp else None,
            "created_at": self.created_at.isoformat() if self.created_at else None
        }
    
    @classmethod
    def from_dict(cls, data: Dict[str, Any]) -> "ReplyModel":
        """从字典创建实例"""
        return cls(
            original_message_id=data.get("original_message_id"),
            sender_id=data.get("sender_id"),
            sender_name=data.get("sender_name"),
            reply_content=data.get("reply_content"),
            reply_type=data.get("reply_type", "auto"),
            is_sent=data.get("is_sent", False),
            sent_at=data.get("sent_at"),
            timestamp=data.get("timestamp")
        )
