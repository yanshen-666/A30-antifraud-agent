"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const app_1 = require("../../../app");
const report_1 = require("../../../shared/types/report");
const riskLabelMap = {
    high: '高风险',
    medium: '中风险',
    low: '低风险'
};
function getErrorMessage(error, fallback) {
    if (error instanceof Error && error.message) {
        return error.message;
    }
    return fallback;
}
Page({
    data: {
        loading: false,
        errorMessage: '',
        items: [],
        filteredItems: [],
        totalCount: 0,
        highRiskCount: 0,
        mediumRiskCount: 0,
        lowRiskCount: 0,
        riskLabelMap,
        contextMessage: '',
        actionMessage: '',
        successMessage: '',
        suggestedActionTitle: '',
        suggestedActionDescription: '',
        suggestedActionButtonText: '',
        linkedActionMessage: '',
        activeRiskFilter: 'all',
    },
    onLoad(query) {
        const latestResult = (0, app_1.getLatestAnalyzeResult)();
        const latestActionContext = (0, app_1.getLatestActionContext)();
        const latestDetectNavigationContext = (0, app_1.getLatestDetectNavigationContext)();
        if (latestDetectNavigationContext?.source === 'detect') {
            this.setData({
                contextMessage: `来自检测页：${latestDetectNavigationContext.summary}`,
                linkedActionMessage: latestDetectNavigationContext.suggestedHistoryFilter === 'all'
                    ? ''
                    : `已为你准备${riskLabelMap[latestDetectNavigationContext.suggestedHistoryFilter] || latestDetectNavigationContext.suggestedHistoryFilter}视图。`,
            });
            this.applySuggestedAction(latestDetectNavigationContext.risk);
            this.applyRiskFilter(latestDetectNavigationContext.suggestedHistoryFilter);
        }
        else if (latestResult) {
            this.setData({
                contextMessage: `来自全局检测上下文：最近一次分析结果为 ${riskLabelMap[latestResult.risk_level] || latestResult.risk_level}，风险分 ${latestResult.risk_score}。`,
            });
            this.applySuggestedAction(latestResult.risk_level);
        }
        else if (query?.from === 'detect') {
            const risk = typeof query.risk === 'string' ? riskLabelMap[query.risk] || query.risk : '未知风险';
            const score = typeof query.score === 'string' && query.score ? query.score : '未提供';
            this.setData({
                contextMessage: `来自检测页：最近一次分析结果为 ${risk}，风险分 ${score}。`,
            });
            this.applySuggestedAction(query.risk);
        }
        if (latestActionContext?.source === 'history') {
            this.setData({
                linkedActionMessage: latestActionContext.message,
            });
        }
        void app_1.miniappClient.ensureGuestSession('小程序用户')
            .then(() => this.loadHistory())
            .catch((error) => {
            console.error(error);
        });
    },
    onShow() {
        void app_1.miniappClient.ensureGuestSession('小程序用户')
            .then(() => this.loadHistory())
            .catch((error) => {
            console.error(error);
        });
    },
    applySuggestedAction(risk) {
        if (risk === 'high') {
            this.setData({
                suggestedActionTitle: '建议优先处理高风险记录',
                suggestedActionDescription: '最近一次检测为高风险，建议先查看高风险记录并尽快联动画像或监护人页面。',
                suggestedActionButtonText: '标记优先处理',
            });
            return;
        }
        if (risk === 'medium') {
            this.setData({
                suggestedActionTitle: '建议复核中风险记录',
                suggestedActionDescription: '最近一次检测为中风险，可结合历史趋势判断是否需要升级干预。',
                suggestedActionButtonText: '加入复核队列',
            });
            return;
        }
        if (risk === 'low') {
            this.setData({
                suggestedActionTitle: '建议持续观察历史变化',
                suggestedActionDescription: '最近一次检测风险较低，可继续观察记录趋势，无需立即升级处理。',
                suggestedActionButtonText: '保持观察',
            });
            return;
        }
        this.setData({
            suggestedActionTitle: '',
            suggestedActionDescription: '',
            suggestedActionButtonText: '',
        });
    },
    handleSuggestedAction() {
        const buttonText = this.data.suggestedActionButtonText || this.data.suggestedActionTitle;
        if (!buttonText) {
            return;
        }
        if (buttonText === '标记优先处理') {
            this.applyRiskFilter('high');
            this.setData({
                actionMessage: `已切换为高风险记录视图，便于优先处理。`,
                successMessage: '',
            });
            return;
        }
        if (buttonText === '加入复核队列') {
            this.applyRiskFilter('medium');
            this.setData({
                actionMessage: `已切换为中风险记录视图，便于集中复核。`,
                successMessage: '',
            });
            return;
        }
        this.applyRiskFilter('all');
        this.setData({
            actionMessage: '',
            successMessage: `已执行建议动作：${buttonText}。`,
        });
    },
    handleFilterChange(event) {
        const { filter } = event.currentTarget.dataset;
        this.applyRiskFilter(filter);
    },
    applyRiskFilter(filter) {
        const nextFilter = filter === 'high' || filter === 'medium' || filter === 'low' ? filter : 'all';
        const filteredItems = nextFilter === 'all' ? this.data.items : this.data.items.filter((item) => item.risk === nextFilter);
        this.setData({
            activeRiskFilter: nextFilter,
            filteredItems,
            actionMessage: '',
            successMessage: nextFilter === 'all' ? '已切换到全部记录视图。' : `已切换为${this.data.riskLabelMap[nextFilter]}记录视图。`,
        });
    },
    handleItemAction(event) {
        const { action, risk, score, text } = event.currentTarget.dataset;
        const riskKey = typeof risk === 'string' ? risk : 'unknown';
        const riskLabel = this.data.riskLabelMap[riskKey] || riskKey;
        const scoreText = typeof score === 'string' && score ? score : '未知';
        if (action === 'review') {
            (0, app_1.setLatestActionContext)({
                source: 'history',
                action: 'review',
                risk: riskKey,
                score: scoreText,
                message: `来自历史页的复核动作：一条${riskLabel}记录已加入复核队列。`,
            });
            this.setData({
                actionMessage: '',
                successMessage: `已将一条${riskLabel}记录加入复核队列，风险分 ${scoreText}。`,
            });
            return;
        }
        if (action === 'profile') {
            (0, app_1.setLatestActionContext)({
                source: 'history',
                action: 'profile',
                risk: riskKey,
                score: scoreText,
                message: `来自历史页的画像联动动作：请优先关注一条${riskLabel}记录。`,
            });
            this.setData({
                actionMessage: '',
                successMessage: `已为一条${riskLabel}记录触发画像联动建议，风险分 ${scoreText}。`,
            });
            this.navigateToProfile();
            return;
        }
        if (action === 'report') {
            const textSummary = typeof text === 'string' && text
                ? text
                : `一条${riskLabel}记录已被选中用于生成报告。`;
            (0, app_1.setLatestReportContext)((0, report_1.buildHistoryItemReportContext)({
                time: '',
                text: textSummary,
                risk: riskKey === 'high' || riskKey === 'medium' || riskKey === 'low' ? riskKey : 'low',
                score: Number(scoreText) || 0,
            }));
            this.setData({
                actionMessage: '',
                successMessage: `已基于一条${riskLabel}记录生成报告摘要，风险分 ${scoreText}。`,
            });
            wx.navigateTo({ url: '/src/pages/report/index?from=history' });
            return;
        }
        if (action === 'guardian') {
            (0, app_1.setLatestActionContext)({
                source: 'history',
                action: 'guardian',
                risk: riskKey,
                score: scoreText,
                message: `来自历史页的监护人联动动作：请优先处理一条${riskLabel}记录。`,
            });
            this.setData({
                actionMessage: '',
                successMessage: `已为一条${riskLabel}记录触发监护人联动建议，风险分 ${scoreText}。`,
            });
            this.navigateToGuardian();
        }
    },
    navigateToProfile() {
        wx.navigateTo({ url: '/src/pages/profile/index?from=history' });
    },
    navigateToGuardian() {
        wx.navigateTo({ url: '/src/pages/guardian/index?from=history' });
    },
    navigateToReport() {
        const targetItem = this.data.filteredItems[0] || this.data.items[0];
        const riskKey = targetItem?.risk || (this.data.activeRiskFilter === 'all' ? 'medium' : this.data.activeRiskFilter);
        const scoreText = targetItem ? String(targetItem.score) : '0';
        const summaryText = targetItem?.text
            ? `历史记录中有一条${this.data.riskLabelMap[riskKey] || riskKey}内容：${targetItem.text}`
            : this.data.activeRiskFilter === 'all'
                ? '已从历史页进入报告摘要，可结合全部记录继续复核。'
                : `已从历史页进入报告摘要，当前聚焦${this.data.riskLabelMap[this.data.activeRiskFilter] || this.data.activeRiskFilter}记录。`;
        const normalizedRisk = riskKey === 'high' || riskKey === 'medium' || riskKey === 'low' ? riskKey : 'medium';
        (0, app_1.setLatestReportContext)((0, report_1.buildHistoryAggregateReportContext)({
            risk: normalizedRisk,
            score: scoreText,
            summary: summaryText,
            evidenceSummary: targetItem?.text ? `已引用 1 条历史记录：${targetItem.text}` : '当前使用的是历史页聚合摘要。',
            riskTags: [this.data.riskLabelMap[normalizedRisk] || normalizedRisk, `风险分 ${scoreText}`],
            evidenceList: targetItem?.text ? [targetItem.text] : ['当前暂无单条历史证据，使用的是聚合摘要'],
        }));
        this.setData({
            actionMessage: '',
            successMessage: '已生成历史页报告摘要，可继续查看后续建议。',
        });
        wx.navigateTo({ url: '/src/pages/report/index?from=history' });
    },
    navigateToChat() {
        wx.navigateTo({ url: '/src/pages/chat/index?from=history' });
    },
    async loadHistory() {
        this.setData({
            loading: true,
            errorMessage: '',
        });
        try {
            await app_1.miniappClient.ensureGuestSession('小程序用户');
            const items = await app_1.miniappClient.getHistory();
            const highRiskCount = items.filter((item) => item.risk === 'high').length;
            const mediumRiskCount = items.filter((item) => item.risk === 'medium').length;
            const lowRiskCount = items.filter((item) => item.risk === 'low').length;
            const activeRiskFilter = this.data.activeRiskFilter;
            const filteredItems = activeRiskFilter === 'all' ? items : items.filter((item) => item.risk === activeRiskFilter);
            this.setData({
                items,
                filteredItems,
                totalCount: items.length,
                highRiskCount,
                mediumRiskCount,
                lowRiskCount,
            });
        }
        catch (error) {
            console.error(error);
            const message = getErrorMessage(error, '历史记录加载失败，请确认后端服务是否可用。');
            this.setData({
                items: [],
                filteredItems: [],
                totalCount: 0,
                highRiskCount: 0,
                mediumRiskCount: 0,
                lowRiskCount: 0,
                errorMessage: message === 'HTTP 401' ? '当前登录已失效，正在重新获取游客身份。' : '历史记录加载失败，请确认后端服务是否可用。',
            });
            if (message === 'HTTP 401') {
                app_1.miniappClient.clearToken();
                void app_1.miniappClient.ensureGuestSession('小程序用户')
                    .then(() => this.loadHistory())
                    .catch(() => undefined);
            }
        }
        finally {
            this.setData({ loading: false });
        }
    },
});
