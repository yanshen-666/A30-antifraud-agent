"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const app_1 = require("../../../app");
const ageGroupOptions = ['student', 'adult', 'elder'];
const occupationOptions = ['student', 'office', 'retired', 'freelance', 'business'];
const riskPreferenceOptions = ['low', 'medium', 'high'];
const ageGroupLabelMap = {
    student: '学生',
    adult: '成年人',
    elder: '老年人',
};
const occupationLabelMap = {
    student: '学生',
    office: '上班族',
    retired: '退休人员',
    freelance: '自由职业',
    business: '企业主',
};
const riskPreferenceLabelMap = {
    low: '保守',
    medium: '中等',
    high: '激进',
};
function getErrorMessage(error, fallback) {
    if (error instanceof Error && error.message) {
        return error.message;
    }
    return fallback;
}
function isConnectionError(message) {
    const normalizedMessage = message.toLowerCase();
    return normalizedMessage.includes('connection refused')
        || normalizedMessage.includes('timeout')
        || normalizedMessage.includes('timed out')
        || normalizedMessage.includes('fail')
        || normalizedMessage.includes('network')
        || normalizedMessage.includes('无法连接');
}
Page({
    data: {
        loading: false,
        errorMessage: '',
        actionMessage: '',
        connectionErrorMessage: '',
        account: null,
        accountDisplayName: '',
        accountAvatarUrl: '',
        currentProfile: null,
        profiles: [],
        profileCount: 0,
        ageGroupLabelMap,
        occupationLabelMap,
        riskPreferenceLabelMap,
        contextMessage: '',
        suggestedActionTitle: '',
        suggestedActionDescription: '',
        suggestedActionButtonText: '',
        linkedActionMessage: '',
        showCreateForm: false,
        formName: '',
        formAgeGroup: 'adult',
        formOccupation: 'office',
        formRiskPreference: 'medium',
    },
    onLoad(query) {
        const latestResult = (0, app_1.getLatestAnalyzeResult)();
        const latestActionContext = (0, app_1.getLatestActionContext)();
        const latestDetectNavigationContext = (0, app_1.getLatestDetectNavigationContext)();
        if (latestDetectNavigationContext?.source === 'detect') {
            this.setData({
                contextMessage: `来自检测页：${latestDetectNavigationContext.summary}`,
                linkedActionMessage: latestDetectNavigationContext.profileHint,
            });
            this.applySuggestedAction(latestDetectNavigationContext.risk);
        }
        else if (latestResult) {
            this.setData({
                contextMessage: `来自全局检测上下文：最近一次风险判断为 ${riskPreferenceLabelMap[latestResult.risk_level] || latestResult.risk_level}，可结合画像信息继续判断是否需要干预。`,
            });
            this.applySuggestedAction(latestResult.risk_level);
        }
        else if (query?.from === 'detect') {
            const risk = typeof query.risk === 'string' ? riskPreferenceLabelMap[query.risk] || query.risk : '未知';
            this.setData({
                contextMessage: `来自检测页：最近一次风险判断为 ${risk}，可结合画像信息继续判断是否需要干预。`,
            });
            this.applySuggestedAction(typeof query.risk === 'string' ? query.risk : undefined);
        }
        if (latestActionContext?.source === 'history' && latestActionContext.action === 'profile') {
            this.setData({
                linkedActionMessage: `${latestActionContext.message} 当前风险分 ${latestActionContext.score}。`,
            });
        }
        void app_1.miniappClient.ensureGuestSession('小程序用户')
            .then((session) => {
            this.setData({
                account: session.user,
                accountDisplayName: session.user.display_name,
                accountAvatarUrl: session.user.avatar_url || '',
                errorMessage: '',
                connectionErrorMessage: '',
            });
            return this.loadProfiles();
        })
            .catch((error) => {
            console.error(error);
        });
    },
    onShow() {
        void app_1.miniappClient.ensureGuestSession('小程序用户')
            .then((session) => {
            this.setData({
                account: session.user,
                accountDisplayName: session.user.display_name,
                accountAvatarUrl: session.user.avatar_url || '',
            });
            return this.loadProfiles();
        })
            .catch((error) => {
            console.error(error);
        });
    },
    async loginAsGuest() {
        try {
            const session = await app_1.miniappClient.ensureGuestSession('小程序用户');
            this.setData({
                account: session.user,
                accountDisplayName: session.user.display_name,
                accountAvatarUrl: session.user.avatar_url || '',
                connectionErrorMessage: '',
                errorMessage: '',
            });
        }
        catch (error) {
            console.error(error);
            const message = getErrorMessage(error, '游客登录失败，请检查后端服务。');
            this.setData({
                errorMessage: message === 'HTTP 401' ? '游客登录状态失效，请重新登录。' : '游客登录失败，请检查后端服务。',
                connectionErrorMessage: isConnectionError(message) ? `当前无法连接后端：${message}` : '',
            });
            throw error;
        }
    },
    async loginWithWechat() {
        if (typeof wx === 'undefined' || typeof wx.login !== 'function') {
            this.setData({ errorMessage: '当前环境不支持微信登录。' });
            return;
        }
        this.setData({ loading: true, errorMessage: '' });
        try {
            const code = await new Promise((resolve, reject) => {
                wx.login?.({
                    success: (res) => res.code ? resolve(res.code) : reject(new Error('wx.login code missing')),
                    fail: reject,
                });
            });
            const session = await app_1.miniappClient.loginWechat(code, this.data.accountDisplayName || '微信用户', this.data.accountAvatarUrl || null);
            app_1.miniappClient.setToken(session.token);
            this.setData({
                account: session.user,
                accountDisplayName: session.user.display_name,
                accountAvatarUrl: session.user.avatar_url || '',
                actionMessage: '微信登录成功，可继续绑定手机号。',
                connectionErrorMessage: '',
            });
            await this.loadProfiles();
        }
        catch (error) {
            console.error(error);
            const message = getErrorMessage(error, '未知错误');
            this.setData({
                errorMessage: message === 'HTTP 401' ? '当前登录已失效，请先重新登录。' : `微信登录失败：${message}`,
                connectionErrorMessage: isConnectionError(message) ? `当前无法连接后端：${message}` : '',
            });
        }
        finally {
            this.setData({ loading: false });
        }
    },
    async bindWechatPhone(event) {
        const code = event.detail?.code;
        if (!code) {
            this.setData({ errorMessage: '未获取到手机号授权 code，请确认已同意手机号授权。' });
            return;
        }
        this.setData({ loading: true, errorMessage: '' });
        try {
            const account = await app_1.miniappClient.bindWechatPhone(code);
            this.setData({
                account,
                actionMessage: `手机号绑定成功：${account.phone_masked || '已绑定'}。`,
                connectionErrorMessage: '',
            });
        }
        catch (error) {
            console.error(error);
            const message = getErrorMessage(error, '未知错误');
            this.setData({
                errorMessage: message === 'HTTP 401' ? '当前登录已失效，请先重新登录后再绑定手机号。' : `手机号绑定失败：${message}`,
                connectionErrorMessage: isConnectionError(message) ? `当前无法连接后端：${message}` : '',
            });
        }
        finally {
            this.setData({ loading: false });
        }
    },
    async saveAccount() {
        if (!this.data.accountDisplayName.trim()) {
            this.setData({ errorMessage: '请输入账号昵称。' });
            return;
        }
        this.setData({ loading: true, errorMessage: '' });
        try {
            const account = await app_1.miniappClient.updateAccountMe(this.data.accountDisplayName.trim(), this.data.accountAvatarUrl.trim() || null);
            this.setData({
                account,
                actionMessage: '账号信息已保存。',
                connectionErrorMessage: '',
            });
        }
        catch (error) {
            console.error(error);
            const message = getErrorMessage(error, '账号保存失败，请稍后重试。');
            this.setData({
                errorMessage: message === 'HTTP 401' ? '当前登录已失效，请先重新登录后再保存账号。' : '账号保存失败，请稍后重试。',
                connectionErrorMessage: isConnectionError(message) ? `当前无法连接后端：${message}` : '',
            });
        }
        finally {
            this.setData({ loading: false });
        }
    },
    handleAccountInput(event) {
        const field = event.currentTarget.dataset.field;
        const value = event.detail.value;
        if (field === 'accountDisplayName') {
            this.setData({ accountDisplayName: value, errorMessage: '' });
            return;
        }
        if (field === 'accountAvatarUrl') {
            this.setData({ accountAvatarUrl: value, errorMessage: '' });
        }
    },
    applySuggestedAction(risk) {
        if (risk === 'high') {
            this.setData({
                suggestedActionTitle: '建议优先核验高风险画像',
                suggestedActionDescription: '最近一次检测为高风险，建议优先切换到更保守的用户画像，减少误操作概率。',
                suggestedActionButtonText: '切换到更保守画像',
            });
            return;
        }
        if (risk === 'medium') {
            this.setData({
                suggestedActionTitle: '建议补充干预型画像',
                suggestedActionDescription: '最近一次检测为中风险，可检查当前画像是否覆盖提醒偏好与干预对象。',
                suggestedActionButtonText: '检查当前画像',
            });
            return;
        }
        if (risk === 'low') {
            this.setData({
                suggestedActionTitle: '建议保持当前画像配置',
                suggestedActionDescription: '最近一次检测风险较低，可继续沿用当前画像，并观察后续记录变化。',
                suggestedActionButtonText: '确认当前画像',
            });
            return;
        }
        this.setData({
            suggestedActionTitle: '',
            suggestedActionDescription: '',
            suggestedActionButtonText: '',
        });
    },
    async loadProfiles() {
        this.setData({
            loading: true,
            errorMessage: '',
        });
        try {
            const [account, currentProfile, profiles] = await Promise.all([
                app_1.miniappClient.getAccountMe(),
                app_1.miniappClient.getCurrentProfile(),
                app_1.miniappClient.getProfiles(),
            ]);
            this.setData({
                account,
                accountDisplayName: account.display_name,
                accountAvatarUrl: account.avatar_url || '',
                currentProfile,
                profiles,
                profileCount: profiles.length,
                connectionErrorMessage: '',
            });
        }
        catch (error) {
            console.error(error);
            const message = getErrorMessage(error, '画像加载失败，请确认后端服务是否可用。');
            this.setData({
                currentProfile: null,
                profiles: [],
                profileCount: 0,
                errorMessage: message === 'HTTP 401' ? '当前登录已失效，正在重新获取游客身份。' : '画像加载失败，请确认后端服务是否可用。',
                connectionErrorMessage: isConnectionError(message) ? `当前无法连接后端：${message}` : '',
            });
            if (message === 'HTTP 401') {
                app_1.miniappClient.clearToken();
                void this.loginAsGuest()
                    .then(() => this.loadProfiles())
                    .catch(() => undefined);
            }
        }
        finally {
            this.setData({ loading: false });
        }
    },
    toggleCreateForm() {
        const nextShowCreateForm = !this.data.showCreateForm;
        this.setData({
            showCreateForm: nextShowCreateForm,
            errorMessage: '',
            actionMessage: nextShowCreateForm ? '' : this.data.actionMessage,
            formName: '',
            formAgeGroup: 'adult',
            formOccupation: 'office',
            formRiskPreference: 'medium',
        });
    },
    handleCreateInput(event) {
        const field = event.currentTarget.dataset.field;
        const value = event.detail.value;
        if (field === 'name' && typeof value === 'string') {
            this.setData({ formName: value, errorMessage: '' });
            return;
        }
        if (field === 'age_group') {
            const nextValue = typeof value === 'number' ? ageGroupOptions[value] : ageGroupOptions[Number(value)];
            if (nextValue) {
                this.setData({ formAgeGroup: nextValue, errorMessage: '' });
            }
            return;
        }
        if (field === 'occupation') {
            const nextValue = typeof value === 'number' ? occupationOptions[value] : occupationOptions[Number(value)];
            if (nextValue) {
                this.setData({ formOccupation: nextValue, errorMessage: '' });
            }
            return;
        }
        if (field === 'risk_preference') {
            const nextValue = typeof value === 'number' ? riskPreferenceOptions[value] : riskPreferenceOptions[Number(value)];
            if (nextValue) {
                this.setData({ formRiskPreference: nextValue, errorMessage: '' });
            }
        }
    },
    async submitCreateProfile() {
        const payload = {
            name: this.data.formName.trim(),
            age_group: this.data.formAgeGroup,
            occupation: this.data.formOccupation,
            risk_preference: this.data.formRiskPreference,
        };
        if (!payload.name) {
            this.setData({ errorMessage: '请输入画像名称。' });
            return;
        }
        try {
            this.setData({
                loading: true,
                errorMessage: '',
            });
            await app_1.miniappClient.createProfile(payload);
            await this.loadProfiles();
            this.setData({
                showCreateForm: false,
                formName: '',
                formAgeGroup: 'adult',
                formOccupation: 'office',
                formRiskPreference: 'medium',
                actionMessage: `已创建画像：${payload.name}。`,
            });
        }
        catch (error) {
            console.error(error);
            this.setData({
                errorMessage: '画像保存失败，请稍后重试。',
            });
        }
        finally {
            this.setData({ loading: false });
        }
    },
    async handleSuggestedAction() {
        if (!this.data.suggestedActionTitle) {
            return;
        }
        const currentProfile = this.data.currentProfile;
        const targetProfile = this.data.profiles.find((item) => item.id !== currentProfile?.id && item.risk_preference === 'low');
        if (this.data.suggestedActionButtonText === '切换到更保守画像' && targetProfile) {
            try {
                this.setData({
                    loading: true,
                    errorMessage: '',
                });
                await app_1.miniappClient.switchProfile(targetProfile.id);
                (0, app_1.setLatestActionContext)(null);
                await this.loadProfiles();
                this.setData({
                    linkedActionMessage: '',
                    actionMessage: `已切换到更保守画像：${targetProfile.name}。`,
                });
                return;
            }
            catch (error) {
                console.error(error);
                this.setData({
                    errorMessage: '画像切换失败，请稍后重试。',
                });
                return;
            }
            finally {
                this.setData({ loading: false });
            }
        }
        (0, app_1.setLatestActionContext)(null);
        this.setData({
            linkedActionMessage: '',
            actionMessage: `已执行建议动作：${this.data.suggestedActionButtonText || this.data.suggestedActionTitle}。`,
        });
    },
    async handleSwitchProfile(event) {
        const { id, name } = event.currentTarget.dataset;
        const targetId = typeof id === 'string' || typeof id === 'number' ? Number(id) : NaN;
        const targetName = typeof name === 'string' ? name : '未命名画像';
        const target = this.data.profiles.find((item) => item.id === targetId);
        if (!target) {
            this.setData({ actionMessage: '未找到可切换的画像。' });
            return;
        }
        try {
            this.setData({
                loading: true,
                errorMessage: '',
            });
            await app_1.miniappClient.switchProfile(targetId);
            await this.loadProfiles();
            this.setData({
                actionMessage: `已切换到画像：${targetName}。`,
            });
        }
        catch (error) {
            console.error(error);
            this.setData({
                errorMessage: '画像切换失败，请稍后重试。',
            });
        }
        finally {
            this.setData({ loading: false });
        }
    },
    async handleDeleteProfile(event) {
        const { id, name } = event.currentTarget.dataset;
        const targetId = typeof id === 'string' || typeof id === 'number' ? Number(id) : NaN;
        const targetName = typeof name === 'string' ? name : '未命名画像';
        const target = this.data.profiles.find((item) => item.id === targetId);
        if (!target) {
            this.setData({ actionMessage: '未找到可删除的画像。' });
            return;
        }
        if (this.data.currentProfile?.id === targetId) {
            this.setData({
                actionMessage: '当前生效画像不能直接删除，请先切换到其他画像。',
            });
            return;
        }
        try {
            this.setData({
                loading: true,
                errorMessage: '',
            });
            await app_1.miniappClient.deleteProfile(targetId);
            await this.loadProfiles();
            this.setData({
                actionMessage: `已删除画像：${targetName}。`,
            });
        }
        catch (error) {
            console.error(error);
            this.setData({
                errorMessage: '画像删除失败，请稍后重试。',
            });
        }
        finally {
            this.setData({ loading: false });
        }
    },
});
