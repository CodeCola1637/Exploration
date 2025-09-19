# 微信自动回复助手 - 架构设计文档

## 📋 目录

1. [系统概述](#系统概述)
2. [架构设计](#架构设计)
3. [模块详解](#模块详解)
4. [数据流设计](#数据流设计)
5. [技术选型](#技术选型)
6. [部署架构](#部署架构)
7. [扩展性设计](#扩展性设计)

## 🎯 系统概述

### 系统目标
构建一个智能的微信自动回复系统，能够：
- 自动监听和处理微信消息
- 根据策略智能生成回复
- 识别和记录重要信息
- 提供多渠道推送服务

### 核心特性
- **实时性**: 基于事件驱动的消息处理
- **智能化**: 集成AI模型进行智能回复
- **可配置**: 灵活的配置和策略管理
- **可扩展**: 模块化设计，易于扩展新功能

## 🏗️ 架构设计

### 整体架构

```
┌─────────────────────────────────────────────────────────────┐
│                    微信自动回复助手                            │
├─────────────────────────────────────────────────────────────┤
│  表现层 (Presentation Layer)                                │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐          │
│  │  微信接口    │  │  Web管理界面 │  │  API接口    │          │
│  │  (Wechaty)  │  │  (Future)   │  │  (Future)   │          │
│  └─────────────┘  └─────────────┘  └─────────────┘          │
├─────────────────────────────────────────────────────────────┤
│  业务逻辑层 (Business Logic Layer)                          │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐          │
│  │  消息处理    │  │  回复策略    │  │  推送服务    │          │
│  │  Handler    │  │  Engine     │  │  Service    │          │
│  └─────────────┘  └─────────────┘  └─────────────┘          │
├─────────────────────────────────────────────────────────────┤
│  服务层 (Service Layer)                                     │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐          │
│  │  数据库服务  │  │  AI服务     │  │  缓存服务    │          │
│  │  Database   │  │  AI        │  │  Redis      │          │
│  └─────────────┘  └─────────────┘  └─────────────┘          │
├─────────────────────────────────────────────────────────────┤
│  数据层 (Data Layer)                                        │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐          │
│  │  关系数据库  │  │  缓存数据库  │  │  文件存储    │          │
│  │  SQLite     │  │  Redis      │  │  Logs       │          │
│  └─────────────┘  └─────────────┘  └─────────────┘          │
└─────────────────────────────────────────────────────────────┘
```

### 分层架构说明

#### 1. 表现层 (Presentation Layer)
- **微信接口**: 基于 Wechaty 的微信消息接口
- **Web管理界面**: 未来的Web管理后台
- **API接口**: 未来的RESTful API接口

#### 2. 业务逻辑层 (Business Logic Layer)
- **消息处理器**: 负责消息的解析、分类和预处理
- **回复策略引擎**: 根据策略生成自动回复
- **推送服务**: 处理重要信息的推送

#### 3. 服务层 (Service Layer)
- **数据库服务**: 数据持久化和查询
- **AI服务**: 智能回复生成
- **缓存服务**: 提高系统性能

#### 4. 数据层 (Data Layer)
- **关系数据库**: 存储结构化数据
- **缓存数据库**: 存储临时数据和会话信息
- **文件存储**: 存储日志和配置文件

## 🔧 模块详解

### 1. 微信机器人模块 (`src/bot/`)

```python
class WechatBot:
    """微信机器人主类"""
    
    def __init__(self):
        self.bot = None
        self.message_handler = MessageHandler()
        self.reply_engine = ReplyStrategyEngine()
    
    async def start(self):
        """启动机器人"""
        # 初始化Wechaty
        # 注册事件处理器
        # 启动消息监听
    
    async def _on_message(self, message):
        """消息事件处理"""
        # 提取消息信息
        # 调用消息处理器
        # 生成并发送回复
```

**职责**:
- 管理微信连接和会话
- 监听微信消息事件
- 协调消息处理和回复生成
- 处理连接异常和重连

### 2. 消息处理模块 (`src/core/`)

#### MessageHandler
```python
class MessageHandler:
    """消息处理器"""
    
    async def handle_message(self, message_info):
        """处理消息"""
        # 消息预处理
        # 消息分类
        # 重要性评估
        # 情感分析
        # 保存到数据库
```

**职责**:
- 消息内容解析和清理
- 消息类型分类
- 重要性评估
- 情感分析
- 数据持久化

#### ReplyStrategyEngine
```python
class ReplyStrategyEngine:
    """回复策略引擎"""
    
    async def generate_reply(self, message_info):
        """生成回复"""
        # 检查回复策略
        # 选择回复方式
        # 生成回复内容
        # 记录回复日志
```

**职责**:
- 回复策略管理
- 智能回复生成
- 模板回复管理
- 回复记录和统计

### 3. 数据模型 (`src/models/`)

#### MessageModel
```python
class MessageModel(Base):
    """消息模型"""
    __tablename__ = "messages"
    
    id = Column(Integer, primary_key=True)
    message_id = Column(String(100), unique=True)
    sender_id = Column(String(100))
    content = Column(Text)
    # ... 其他字段
```

#### ReplyModel
```python
class ReplyModel(Base):
    """回复模型"""
    __tablename__ = "replies"
    
    id = Column(Integer, primary_key=True)
    original_message_id = Column(String(100))
    reply_content = Column(Text)
    # ... 其他字段
```

#### ContactModel
```python
class ContactModel(Base):
    """联系人模型"""
    __tablename__ = "contacts"
    
    id = Column(Integer, primary_key=True)
    contact_id = Column(String(100), unique=True)
    contact_name = Column(String(100))
    # ... 其他字段
```

### 4. 服务层 (`src/services/`)

#### DatabaseService
```python
class DatabaseService:
    """数据库服务"""
    
    async def save_message(self, message_data):
        """保存消息"""
    
    async def get_message_history(self, sender_id, limit):
        """获取消息历史"""
    
    async def get_important_messages(self, hours):
        """获取重要消息"""
```

**职责**:
- 数据库连接管理
- 数据CRUD操作
- 事务管理
- 数据备份和恢复

#### AIService
```python
class AIService:
    """AI服务"""
    
    async def generate_reply(self, prompt):
        """生成AI回复"""
    
    async def analyze_sentiment(self, text):
        """情感分析"""
    
    async def extract_keywords(self, text):
        """关键词提取"""
```

**职责**:
- AI模型接口管理
- 智能回复生成
- 文本分析处理
- 模型性能监控

## 📊 数据流设计

### 消息处理流程

```
微信消息 → 消息监听 → 消息解析 → 消息分类 → 重要性评估 → 策略匹配 → 回复生成 → 消息发送
    ↓           ↓           ↓           ↓           ↓           ↓           ↓
  事件触发    信息提取    内容清理    类型判断    分数计算    策略选择    内容生成    发送确认
    ↓           ↓           ↓           ↓           ↓           ↓           ↓
  日志记录    数据存储    缓存更新    统计更新    推送判断    记录保存    状态更新    结果反馈
```

### 数据存储流程

```
消息数据 → 数据验证 → 数据转换 → 数据库存储 → 索引更新 → 缓存更新 → 统计更新
    ↓           ↓           ↓           ↓           ↓           ↓
  格式检查    类型转换    模型映射    事务提交    查询优化    性能提升
```

## 🛠️ 技术选型

### 核心技术栈

| 技术 | 版本 | 用途 | 选择理由 |
|------|------|------|----------|
| Python | 3.8+ | 开发语言 | 丰富的AI生态，异步支持好 |
| Wechaty | 0.10+ | 微信接口 | 成熟的微信机器人框架 |
| SQLAlchemy | 2.0+ | ORM框架 | 功能强大，支持多种数据库 |
| FastAPI | 0.100+ | Web框架 | 高性能，自动API文档 |
| Redis | 6.0+ | 缓存数据库 | 高性能，支持多种数据结构 |
| OpenAI API | 1.0+ | AI服务 | 强大的语言模型 |
| Loguru | 0.7+ | 日志框架 | 简单易用，功能丰富 |

### 数据库设计

#### 消息表 (messages)
```sql
CREATE TABLE messages (
    id INTEGER PRIMARY KEY,
    message_id VARCHAR(100) UNIQUE NOT NULL,
    sender_id VARCHAR(100) NOT NULL,
    sender_name VARCHAR(100) NOT NULL,
    content TEXT NOT NULL,
    cleaned_content TEXT,
    message_type VARCHAR(50),
    category VARCHAR(50),
    importance_score FLOAT DEFAULT 0.0,
    sentiment VARCHAR(20),
    sentiment_score FLOAT DEFAULT 0.0,
    is_room_message BOOLEAN DEFAULT FALSE,
    room_info JSON,
    timestamp DATETIME NOT NULL,
    processed_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
```

#### 回复表 (replies)
```sql
CREATE TABLE replies (
    id INTEGER PRIMARY KEY,
    original_message_id VARCHAR(100) NOT NULL,
    sender_id VARCHAR(100) NOT NULL,
    sender_name VARCHAR(100) NOT NULL,
    reply_content TEXT NOT NULL,
    reply_type VARCHAR(20) DEFAULT 'auto',
    is_sent BOOLEAN DEFAULT FALSE,
    sent_at DATETIME,
    timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
```

#### 联系人表 (contacts)
```sql
CREATE TABLE contacts (
    id INTEGER PRIMARY KEY,
    contact_id VARCHAR(100) UNIQUE NOT NULL,
    contact_name VARCHAR(100) NOT NULL,
    contact_type VARCHAR(20) DEFAULT 'friend',
    category VARCHAR(50),
    priority VARCHAR(20) DEFAULT 'medium',
    auto_reply_enabled BOOLEAN DEFAULT TRUE,
    custom_reply_strategy JSON,
    last_message_time DATETIME,
    message_count INTEGER DEFAULT 0,
    is_blocked BOOLEAN DEFAULT FALSE,
    notes TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
```

## 🚀 部署架构

### 开发环境
```
开发者机器
├── Python 3.8+
├── SQLite 数据库
├── 本地配置文件
└── 开发工具
```

### 生产环境
```
云服务器
├── Docker 容器
├── MySQL 数据库
├── Redis 缓存
├── Nginx 反向代理
└── 监控系统
```

### 部署流程
1. **环境准备**: 安装Python环境和依赖
2. **配置设置**: 配置环境变量和数据库
3. **数据库初始化**: 创建表结构和初始数据
4. **服务启动**: 启动微信机器人服务
5. **监控部署**: 部署日志和监控系统

## 🔮 扩展性设计

### 水平扩展
- **多实例部署**: 支持多个机器人实例
- **负载均衡**: 消息分发和负载均衡
- **数据库分片**: 支持数据库水平分片

### 功能扩展
- **插件系统**: 支持自定义插件
- **策略扩展**: 支持自定义回复策略
- **推送扩展**: 支持更多推送渠道

### 性能优化
- **缓存策略**: 多级缓存提升性能
- **异步处理**: 全异步架构提升并发
- **数据库优化**: 索引优化和查询优化

## 📈 监控和运维

### 监控指标
- **系统指标**: CPU、内存、磁盘使用率
- **业务指标**: 消息处理量、回复成功率
- **错误指标**: 错误率、异常数量

### 日志管理
- **结构化日志**: JSON格式日志
- **日志分级**: DEBUG、INFO、WARNING、ERROR
- **日志轮转**: 按大小和时间轮转

### 告警机制
- **系统告警**: 资源使用率告警
- **业务告警**: 处理失败告警
- **错误告警**: 异常错误告警

---

**注意**: 本架构文档会随着系统的发展持续更新和完善。
