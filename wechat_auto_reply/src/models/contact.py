"""
联系人数据模型
"""

from datetime import datetime
from typing import Optional, Dict, Any
from sqlalchemy import Column, Integer, String, Text, DateTime, Boolean, JSON
from sqlalchemy.ext.declarative import declarative_base

Base = declarative_base()


class ContactModel(Base):
    """联系人模型"""
    __tablename__ = "contacts"
    
    id = Column(Integer, primary_key=True, index=True)
    contact_id = Column(String(100), unique=True, index=True, nullable=False)
    contact_name = Column(String(100), nullable=False)
    contact_type = Column(String(20), default="friend")  # friend, work, family, group
    category = Column(String(50), index=True)
    priority = Column(String(20), default="medium")  # high, medium, low
    auto_reply_enabled = Column(Boolean, default=True)
    custom_reply_strategy = Column(JSON)
    last_message_time = Column(DateTime)
    message_count = Column(Integer, default=0)
    is_blocked = Column(Boolean, default=False)
    notes = Column(Text)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    def to_dict(self) -> Dict[str, Any]:
        """转换为字典"""
        return {
            "id": self.id,
            "contact_id": self.contact_id,
            "contact_name": self.contact_name,
            "contact_type": self.contact_type,
            "category": self.category,
            "priority": self.priority,
            "auto_reply_enabled": self.auto_reply_enabled,
            "custom_reply_strategy": self.custom_reply_strategy,
            "last_message_time": self.last_message_time.isoformat() if self.last_message_time else None,
            "message_count": self.message_count,
            "is_blocked": self.is_blocked,
            "notes": self.notes,
            "created_at": self.created_at.isoformat() if self.created_at else None,
            "updated_at": self.updated_at.isoformat() if self.updated_at else None
        }
    
    @classmethod
    def from_dict(cls, data: Dict[str, Any]) -> "ContactModel":
        """从字典创建实例"""
        return cls(
            contact_id=data.get("contact_id"),
            contact_name=data.get("contact_name"),
            contact_type=data.get("contact_type", "friend"),
            category=data.get("category"),
            priority=data.get("priority", "medium"),
            auto_reply_enabled=data.get("auto_reply_enabled", True),
            custom_reply_strategy=data.get("custom_reply_strategy"),
            last_message_time=data.get("last_message_time"),
            message_count=data.get("message_count", 0),
            is_blocked=data.get("is_blocked", False),
            notes=data.get("notes")
        )
