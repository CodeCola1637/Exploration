"""
微信自动回复助手主程序
"""

import asyncio
import signal
import sys
from loguru import logger

from src.bot import WechatBot
from src.config import settings
from src.utils.logger import setup_logger


class WechatAutoReplyApp:
    """微信自动回复应用主类"""
    
    def __init__(self):
        """初始化应用"""
        self.bot = WechatBot()
        self.is_running = False
        
        # 设置日志
        setup_logger()
        logger.info("微信自动回复助手启动中...")
    
    async def start(self):
        """启动应用"""
        try:
            # 启动机器人
            await self.bot.start()
            self.is_running = True
            
            logger.info("微信自动回复助手启动成功！")
            logger.info(f"应用版本: {settings.app.version}")
            logger.info(f"运行模式: {'开发' if settings.app.debug else '生产'}")
            
            # 保持运行
            await self._keep_alive()
            
        except KeyboardInterrupt:
            logger.info("收到中断信号，正在关闭...")
        except Exception as e:
            logger.error(f"应用启动失败: {e}")
        finally:
            await self.stop()
    
    async def stop(self):
        """停止应用"""
        if self.is_running:
            logger.info("正在停止微信自动回复助手...")
            await self.bot.stop()
            self.is_running = False
            logger.info("微信自动回复助手已停止")
    
    async def _keep_alive(self):
        """保持应用运行"""
        try:
            while self.is_running:
                await asyncio.sleep(1)
        except asyncio.CancelledError:
            logger.info("应用被取消")
        except Exception as e:
            logger.error(f"应用运行异常: {e}")
    
    def get_status(self) -> dict:
        """获取应用状态"""
        return {
            "is_running": self.is_running,
            "bot_status": self.bot.get_status(),
            "app_version": settings.app.version,
            "debug_mode": settings.app.debug
        }


def signal_handler(signum, frame):
    """信号处理器"""
    logger.info(f"收到信号 {signum}，正在关闭应用...")
    sys.exit(0)


async def main():
    """主函数"""
    # 注册信号处理器
    signal.signal(signal.SIGINT, signal_handler)
    signal.signal(signal.SIGTERM, signal_handler)
    
    # 创建并启动应用
    app = WechatAutoReplyApp()
    await app.start()


if __name__ == "__main__":
    try:
        asyncio.run(main())
    except KeyboardInterrupt:
        logger.info("程序被用户中断")
    except Exception as e:
        logger.error(f"程序异常退出: {e}")
        sys.exit(1)
