"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const app_1 = require("../../../app");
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
        totalCases: 0,
        originalCases: 0,
        sogouCases: 0,
    },
    onLoad() {
        void app_1.miniappClient.ensureGuestSession('小程序用户')
            .then(() => this.loadStats())
            .catch((error) => {
            console.error(error);
        });
    },
    async loadStats() {
        this.setData({
            loading: true,
            errorMessage: '',
        });
        try {
            await app_1.miniappClient.ensureGuestSession('小程序用户');
            const stats = await app_1.miniappClient.getKnowledgeStats();
            this.setData({
                totalCases: stats.total_cases || 0,
                originalCases: stats.original_cases || 0,
                sogouCases: stats.sogou_cases || 0,
            });
        }
        catch (error) {
            console.error(error);
            const message = getErrorMessage(error, '知识库统计加载失败，请确认后端服务是否可用。');
            this.setData({
                totalCases: 0,
                originalCases: 0,
                sogouCases: 0,
                errorMessage: message === 'HTTP 401' ? '当前登录已失效，正在重新获取游客身份。' : '知识库统计加载失败，请确认后端服务是否可用。',
            });
            if (message === 'HTTP 401') {
                app_1.miniappClient.clearToken();
                void app_1.miniappClient.ensureGuestSession('小程序用户')
                    .then(() => this.loadStats())
                    .catch(() => undefined);
            }
        }
        finally {
            this.setData({ loading: false });
        }
    },
});
