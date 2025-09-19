#!/usr/bin/env python3
"""
微信自动回复助手启动脚本
提供便捷的启动和配置选项
"""

import os
import sys
import argparse
import asyncio
from pathlib import Path

# 添加项目根目录到Python路径
project_root = Path(__file__).parent
sys.path.insert(0, str(project_root))

from src.config import settings
from src.utils.logger import setup_logger
from main import WechatAutoReplyApp


def create_directories():
    """创建必要的目录"""
    directories = ["logs", "data", "config"]
    for directory in directories:
        Path(directory).mkdir(exist_ok=True)


def check_config():
    """检查配置文件"""
    config_file = Path(".env")
    if not config_file.exists():
        print("❌ 配置文件 .env 不存在")
        print("请复制 config.env.example 为 .env 并配置相关参数")
        return False
    
    # 检查必要的配置项
    required_configs = [
        "WECHAT_TOKEN",
        "WECHAT_ENDPOINT"
    ]
    
    missing_configs = []
    for config in required_configs:
        if not getattr(settings.wechat, config.lower().replace("WECHAT_", ""), None):
            missing_configs.append(config)
    
    if missing_configs:
        print(f"❌ 缺少必要的配置项: {', '.join(missing_configs)}")
        return False
    
    print("✅ 配置文件检查通过")
    return True


def show_status():
    """显示系统状态"""
    print("\n" + "="*50)
    print("🤖 微信自动回复助手")
    print("="*50)
    print(f"版本: {settings.app.version}")
    print(f"模式: {'开发' if settings.app.debug else '生产'}")
    print(f"日志级别: {settings.app.log_level}")
    print(f"数据库: {settings.database.url}")
    print(f"AI服务: {'启用' if settings.openai.api_key else '禁用'}")
    print("="*50)


async def main():
    """主函数"""
    parser = argparse.ArgumentParser(description="微信自动回复助手")
    parser.add_argument("--config-check", action="store_true", help="检查配置文件")
    parser.add_argument("--status", action="store_true", help="显示系统状态")
    parser.add_argument("--debug", action="store_true", help="启用调试模式")
    parser.add_argument("--log-level", choices=["DEBUG", "INFO", "WARNING", "ERROR"], help="设置日志级别")
    
    args = parser.parse_args()
    
    # 创建必要目录
    create_directories()
    
    # 设置日志
    setup_logger()
    
    # 检查配置文件
    if args.config_check or not check_config():
        if args.config_check:
            sys.exit(0)
        else:
            sys.exit(1)
    
    # 显示状态
    if args.status:
        show_status()
        sys.exit(0)
    
    # 显示启动信息
    show_status()
    
    # 创建并启动应用
    app = WechatAutoReplyApp()
    
    try:
        await app.start()
    except KeyboardInterrupt:
        print("\n👋 程序被用户中断")
    except Exception as e:
        print(f"\n❌ 程序异常退出: {e}")
        sys.exit(1)


if __name__ == "__main__":
    asyncio.run(main())
