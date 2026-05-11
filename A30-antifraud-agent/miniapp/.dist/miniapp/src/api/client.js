"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.API_ENDPOINTS = void 0;
exports.createMiniappClient = createMiniappClient;
const API_ENDPOINTS = {
    authGuest: '/api/auth/guest',
    authLogout: '/api/auth/logout',
    authWechatLogin: '/api/auth/wechat/login',
    authWechatPhone: '/api/auth/wechat/phone',
    accountMe: '/api/account/me',
    analyzeText: '/api/analyze/text',
    analyzeImage: '/api/analyze/image',
    analyzeAudio: '/api/analyze/audio',
    analyzeVideo: '/api/analyze/video',
    history: '/api/history',
    stats: '/api/stats',
    report: '/api/report',
    knowledgeStats: '/api/knowledge/stats',
    profile: '/api/profile',
    profiles: '/api/profiles',
    profileSwitch: '/api/profile/switch',
    guardian: '/api/guardian',
    guardians: '/api/guardians',
    notifications: '/api/notifications',
    chat: '/api/chat',
    chatSession: '/api/chat/session',
    chatSessions: '/api/chat/sessions',
};
exports.API_ENDPOINTS = API_ENDPOINTS;
const MINIAPP_TOKEN_STORAGE_KEY = 'miniapp_auth_token';
function isMiniappUploadCapableFile(file) {
    return typeof file.path === 'string' && Boolean(file.path);
}
function buildUrl(baseUrl, path, query) {
    const normalizedBaseUrl = baseUrl.replace(/\/$/, '');
    const normalizedPath = path.startsWith('/') ? path : `/${path}`;
    if (!query) {
        return `${normalizedBaseUrl}${normalizedPath}`;
    }
    const queryEntries = Object.entries(query);
    const queryString = queryEntries
        .filter(([, value]) => value !== undefined && value !== null && value !== '')
        .map(([key, value]) => `${encodeURIComponent(key)}=${encodeURIComponent(String(value))}`)
        .join('&');
    return queryString ? `${normalizedBaseUrl}${normalizedPath}?${queryString}` : `${normalizedBaseUrl}${normalizedPath}`;
}
function toErrorMessage(error, fallback) {
    if (error instanceof Error && error.message) {
        return error.message;
    }
    return fallback;
}
function readStoredToken() {
    if (typeof wx === 'undefined' || typeof wx.getStorage !== 'function') {
        return Promise.resolve('');
    }
    return new Promise((resolve) => {
        wx.getStorage?.({
            key: MINIAPP_TOKEN_STORAGE_KEY,
            success: (result) => {
                resolve(typeof result.data === 'string' ? result.data : '');
            },
            fail: () => {
                resolve('');
            },
        });
    });
}
function writeStoredToken(token) {
    if (typeof wx === 'undefined' || typeof wx.setStorage !== 'function') {
        return Promise.resolve();
    }
    return new Promise((resolve) => {
        wx.setStorage?.({
            key: MINIAPP_TOKEN_STORAGE_KEY,
            data: token,
            success: () => resolve(),
            fail: () => resolve(),
        });
    });
}
function createMiniappClient(options) {
    let authToken = '';
    let tokenHydrated = false;
    const hydrateToken = async () => {
        if (tokenHydrated) {
            return authToken;
        }
        authToken = await readStoredToken();
        tokenHydrated = true;
        return authToken;
    };
    const setToken = (token) => {
        authToken = token;
        tokenHydrated = true;
        void writeStoredToken(token);
    };
    const getToken = () => authToken;
    const clearToken = () => {
        authToken = '';
        tokenHydrated = true;
        void writeStoredToken('');
    };
    const request = async (path, requestOptions = {}) => {
        if (typeof wx === 'undefined' || typeof wx.request !== 'function') {
            throw new Error('wx.request is unavailable');
        }
        await hydrateToken();
        return new Promise((resolve, reject) => {
            wx.request?.({
                url: buildUrl(options.baseUrl, path, requestOptions.query),
                method: requestOptions.method || 'GET',
                header: {
                    ...(requestOptions.headers || {}),
                    ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
                },
                data: requestOptions.body,
                timeout: options.timeout,
                success: (result) => {
                    if (result.statusCode < 200 || result.statusCode >= 300) {
                        reject(new Error(`HTTP ${result.statusCode}`));
                        return;
                    }
                    const payload = result.data;
                    resolve(payload.data);
                },
                fail: (error) => {
                    reject(error);
                },
            });
        });
    };
    const uploadFile = (path, file) => {
        if (typeof wx === 'undefined' || typeof wx.uploadFile !== 'function' || !isMiniappUploadCapableFile(file)) {
            throw new Error('wx.uploadFile is unavailable');
        }
        return new Promise((resolve, reject) => {
            wx.uploadFile?.({
                url: buildUrl(options.baseUrl, path),
                name: 'file',
                filePath: file.path,
                timeout: Math.max(options.timeout || 10000, 60000),
                formData: {
                    filename: file.name || 'upload-file',
                },
                success: (result) => {
                    if ((result.statusCode || 0) < 200 || (result.statusCode || 0) >= 300) {
                        reject(new Error(`HTTP ${result.statusCode || 0}`));
                        return;
                    }
                    try {
                        const payload = JSON.parse(result.data || '{}');
                        resolve(payload.data);
                    }
                    catch (error) {
                        reject(error);
                    }
                },
                fail: (error) => {
                    reject(error);
                },
            });
        });
    };
    const deleteRequest = async (path) => {
        await hydrateToken();
        return new Promise((resolve, reject) => {
            wx.request?.({
                url: buildUrl(options.baseUrl, path),
                method: 'DELETE',
                header: authToken ? { Authorization: `Bearer ${authToken}` } : undefined,
                timeout: options.timeout,
                success: (result) => {
                    if (result.statusCode < 200 || result.statusCode >= 300) {
                        reject(new Error(`HTTP ${result.statusCode}`));
                        return;
                    }
                    resolve(result.data.data);
                },
                fail: (error) => {
                    reject(error);
                },
            });
        });
    };
    return {
        request,
        setToken,
        getToken,
        clearToken,
        loginGuest(displayName = '小程序用户') {
            return request(API_ENDPOINTS.authGuest, {
                method: 'POST',
                body: { display_name: displayName },
                headers: { 'Content-Type': 'application/json' },
            });
        },
        async ensureGuestSession(displayName = '小程序用户') {
            if (authToken) {
                try {
                    const user = await request(API_ENDPOINTS.accountMe);
                    return {
                        token: authToken,
                        expires_at: '',
                        user,
                    };
                }
                catch (error) {
                    const message = toErrorMessage(error, 'guest session invalid');
                    if (message !== 'HTTP 401') {
                        throw error;
                    }
                    clearToken();
                }
            }
            const session = await request(API_ENDPOINTS.authGuest, {
                method: 'POST',
                body: { display_name: displayName },
                headers: { 'Content-Type': 'application/json' },
            });
            setToken(session.token);
            return session;
        },
        loginWechat(code, displayName, avatarUrl) {
            return request(API_ENDPOINTS.authWechatLogin, {
                method: 'POST',
                body: { code, display_name: displayName, avatar_url: avatarUrl },
                headers: { 'Content-Type': 'application/json' },
            });
        },
        bindWechatPhone(code) {
            return request(API_ENDPOINTS.authWechatPhone, {
                method: 'POST',
                body: { code },
                headers: { 'Content-Type': 'application/json' },
            });
        },
        getAccountMe() {
            return request(API_ENDPOINTS.accountMe);
        },
        updateAccountMe(displayName, avatarUrl) {
            return request(API_ENDPOINTS.accountMe, {
                method: 'PUT',
                body: { display_name: displayName, avatar_url: avatarUrl },
                headers: { 'Content-Type': 'application/json' },
            });
        },
        analyzeText(text) {
            return request(API_ENDPOINTS.analyzeText, {
                method: 'POST',
                body: { text },
                headers: { 'Content-Type': 'application/json' },
            });
        },
        analyzeImage(file) {
            return uploadFile(API_ENDPOINTS.analyzeImage, file);
        },
        analyzeAudio(file) {
            return uploadFile(API_ENDPOINTS.analyzeAudio, file);
        },
        analyzeVideo(file) {
            return uploadFile(API_ENDPOINTS.analyzeVideo, file);
        },
        getHistory() {
            return request(API_ENDPOINTS.history);
        },
        getStats() {
            return request(API_ENDPOINTS.stats);
        },
        getReport(days = 7) {
            return request(API_ENDPOINTS.report, {
                query: { days },
            });
        },
        getKnowledgeStats() {
            return request(API_ENDPOINTS.knowledgeStats);
        },
        getProfiles() {
            return request(API_ENDPOINTS.profiles);
        },
        getCurrentProfile() {
            return request(API_ENDPOINTS.profile);
        },
        createProfile(values) {
            return request(API_ENDPOINTS.profile, {
                method: 'POST',
                body: values,
                headers: { 'Content-Type': 'application/json' },
            });
        },
        switchProfile(profileId) {
            return request(API_ENDPOINTS.profileSwitch, {
                method: 'POST',
                body: { profile_id: profileId },
                headers: { 'Content-Type': 'application/json' },
            });
        },
        deleteProfile(profileId) {
            return deleteRequest(`${API_ENDPOINTS.profile}/${profileId}`);
        },
        getGuardians() {
            return request(API_ENDPOINTS.guardians);
        },
        getNotifications() {
            return request(API_ENDPOINTS.notifications);
        },
        createGuardian(values) {
            return request(API_ENDPOINTS.guardian, {
                method: 'POST',
                body: {
                    name: values.name,
                    phone: values.phone,
                    notify_level: values.level,
                },
                headers: { 'Content-Type': 'application/json' },
            });
        },
        updateGuardianLevel(guardianId, level) {
            return request(`${API_ENDPOINTS.guardian}/${guardianId}`, {
                method: 'PUT',
                body: {
                    notify_level: level,
                },
                headers: { 'Content-Type': 'application/json' },
            });
        },
        getChatSessions(userId) {
            return request(`${API_ENDPOINTS.chatSessions}/${encodeURIComponent(userId)}`);
        },
        createChatSession(userId, title) {
            return request(API_ENDPOINTS.chatSession, {
                method: 'POST',
                body: { user_id: userId, title },
                headers: { 'Content-Type': 'application/json' },
            });
        },
        getChatMessages(sessionId) {
            return request(`${API_ENDPOINTS.chatSession}/${sessionId}/messages`);
        },
        saveChatMessage(sessionId, message) {
            return request(`${API_ENDPOINTS.chatSession}/${sessionId}/message`, {
                method: 'POST',
                body: {
                    role: message.role,
                    content: message.content,
                    message_type: message.type,
                    file_name: message.file_name,
                    file_url: message.file_url,
                },
                headers: { 'Content-Type': 'application/json' },
            });
        },
        sendChatMessage(userId, message) {
            return request(API_ENDPOINTS.chat, {
                method: 'POST',
                body: { user_id: userId, message },
                headers: { 'Content-Type': 'application/json' },
            });
        },
    };
}
