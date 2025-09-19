/**
 * 后台脚本 - 微信助手后台服务
 */

// 扩展安装时的初始化
chrome.runtime.onInstalled.addListener(() => {
    console.log('[后台服务] 微信助手已安装');
    
    // 初始化默认配置
    chrome.storage.local.set({
        wechat_assistant_config: {
            enabled: false,
            replyInterval: 30000,
            templates: [
                "收到你的消息了，稍后回复。",
                "我现在不在线，有急事请电话联系。",
                "谢谢你的消息，我会尽快回复。"
            ]
        }
    });
});

// 处理来自content script的消息
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    console.log('[后台服务] 收到消息:', request);
    
    if (request.action === 'log') {
        console.log(`[${request.source}] ${request.message}`);
    }
    
    sendResponse({ success: true });
});

console.log('[后台服务] 后台脚本已加载');