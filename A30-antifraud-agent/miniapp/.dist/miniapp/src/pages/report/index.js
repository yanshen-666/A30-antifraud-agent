"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const app_1 = require("../../../app");
const riskLabelMap = {
    high: '高风险',
    medium: '中风险',
    low: '低风险',
};
function getErrorMessage(error, fallback) {
    if (error instanceof Error && error.message) {
        return error.message;
    }
    return fallback;
}
Page({
    data: {
        contextMessage: '',
        summary: '',
        risk: '',
        score: '',
        recommendation: '',
        actionMessage: '',
        sourceLabel: '',
        generatedAt: '',
        followUpAction: '',
        evidenceSummary: '',
        disposition: '',
        riskTags: [],
        evidenceList: [],
        adviceList: [],
        riskLabelMap,
        emptyMessage: '当前暂无报告摘要，可先从检测页或历史页进入。',
        loading: false,
        errorMessage: '',
        reportGeneratedAt: '',
        reportPeriod: '',
        totalCount: 0,
        highRiskCount: 0,
        mediumRiskCount: 0,
        lowRiskCount: 0,
        scamTypeItems: [],
        timelineItems: [],
    },
    onLoad(query) {
        wx.showShareMenu({ withShareTicket: false, menus: ['shareAppMessage'] });
        const reportContext = (0, app_1.getLatestReportContext)();
        if (reportContext) {
            this.setData({
                contextMessage: `来自${reportContext.source === 'detect' ? '检测页' : '历史页'}的报告承接。`,
                summary: reportContext.summary,
                risk: reportContext.risk,
                score: reportContext.score,
                recommendation: reportContext.recommendation,
                sourceLabel: reportContext.sourceLabel,
                generatedAt: reportContext.generatedAt,
                followUpAction: reportContext.followUpAction,
                evidenceSummary: reportContext.evidenceSummary,
                disposition: reportContext.disposition,
                riskTags: reportContext.riskTags,
                evidenceList: reportContext.evidenceList,
                adviceList: reportContext.adviceList,
                emptyMessage: '',
            });
        }
        else if (query?.from) {
            this.setData({
                contextMessage: `来自 ${query.from} 页的报告入口。当前暂无缓存摘要，可先返回检测页生成结果。`,
                emptyMessage: '当前暂无报告摘要，可先返回检测页或历史页生成内容。',
            });
        }
        else {
            this.setData({
                emptyMessage: '当前暂无报告摘要，可先从检测页或历史页进入。',
            });
        }
        void app_1.miniappClient.ensureGuestSession('小程序用户')
            .then(() => this.loadReport())
            .catch((error) => {
            console.error(error);
        });
    },
    onShow() {
        const reportContext = (0, app_1.getLatestReportContext)();
        if (reportContext) {
            this.setData({
                contextMessage: `来自${reportContext.source === 'detect' ? '检测页' : '历史页'}的报告承接。`,
                summary: reportContext.summary,
                risk: reportContext.risk,
                score: reportContext.score,
                recommendation: reportContext.recommendation,
                sourceLabel: reportContext.sourceLabel,
                generatedAt: reportContext.generatedAt,
                followUpAction: reportContext.followUpAction,
                evidenceSummary: reportContext.evidenceSummary,
                disposition: reportContext.disposition,
                riskTags: reportContext.riskTags,
                evidenceList: reportContext.evidenceList,
                adviceList: reportContext.adviceList,
                emptyMessage: '',
            });
        }
        void app_1.miniappClient.ensureGuestSession('小程序用户')
            .then(() => this.loadReport())
            .catch((error) => {
            console.error(error);
        });
    },
    onShareAppMessage() {
        return {
            title: this.buildShareTitle(),
            path: '/src/pages/report/index',
        };
    },
    async loadReport() {
        this.setData({
            loading: true,
            errorMessage: '',
        });
        try {
            await app_1.miniappClient.ensureGuestSession('小程序用户');
            const report = await app_1.miniappClient.getReport(7);
            this.applyReportData(report);
        }
        catch (error) {
            console.error(error);
            const message = getErrorMessage(error, '报告加载失败，请确认后端服务是否可用。');
            this.applyReportData(null);
            this.setData({
                errorMessage: message === 'HTTP 401' ? '当前登录已失效，正在重新获取游客身份。' : '报告加载失败，请确认后端服务是否可用。',
            });
            if (message === 'HTTP 401') {
                app_1.miniappClient.clearToken();
                void app_1.miniappClient.ensureGuestSession('小程序用户')
                    .then(() => this.loadReport())
                    .catch(() => undefined);
            }
        }
        finally {
            this.setData({ loading: false });
        }
    },
    applyReportData(report) {
        if (!report) {
            this.setData({
                reportGeneratedAt: '',
                reportPeriod: '',
                totalCount: 0,
                highRiskCount: 0,
                mediumRiskCount: 0,
                lowRiskCount: 0,
                scamTypeItems: [],
                timelineItems: [],
            });
            return;
        }
        const scamTypeItems = Object.entries(report.scam_types || {}).map(([type, count]) => `${type}：${count}`);
        const timelineItems = report.timeline.map((item) => `${item.time}｜${riskLabelMap[item.risk] || item.risk}｜${item.text}`);
        this.setData({
            reportGeneratedAt: report.generated_at,
            reportPeriod: report.period,
            totalCount: report.summary.total,
            highRiskCount: report.summary.high_risk,
            mediumRiskCount: report.summary.medium_risk,
            lowRiskCount: report.summary.low_risk,
            scamTypeItems,
            timelineItems,
            adviceList: this.data.adviceList.length ? this.data.adviceList : report.advice,
        });
    },
    buildExportText() {
        const lines = [
            '反诈报告摘要',
            `风险等级：${riskLabelMap[this.data.risk] || this.data.risk || '未知'}`,
            `风险分：${this.data.score || '未提供'}`,
            `来源：${this.data.sourceLabel || '待补充'}`,
            `生成时间：${this.data.generatedAt || this.data.reportGeneratedAt || '待补充'}`,
            `处置结论：${this.data.disposition || '待补充'}`,
            `建议摘要：${this.data.recommendation || '待补充'}`,
            `证据摘要：${this.data.evidenceSummary || '待补充'}`,
            `建议动作：${this.data.followUpAction || '待补充'}`,
        ];
        if (this.data.summary) {
            lines.push('', '报告内容', this.data.summary);
        }
        if (this.data.evidenceList.length) {
            lines.push('', '证据列表', ...this.data.evidenceList.map((item) => `- ${item}`));
        }
        if (this.data.adviceList.length) {
            lines.push('', '建议列表', ...this.data.adviceList.map((item) => `- ${item}`));
        }
        if (this.data.reportGeneratedAt) {
            lines.push('', '统计摘要', `统计周期：${this.data.reportPeriod || '待补充'}`, `总检测次数：${this.data.totalCount}`, `高风险：${this.data.highRiskCount}`, `中风险：${this.data.mediumRiskCount}`, `低风险：${this.data.lowRiskCount}`);
        }
        if (this.data.scamTypeItems.length) {
            lines.push('', '诈骗类型统计', ...this.data.scamTypeItems.map((item) => `- ${item}`));
        }
        if (this.data.timelineItems.length) {
            lines.push('', '风险事件时间线', ...this.data.timelineItems.map((item) => `- ${item}`));
        }
        return lines.join('\n');
    },
    buildShareTitle() {
        const riskText = riskLabelMap[this.data.risk] || this.data.risk || '待复核';
        const scoreText = this.data.score || '未提供';
        return `反诈报告：${riskText}，风险分 ${scoreText}`;
    },
    goToHistory() {
        (0, app_1.setLatestActionContext)(null);
        this.setData({ actionMessage: '已跳转到历史页继续查看记录。' });
        wx.navigateTo({ url: '/src/pages/history/index?from=report' });
    },
    goToProfile() {
        (0, app_1.setLatestActionContext)(null);
        this.setData({ actionMessage: '已跳转到画像页继续查看配置。' });
        wx.navigateTo({ url: '/src/pages/profile/index?from=report' });
    },
    goToGuardian() {
        (0, app_1.setLatestActionContext)(null);
        this.setData({ actionMessage: '已跳转到监护页继续查看联动。' });
        wx.navigateTo({ url: '/src/pages/guardian/index?from=report' });
    },
    handleExport() {
        if (!this.data.summary && !this.data.reportGeneratedAt) {
            this.setData({
                actionMessage: '当前暂无可导出的报告内容，请先从检测页或历史页生成报告。',
            });
            return;
        }
        wx.setClipboardData({
            data: this.buildExportText(),
            success: () => {
                this.setData({
                    actionMessage: '报告内容已复制到剪贴板，可直接粘贴到备忘录或聊天中保存。',
                });
                wx.showToast({ title: '已复制', icon: 'success' });
            },
            fail: () => {
                this.setData({
                    actionMessage: '复制失败，请稍后重试。',
                });
                wx.showToast({ title: '复制失败', icon: 'none' });
            },
        });
    },
    handleShare() {
        if (!this.data.summary && !this.data.reportGeneratedAt) {
            this.setData({
                actionMessage: '当前暂无可分享的报告内容，请先生成报告。',
            });
            return;
        }
        this.setData({
            actionMessage: '请使用右上角转发按钮分享当前报告页面，页面已支持小程序转发。',
        });
        wx.showToast({ title: '请点右上角转发', icon: 'none' });
    },
});
