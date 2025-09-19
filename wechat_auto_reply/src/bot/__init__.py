"""
微信机器人模块
"""

try:
    from .wechat_bot import WechatBot
    __all__ = ["WechatBot", "MockWechatBot"]
except ImportError:
    # 如果没有安装wechaty，只导入MockWechatBot
    __all__ = ["MockWechatBot"]

from .mock_wechat_bot import MockWechatBot
