# 微信自动回复助手

一个基于 Wechaty 的智能微信自动回复系统，能够根据消息内容和策略自动生成回复，并记录重要信息。

## 🚀 功能特性

### 核心功能
- **智能消息监听**: 实时监听微信消息，支持私聊和群聊
- **自动回复策略**: 基于消息类型、发送者分类的智能回复策略
- **重要信息识别**: 自动识别重要消息并记录
- **多渠道推送**: 支持邮件、短信等多种推送方式
- **AI智能回复**: 集成 OpenAI API，生成更智能的回复内容

### 技术特性
- **模块化架构**: 清晰的代码结构，易于维护和扩展
- **配置化管理**: 支持环境变量和配置文件管理
- **数据库存储**: 使用 SQLAlchemy 进行数据持久化
- **日志系统**: 完整的日志记录和监控
- **异步处理**: 基于 asyncio 的高性能异步处理

## 📁 项目结构

```
wechat_auto_reply/
├── src/                          # 源代码目录
│   ├── bot/                      # 微信机器人模块
│   │   ├── __init__.py
│   │   └── wechat_bot.py         # 机器人主类
│   ├── core/                     # 核心业务逻辑
│   │   ├── __init__.py
│   │   ├── message_handler.py    # 消息处理器
│   │   └── reply_strategy.py     # 回复策略引擎
│   ├── models/                   # 数据模型
│   │   ├── __init__.py
│   │   ├── message.py            # 消息模型
│   │   ├── reply.py              # 回复模型
│   │   └── contact.py            # 联系人模型
│   ├── services/                 # 服务层
│   │   ├── __init__.py
│   │   ├── database.py           # 数据库服务
│   │   └── ai_service.py         # AI服务
│   ├── config/                   # 配置管理
│   │   ├── __init__.py
│   │   └── settings.py           # 配置设置
│   └── utils/                    # 工具模块
│       ├── __init__.py
│       ├── logger.py             # 日志配置
│       └── text_analyzer.py      # 文本分析工具
├── logs/                         # 日志文件目录
├── main.py                       # 主程序入口
├── requirements.txt              # 依赖包列表
├── config.env.example           # 配置文件示例
└── README.md                     # 项目说明文档
```

## 🛠️ 安装和配置

### 1. 环境要求

- Python 3.8+
- 微信账号（用于机器人登录）
- 可选：OpenAI API Key（用于AI智能回复）

### 2. 安装依赖

```bash
# 克隆项目
git clone <repository-url>
cd wechat_auto_reply

# 安装依赖
pip install -r requirements.txt
```

### 3. 配置环境变量

复制配置文件模板：
```bash
cp config.env.example .env
```

编辑 `.env` 文件，配置必要的参数：

```env
# 微信机器人配置
WECHAT_TOKEN=your_wechat_token_here
WECHAT_ENDPOINT=your_wechat_endpoint_here

# OpenAI配置（可选）
OPENAI_API_KEY=your_openai_api_key_here
OPENAI_BASE_URL=https://api.openai.com/v1
OPENAI_MODEL=gpt-3.5-turbo

# 数据库配置
DATABASE_URL=sqlite:///./wechat_bot.db

# 邮件推送配置（可选）
SMTP_SERVER=smtp.gmail.com
SMTP_PORT=587
SMTP_USERNAME=your_email@gmail.com
SMTP_PASSWORD=your_app_password
EMAIL_FROM=your_email@gmail.com
EMAIL_TO=your_notification_email@gmail.com

# 应用配置
APP_NAME=微信自动回复助手
APP_VERSION=1.0.0
DEBUG=True
LOG_LEVEL=INFO
```

### 4. 运行程序

```bash
python main.py
```

## 🏗️ 架构设计

### 系统架构图

```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   微信接口层     │    │   消息处理层     │    │   策略引擎层     │
│  (Wechaty)     │───▶│  (消息解析)     │───▶│  (AI决策)      │
└─────────────────┘    └─────────────────┘    └─────────────────┘
         │                       │                       │
         ▼                       ▼                       ▼
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   数据存储层     │    │   推送服务层     │    │   监控日志层     │
│  (SQLite/Redis) │    │  (邮件/短信)    │    │  (日志记录)     │
└─────────────────┘    └─────────────────┘    └─────────────────┘
```

### 核心模块说明

#### 1. 微信机器人模块 (`src/bot/`)
- **WechatBot**: 机器人主类，负责微信连接和消息监听
- 支持私聊和群聊消息处理
- 自动重连和错误处理

#### 2. 消息处理模块 (`src/core/`)
- **MessageHandler**: 消息处理器，负责消息解析、分类和预处理
- **ReplyStrategyEngine**: 回复策略引擎，根据策略生成自动回复

#### 3. 数据模型 (`src/models/`)
- **MessageModel**: 消息数据模型
- **ReplyModel**: 回复数据模型
- **ContactModel**: 联系人数据模型

#### 4. 服务层 (`src/services/`)
- **DatabaseService**: 数据库服务，负责数据持久化
- **AIService**: AI服务，负责智能回复生成

## 🔧 配置说明

### 回复策略配置

系统支持多种回复策略：

#### 1. 联系人分类策略
- **工作联系人**: 高优先级，专业回复风格
- **家人联系人**: 高优先级，温暖回复风格
- **朋友联系人**: 中等优先级，随意回复风格

#### 2. 消息类型策略
- **问候语**: 自动回复确认收到
- **问题**: 表示需要时间思考
- **请求**: 确认收到并会处理
- **通知**: 表示感谢提醒

#### 3. 时间策略
- **工作时间**: 9:00-18:00 启用自动回复
- **非工作时间**: 关闭自动回复

### 重要信息识别

系统会自动识别包含以下关键词的消息：
- 紧急、急事、重要
- 会议、工作、项目、deadline
- 老板、领导、客户
- 合同、协议、付款、发票

## 📊 使用说明

### 1. 启动机器人

```bash
python main.py
```

### 2. 查看日志

日志文件位于 `logs/` 目录：
- `wechat_bot.log`: 一般日志
- `error.log`: 错误日志

### 3. 监控状态

程序运行时会显示：
- 机器人连接状态
- 消息处理统计
- 自动回复统计
- 错误信息

## ⚠️ 注意事项

### 1. 合规性提醒
- 微信对自动化操作有严格限制
- 建议使用个人账号进行测试
- 避免频繁大量操作
- 遵守微信使用条款

### 2. 技术风险
- 微信接口可能随时变更
- 账号可能面临封禁风险
- 建议准备备用方案

### 3. 数据安全
- 定期备份数据库
- 保护API密钥安全
- 注意隐私信息保护

## 🔮 未来规划

### 短期目标
- [ ] 完善AI回复功能
- [ ] 添加更多推送方式
- [ ] 优化消息分类算法
- [ ] 增加Web管理界面

### 长期目标
- [ ] 支持多账号管理
- [ ] 集成更多AI模型
- [ ] 添加语音消息处理
- [ ] 支持插件扩展

## 🤝 贡献指南

欢迎提交 Issue 和 Pull Request！

1. Fork 项目
2. 创建特性分支
3. 提交更改
4. 推送到分支
5. 创建 Pull Request

## 📄 许可证

本项目采用 MIT 许可证，详见 [LICENSE](LICENSE) 文件。

## 📞 联系方式

如有问题或建议，请通过以下方式联系：
- 提交 Issue
- 发送邮件
- 微信联系

---

**免责声明**: 本项目仅供学习和研究使用，请遵守相关法律法规和平台规则。
