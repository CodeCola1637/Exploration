"""
消息数据模型
"""

from datetime import datetime
from typing import Optional, Dict, Any
from sqlalchemy import Column, Integer, String, Text, Float, DateTime, Boolean, JSON
from sqlalchemy.ext.declarative import declarative_base

Base = declarative_base()


class MessageModel(Base):
    """消息模型"""
    __tablename__ = "messages"
    
    id = Column(Integer, primary_key=True, index=True)
    message_id = Column(String(100), unique=True, index=True, nullable=False)
    sender_id = Column(String(100), index=True, nullable=False)
    sender_name = Column(String(100), nullable=False)
    content = Column(Text, nullable=False)
    cleaned_content = Column(Text)
    message_type = Column(String(50))
    category = Column(String(50), index=True)
    importance_score = Column(Float, default=0.0)
    sentiment = Column(String(20))
    sentiment_score = Column(Float, default=0.0)
    is_room_message = Column(Boolean, default=False)
    room_info = Column(JSON)
    timestamp = Column(DateTime, nullable=False)
    processed_at = Column(DateTime, default=datetime.utcnow)
    created_at = Column(DateTime, default=datetime.utcnow)
    
    def to_dict(self) -> Dict[str, Any]:
        """转换为字典"""
        return {
            "id": self.id,
            "message_id": self.message_id,
            "sender_id": self.sender_id,
            "sender_name": self.sender_name,
            "content": self.content,
            "cleaned_content": self.cleaned_content,
            "message_type": self.message_type,
            "category": self.category,
            "importance_score": self.importance_score,
            "sentiment": self.sentiment,
            "sentiment_score": self.sentiment_score,
            "is_room_message": self.is_room_message,
            "room_info": self.room_info,
            "timestamp": self.timestamp.isoformat() if self.timestamp else None,
            "processed_at": self.processed_at.isoformat() if self.processed_at else None,
            "created_at": self.created_at.isoformat() if self.created_at else None
        }
    
    @classmethod
    def from_dict(cls, data: Dict[str, Any]) -> "MessageModel":
        """从字典创建实例"""
        return cls(
            message_id=data.get("message_id"),
            sender_id=data.get("sender_id"),
            sender_name=data.get("sender_name"),
            content=data.get("content"),
            cleaned_content=data.get("cleaned_content"),
            message_type=data.get("message_type"),
            category=data.get("category"),
            importance_score=data.get("importance_score", 0.0),
            sentiment=data.get("sentiment"),
            sentiment_score=data.get("sentiment_score", 0.0),
            is_room_message=data.get("is_room_message", False),
            room_info=data.get("room_info"),
            timestamp=data.get("timestamp"),
            processed_at=data.get("processed_at")
        )
