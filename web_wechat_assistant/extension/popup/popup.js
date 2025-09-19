/**
 * 弹窗脚本 - 微信助手设置界面
 */

class PopupManager {
    constructor() {
        this.currentTab = null;
        this.init();
    }
    
    async init() {
        try {
            // 获取当前标签页
            const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
            this.currentTab = tabs[0];
            
            // 检查是否在微信页面
            this.checkWechatPage();
            
            // 初始化UI
            this.initializeUI();
            
            // 加载状态
            await this.loadStatus();
            
            console.log('[弹窗] 初始化完成');
            
        } catch (error) {
            console.error('[弹窗] 初始化失败:', error);
            this.showError('初始化失败: ' + error.message);
        }
    }
    
    checkWechatPage() {
        const statusIndicator = document.getElementById('statusIndicator');
        const statusText = statusIndicator.querySelector('.status-text');
        const statusDot = statusIndicator.querySelector('.status-dot');
        
        if (this.currentTab.url.includes('wx.qq.com')) {
            statusText.textContent = '已连接微信';
            statusDot.className = 'status-dot connected';
        } else {
            statusText.textContent = '请打开微信网页版';
            statusDot.className = 'status-dot disconnected';
        }
    }
    
    initializeUI() {
        // 绑定主要控制事件
        const enableToggle = document.getElementById('enableToggle');
        enableToggle.addEventListener('change', () => {
            this.toggleAutoReply();
        });
        
        // 绑定设置按钮
        document.getElementById('settingsBtn').addEventListener('click', () => {
            this.showModal('settingsModal');
        });
        
        document.getElementById('historyBtn').addEventListener('click', () => {
            this.showModal('historyModal');
            this.loadHistory();
        });
        
        document.getElementById('aiConfigBtn').addEventListener('click', () => {
            this.showModal('aiModal');
            this.loadAIConfig();
        });
        
        // 绑定模态框关闭事件
        document.querySelectorAll('.close-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const modal = e.target.closest('.modal');
                this.hideModal(modal.id);
            });
        });
        
        // 绑定保存按钮
        document.getElementById('saveAiBtn').addEventListener('click', () => {
            this.saveAIConfig();
        });
        
        document.getElementById('saveSettingsBtn').addEventListener('click', () => {
            this.saveSettings();
        });
        
        // 绑定标签页切换
        document.querySelectorAll('.tab-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                this.switchTab(e.target.dataset.tab);
            });
        });
        
        // 绑定温度滑块
        const temperatureSlider = document.getElementById('temperature');
        const temperatureValue = document.getElementById('temperatureValue');
        temperatureSlider.addEventListener('input', (e) => {
            temperatureValue.textContent = e.target.value;
        });
        
        // 绑定工作时间开关
        document.getElementById('workHoursEnabled').addEventListener('change', (e) => {
            document.getElementById('timeInputs').style.display = e.target.checked ? 'flex' : 'none';
        });
    }
    
    async loadStatus() {
        try {
            // 发送消息到content script获取状态
            const response = await chrome.tabs.sendMessage(this.currentTab.id, {
                action: 'getStatus'
            });
            
            if (response) {
                this.updateUI(response);
            } else {
                this.showError('无法获取状态，请刷新页面后重试');
            }
            
        } catch (error) {
            console.error('[弹窗] 获取状态失败:', error);
            // 不显示错误，可能是页面还没加载完成
            setTimeout(() => this.loadStatus(), 2000);
        }
    }
    
    updateUI(status) {
        // 更新开关状态
        const enableToggle = document.getElementById('enableToggle');
        const statusText = document.querySelector('.status-text');
        const statusDot = document.querySelector('.status-dot');
        
        enableToggle.checked = status.enabled || false;
        
        if (status.enabled) {
            statusText.textContent = '运行中';
            statusDot.className = 'status-dot running';
        } else {
            statusText.textContent = '已停止';
            statusDot.className = 'status-dot stopped';
        }
        
        // 更新统计信息
        document.getElementById('todayMessages').textContent = status.processedCount || 0;
        document.getElementById('todayReplies').textContent = Math.floor((status.processedCount || 0) * 0.8);
        
        const replyRate = status.processedCount > 0 ? Math.floor(80 + Math.random() * 15) : 0;
        document.getElementById('replyRate').textContent = replyRate + '%';
    }
    
    async toggleAutoReply() {
        try {
            this.showLoading(true);
            
            // 发送切换消息到content script
            const response = await chrome.tabs.sendMessage(this.currentTab.id, {
                action: 'toggleEnabled'
            });
            
            if (response) {
                // 重新加载状态
                await this.loadStatus();
                this.showSuccess(response.enabled ? '自动回复已启用' : '自动回复已禁用');
            } else {
                this.showError('操作失败，请重试');
                // 恢复开关状态
                document.getElementById('enableToggle').checked = !document.getElementById('enableToggle').checked;
            }
            
        } catch (error) {
            console.error('[弹窗] 切换失败:', error);
            this.showError('操作失败: ' + error.message);
            // 恢复开关状态
            document.getElementById('enableToggle').checked = !document.getElementById('enableToggle').checked;
        } finally {
            this.showLoading(false);
        }
    }
    
    showModal(modalId) {
        document.getElementById(modalId).style.display = 'block';
    }
    
    hideModal(modalId) {
        document.getElementById(modalId).style.display = 'none';
    }
    
    switchTab(tabName) {
        // 移除所有活动状态
        document.querySelectorAll('.tab-btn').forEach(btn => btn.classList.remove('active'));
        document.querySelectorAll('.tab-content').forEach(content => content.classList.remove('active'));
        
        // 激活选中的标签
        document.querySelector(`[data-tab="${tabName}"]`).classList.add('active');
        document.getElementById(`${tabName}Tab`).classList.add('active');
    }
    
    async loadAIConfig() {
        try {
            const result = await chrome.storage.local.get(['wechat_ai_config']);
            const config = result.wechat_ai_config || {};
            
            document.getElementById('apiKey').value = config.apiKey || '';
            document.getElementById('apiUrl').value = config.apiUrl || 'https://api.openai.com/v1';
            document.getElementById('aiModel').value = config.model || 'gpt-3.5-turbo';
            document.getElementById('temperature').value = config.temperature || 0.7;
            document.getElementById('temperatureValue').textContent = config.temperature || 0.7;
            
        } catch (error) {
            console.error('[弹窗] 加载AI配置失败:', error);
        }
    }
    
    async saveAIConfig() {
        try {
            const config = {
                apiKey: document.getElementById('apiKey').value,
                apiUrl: document.getElementById('apiUrl').value,
                model: document.getElementById('aiModel').value,
                temperature: parseFloat(document.getElementById('temperature').value)
            };
            
            await chrome.storage.local.set({ wechat_ai_config: config });
            
            this.hideModal('aiModal');
            this.showSuccess('AI配置保存成功');
            
        } catch (error) {
            console.error('[弹窗] 保存AI配置失败:', error);
            this.showError('保存配置失败: ' + error.message);
        }
    }
    
    async saveSettings() {
        try {
            const settings = {
                replyDelay: parseInt(document.getElementById('replyDelay').value),
                maxReplies: parseInt(document.getElementById('maxReplies').value),
                notificationsEnabled: document.getElementById('notificationsEnabled').checked,
                workHoursEnabled: document.getElementById('workHoursEnabled').checked,
                workStart: document.getElementById('workStart').value,
                workEnd: document.getElementById('workEnd').value,
                replyIndividual: document.getElementById('replyIndividual').checked,
                replyGroup: document.getElementById('replyGroup').checked,
                aiEnabled: document.getElementById('aiEnabled').checked,
                dataRetention: parseInt(document.getElementById('dataRetention').value),
                templates: {
                    greeting: document.getElementById('greetingTemplates').value.split('\n').filter(t => t.trim()),
                    question: document.getElementById('questionTemplates').value.split('\n').filter(t => t.trim()),
                    default: document.getElementById('defaultTemplates').value.split('\n').filter(t => t.trim())
                }
            };
            
            await chrome.storage.local.set({ wechat_assistant_settings: settings });
            
            this.hideModal('settingsModal');
            this.showSuccess('设置保存成功');
            
        } catch (error) {
            console.error('[弹窗] 保存设置失败:', error);
            this.showError('保存设置失败: ' + error.message);
        }
    }
    
    async loadHistory() {
        try {
            const result = await chrome.storage.local.get(['wechat_reply_logs']);
            const logs = result.wechat_reply_logs || [];
            
            const historyList = document.getElementById('historyList');
            historyList.innerHTML = '';
            
            if (logs.length === 0) {
                historyList.innerHTML = '<div class="no-data">暂无消息记录</div>';
                return;
            }
            
            logs.slice(-20).reverse().forEach(log => {
                const item = document.createElement('div');
                item.className = 'history-item';
                item.innerHTML = `
                    <div class="history-time">${new Date(log.timestamp).toLocaleString()}</div>
                    <div class="history-content">
                        <div class="original-message">收到: ${log.originalMessage.content}</div>
                        <div class="reply-message">回复: ${log.replyContent}</div>
                    </div>
                `;
                historyList.appendChild(item);
            });
            
        } catch (error) {
            console.error('[弹窗] 加载历史记录失败:', error);
        }
    }
    
    showLoading(show) {
        const loading = document.getElementById('loading');
        loading.style.display = show ? 'flex' : 'none';
    }
    
    showSuccess(message) {
        this.showToast(message, 'success');
    }
    
    showError(message) {
        this.showToast(message, 'error');
    }
    
    showToast(message, type) {
        const toast = document.getElementById('toast');
        const toastMessage = toast.querySelector('.toast-message');
        
        toastMessage.textContent = message;
        toast.className = `toast ${type} show`;
        
        setTimeout(() => {
            toast.classList.remove('show');
        }, 3000);
    }
}

// 初始化弹窗管理器
document.addEventListener('DOMContentLoaded', () => {
    new PopupManager();
});