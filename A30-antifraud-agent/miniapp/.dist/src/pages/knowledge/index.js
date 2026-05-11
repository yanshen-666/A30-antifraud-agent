"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const app_1 = require("../../../app");
Page({
    data: {
        loading: false,
        errorMessage: '',
        totalCases: 0,
        originalCases: 0,
        sogouCases: 0,
    },
    onLoad() {
        void this.loadStats();
    },
    async loadStats() {
        this.setData({
            loading: true,
            errorMessage: '',
        });
        try {
            const stats = await app_1.miniappClient.getKnowledgeStats();
            this.setData({
                totalCases: stats.total_cases || 0,
                originalCases: stats.original_cases || 0,
                sogouCases: stats.sogou_cases || 0,
            });
        }
        catch (error) {
            console.error(error);
            this.setData({
                totalCases: 0,
                originalCases: 0,
                sogouCases: 0,
                errorMessage: '知识库统计加载失败，请确认后端服务是否可用。',
            });
        }
        finally {
            this.setData({ loading: false });
        }
    },
});
