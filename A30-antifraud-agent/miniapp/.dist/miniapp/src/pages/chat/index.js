"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const app_1 = require("../../../app");
const userId = 'miniapp_user';
Page({
    data: {
        loading: false,
        sessionsError: '',
        messagesError: '',
        actionMessage: '',
        sessions: [],
        messages: [],
        currentSessionId: null,
        inputText: '',
    },
    onLoad() {
        const latestChatContext = (0, app_1.getLatestChatContext)();
        if (latestChatContext?.latestSessionId) {
            this.setData({ currentSessionId: latestChatContext.latestSessionId });
        }
        void this.loadSessions();
    },
    syncLatestChatContext(sessionId) {
        const latestChatContext = (0, app_1.getLatestChatContext)();
        (0, app_1.setLatestChatContext)({
            latestSessionId: sessionId,
            latestQuickAnalyzeResult: latestChatContext?.latestQuickAnalyzeResult || null,
        });
    },
    async loadSessions() {
        this.setData({
            loading: true,
            sessionsError: '',
            actionMessage: '',
        });
        try {
            const sessions = await app_1.miniappClient.getChatSessions(userId);
            this.setData({ sessions });
            if (!sessions.length) {
                await this.createSession();
                return;
            }
            const currentSessionId = this.data.currentSessionId;
            const targetSession = currentSessionId && sessions.some((item) => item.id === currentSessionId)
                ? currentSessionId
                : sessions[0].id;
            this.syncLatestChatContext(targetSession);
            await this.loadMessages(targetSession);
        }
        catch (error) {
            console.error(error);
            this.setData({
                sessions: [],
                messages: [],
                currentSessionId: null,
                sessionsError: '会话加载失败，请确认后端服务是否可用。',
            });
            this.syncLatestChatContext(null);
        }
        finally {
            this.setData({ loading: false });
        }
    },
    async createSession() {
        this.setData({
            loading: true,
            sessionsError: '',
            actionMessage: '',
        });
        try {
            const created = await app_1.miniappClient.createChatSession(userId, '新对话');
            this.setData({
                currentSessionId: created.session_id,
                messages: [],
                actionMessage: '已新建会话，可直接开始提问。',
            });
            this.syncLatestChatContext(created.session_id);
            const sessions = await app_1.miniappClient.getChatSessions(userId);
            this.setData({ sessions });
            await this.loadMessages(created.session_id);
        }
        catch (error) {
            console.error(error);
            this.setData({
                sessionsError: '创建会话失败，请稍后重试。',
            });
        }
        finally {
            this.setData({ loading: false });
        }
    },
    async loadMessages(sessionId) {
        this.setData({
            currentSessionId: sessionId,
            messages: [],
            messagesError: '',
        });
        this.syncLatestChatContext(sessionId);
        try {
            const messages = await app_1.miniappClient.getChatMessages(sessionId);
            this.setData({ messages });
        }
        catch (error) {
            console.error(error);
            this.setData({
                messages: [],
                messagesError: '消息加载失败，请稍后重试。',
            });
        }
    },
    handleSessionTap(event) {
        const { id } = event.currentTarget.dataset;
        const sessionId = typeof id === 'string' || typeof id === 'number' ? Number(id) : NaN;
        if (!sessionId) {
            return;
        }
        void this.loadMessages(sessionId);
    },
    handleInput(event) {
        this.setData({
            inputText: event.detail.value,
            messagesError: '',
        });
    },
    async persistMessage(sessionId, message) {
        try {
            await app_1.miniappClient.saveChatMessage(sessionId, message);
        }
        catch (error) {
            console.error(error);
        }
    },
    buildAnalysisMessage(result) {
        const lines = [
            `风险等级：${result.risk_level}`,
            `风险分：${result.risk_score}`,
        ];
        if (result.scam_types.length) {
            lines.push(`诈骗类型：${result.scam_types.join('、')}`);
        }
        if (result.evidence.length) {
            lines.push('关键证据：', ...result.evidence.map((item) => `- ${item}`));
        }
        if (result.advice.length) {
            lines.push('防范建议：', ...result.advice.map((item) => `- ${item}`));
        }
        if (result.reasoning) {
            lines.push(`风险说明：${result.reasoning}`);
        }
        return lines.join('\n');
    },
    async sendMessage() {
        const text = this.data.inputText.trim();
        const sessionId = this.data.currentSessionId;
        if (!text || !sessionId) {
            return;
        }
        const userMessage = {
            role: 'user',
            content: text,
            type: 'text',
        };
        this.setData({
            loading: true,
            messagesError: '',
            inputText: '',
            messages: [...this.data.messages, userMessage],
        });
        void this.persistMessage(sessionId, userMessage);
        try {
            const reply = await app_1.miniappClient.sendChatMessage(userId, text);
            const assistantMessage = {
                role: 'assistant',
                content: reply.response,
                type: 'text',
            };
            this.setData({
                messages: [...this.data.messages, assistantMessage],
            });
            void this.persistMessage(sessionId, assistantMessage);
        }
        catch (error) {
            console.error(error);
            this.setData({
                messagesError: '发送失败，请稍后重试。',
            });
        }
        finally {
            this.setData({ loading: false });
        }
    },
    async quickAnalyze() {
        const text = this.data.inputText.trim();
        const sessionId = this.data.currentSessionId;
        if (!text || !sessionId) {
            return;
        }
        const userMessage = {
            role: 'user',
            content: text,
            type: 'text',
        };
        this.setData({
            loading: true,
            messagesError: '',
            inputText: '',
            messages: [...this.data.messages, userMessage],
        });
        void this.persistMessage(sessionId, userMessage);
        try {
            const result = await app_1.miniappClient.analyzeText(text);
            const assistantMessage = {
                role: 'assistant',
                content: this.buildAnalysisMessage(result),
                type: 'analysis',
                metadata: result,
            };
            this.setData({
                messages: [...this.data.messages, assistantMessage],
            });
            (0, app_1.setLatestChatContext)({
                latestSessionId: sessionId,
                latestQuickAnalyzeResult: result,
            });
            void this.persistMessage(sessionId, assistantMessage);
            wx.showToast({ title: '分析完成', icon: 'success' });
        }
        catch (error) {
            console.error(error);
            this.setData({
                messagesError: '分析失败，请稍后重试。',
            });
        }
        finally {
            this.setData({ loading: false });
        }
    },
});
