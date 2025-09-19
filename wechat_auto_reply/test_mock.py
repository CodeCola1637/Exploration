#!/usr/bin/env python3
"""
测试模拟微信机器人
用于验证整个流程是否正常工作
"""

import asyncio
import sys
from pathlib import Path

# 添加项目根目录到Python路径
project_root = Path(__file__).parent
sys.path.insert(0, str(project_root))

from src.bot import MockWechatBot
from src.config import settings
from src.utils.logger import setup_logger


async def main():
    """主函数"""
    print("🤖 微信自动回复助手 - 模拟测试")
    print("=" * 50)
    
    # 设置日志
    setup_logger()
    
    # 创建模拟机器人
    bot = MockWechatBot()
    
    try:
        # 启动机器人
        await bot.start()
        
    except KeyboardInterrupt:
        print("\n👋 测试被用户中断")
    except Exception as e:
        print(f"\n❌ 测试异常退出: {e}")
    finally:
        await bot.stop()


if __name__ == "__main__":
    asyncio.run(main())
