"""
配置管理模块
负责加载和管理应用程序的所有配置项
"""

import os
from typing import Optional
from pydantic import Field
from pydantic_settings import BaseSettings
from dotenv import load_dotenv

# 加载环境变量
load_dotenv()


class WechatConfig(BaseSettings):
    """微信机器人配置"""
    token: str = Field(default="", env="WECHAT_TOKEN")
    endpoint: str = Field(default="", env="WECHAT_ENDPOINT")
    
    class Config:
        env_prefix = "WECHAT_"


class OpenAIConfig(BaseSettings):
    """OpenAI配置"""
    api_key: str = Field(default="", env="OPENAI_API_KEY")
    base_url: str = Field(default="https://api.openai.com/v1", env="OPENAI_BASE_URL")
    model: str = Field(default="gpt-3.5-turbo", env="OPENAI_MODEL")
    max_tokens: int = Field(default=1000, env="OPENAI_MAX_TOKENS")
    temperature: float = Field(default=0.7, env="OPENAI_TEMPERATURE")
    
    class Config:
        env_prefix = "OPENAI_"


class DatabaseConfig(BaseSettings):
    """数据库配置"""
    url: str = Field(default="sqlite:///./wechat_bot.db", env="DATABASE_URL")
    echo: bool = Field(default=False, env="DATABASE_ECHO")
    
    class Config:
        env_prefix = "DATABASE_"


class RedisConfig(BaseSettings):
    """Redis配置"""
    host: str = Field(default="localhost", env="REDIS_HOST")
    port: int = Field(default=6379, env="REDIS_PORT")
    password: Optional[str] = Field(default=None, env="REDIS_PASSWORD")
    db: int = Field(default=0, env="REDIS_DB")
    
    class Config:
        env_prefix = "REDIS_"


class EmailConfig(BaseSettings):
    """邮件配置"""
    smtp_server: str = Field(default="smtp.gmail.com", env="SMTP_SERVER")
    smtp_port: int = Field(default=587, env="SMTP_PORT")
    username: str = Field(default="", env="SMTP_USERNAME")
    password: str = Field(default="", env="SMTP_PASSWORD")
    from_email: str = Field(default="", env="EMAIL_FROM")
    to_email: str = Field(default="", env="EMAIL_TO")
    
    class Config:
        env_prefix = "EMAIL_"


class AppConfig(BaseSettings):
    """应用配置"""
    name: str = Field(default="微信自动回复助手", env="APP_NAME")
    version: str = Field(default="1.0.0", env="APP_VERSION")
    debug: bool = Field(default=True, env="DEBUG")
    log_level: str = Field(default="INFO", env="LOG_LEVEL")
    secret_key: str = Field(default="your_secret_key_here", env="SECRET_KEY")
    
    class Config:
        env_prefix = "APP_"


class Settings:
    """全局配置类"""
    
    def __init__(self):
        self.wechat = WechatConfig()
        self.openai = OpenAIConfig()
        self.database = DatabaseConfig()
        self.redis = RedisConfig()
        self.email = EmailConfig()
        self.app = AppConfig()
    
    def is_development(self) -> bool:
        """判断是否为开发环境"""
        return self.app.debug
    
    def is_production(self) -> bool:
        """判断是否为生产环境"""
        return not self.app.debug


# 全局配置实例
settings = Settings()
