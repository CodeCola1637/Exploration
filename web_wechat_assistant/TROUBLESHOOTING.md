# 故障排除指南

## 🔧 常见问题及解决方案

### 1. "Could not establish connection" 错误

**问题描述**: 点击自动回复时提示连接失败

**可能原因**:
- Content Script未正确注入到微信页面
- 扩展权限不足
- 微信页面未完全加载

**解决步骤**:

#### 步骤1: 检查扩展状态
1. 打开 `chrome://extensions/`
2. 确保"微信自动回复助手"已启用
3. 点击"重新加载"按钮

#### 步骤2: 检查页面URL
1. 确保在正确的微信页面: `https://wx.qq.com/`
2. 避免使用 `https://web.wechat.com/` (可能不兼容)

#### 步骤3: 刷新微信页面
1. 在微信页面按 `Ctrl+F5` 强制刷新
2. 等待页面完全加载
3. 确保已登录微信账号

#### 步骤4: 检查控制台日志
1. 在微信页面按 `F12` 打开开发者工具
2. 查看 Console 标签页
3. 寻找以 `[微信助手]` 开头的日志
4. 如果没有日志，说明 Content Script 未注入

#### 步骤5: 测试连接
1. 打开测试页面: `web_wechat_assistant/test/connection_test.html`
2. 点击"测试连接"按钮
3. 查看测试结果

### 2. Content Script 未注入

**症状**: 
- 控制台没有 `[微信助手]` 相关日志
- 扩展popup显示连接失败

**解决方案**:

#### 方案1: 检查manifest.json
确保 `content_scripts` 配置正确:
```json
"content_scripts": [
  {
    "matches": [
      "https://wx.qq.com/*",
      "https://web.wechat.com/*"
    ],
    "js": ["content.js"],
    "run_at": "document_end"
  }
]
```

#### 方案2: 手动注入测试
1. 在微信页面打开控制台 (F12)
2. 粘贴以下代码测试:
```javascript
console.log('测试Content Script注入');
if (typeof WechatAssistant !== 'undefined') {
    console.log('✓ WechatAssistant已加载');
} else {
    console.log('✗ WechatAssistant未加载');
}
```

### 3. 自动回复不工作

**可能原因**:
- 消息监听器未启动
- DOM选择器不匹配
- 微信界面版本更新

**调试步骤**:

#### 步骤1: 检查监听状态
在控制台输入:
```javascript
// 检查助手状态
if (typeof wechatAssistant !== 'undefined') {
    console.log('助手状态:', wechatAssistant.getStatus());
} else {
    console.log('助手未初始化');
}
```

#### 步骤2: 手动触发消息检测
```javascript
// 手动检查消息
if (typeof wechatAssistant !== 'undefined') {
    wechatAssistant.checkForMissedMessages();
}
```

#### 步骤3: 检查DOM元素
```javascript
// 检查输入框
const inputBox = document.querySelector('[contenteditable="true"]');
console.log('输入框:', inputBox);

// 检查发送按钮
const sendBtn = document.querySelector('.btn_send');
console.log('发送按钮:', sendBtn);
```

### 4. 权限问题

**症状**: 扩展无法访问微信页面

**解决方案**:
1. 检查 `host_permissions` 配置
2. 确保包含微信域名:
```json
"host_permissions": [
  "https://wx.qq.com/*",
  "https://web.wechat.com/*"
]
```

### 5. 存储问题

**症状**: 配置无法保存或读取

**解决方案**:
1. 检查 `storage` 权限
2. 清除扩展数据:
```javascript
chrome.storage.local.clear(() => {
    console.log('存储已清除');
});
```

## 🔍 调试工具

### 1. 使用测试页面
打开 `test/connection_test.html` 进行全面测试

### 2. 控制台命令
```javascript
// 检查扩展API
console.log('Chrome API:', typeof chrome);

// 检查助手实例
console.log('助手实例:', typeof wechatAssistant);

// 获取存储数据
chrome.storage.local.get(null, (data) => {
    console.log('存储数据:', data);
});
```

### 3. 网络检查
1. 打开开发者工具 Network 标签
2. 检查是否有请求被阻止
3. 查看CSP (Content Security Policy) 错误

## 📞 获取帮助

如果以上方法都无法解决问题:

1. **收集信息**:
   - Chrome版本
   - 错误信息截图
   - 控制台日志
   - 扩展版本

2. **检查兼容性**:
   - 确保Chrome版本 88+
   - 检查微信网页版是否有更新

3. **重新安装**:
   - 删除扩展
   - 重新加载扩展文件夹
   - 重启浏览器

## 🔄 更新日志

### v1.0.0
- 初始版本发布
- 基础自动回复功能
- 修复连接问题

---

**提示**: 大部分连接问题都可以通过重新加载扩展和刷新微信页面来解决。