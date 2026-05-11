"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.createMiniappClient = createMiniappClient;
const endpoints_1 = require("shared/api/endpoints");
function isMiniappUploadCapableFile(file) {
    return typeof file.path === 'string' && Boolean(file.path);
}
function createMiniappClient(options) {
    const buildUrl = (path, query) => {
        const url = new URL(path, options.baseUrl);
        if (query) {
            const queryEntries = Object.entries(query);
            queryEntries.forEach(([key, value]) => {
                if (value !== undefined && value !== null && value !== '') {
                    url.searchParams.set(key, String(value));
                }
            });
        }
        return url.toString();
    };
    const request = async (path, requestOptions = {}) => {
        const response = await fetch(buildUrl(path, requestOptions.query), {
            method: requestOptions.method || 'GET',
            headers: requestOptions.headers,
            body: requestOptions.body instanceof FormData
                ? requestOptions.body
                : requestOptions.body
                    ? JSON.stringify(requestOptions.body)
                    : undefined,
        });
        if (!response.ok) {
            throw new Error(`HTTP ${response.status}`);
        }
        const payload = await response.json();
        return payload.data;
    };
    const uploadFile = (path, file) => {
        if (typeof wx !== 'undefined' && typeof wx.uploadFile === 'function' && isMiniappUploadCapableFile(file)) {
            return new Promise((resolve, reject) => {
                wx.uploadFile?.({
                    url: buildUrl(path),
                    name: 'file',
                    filePath: file.path,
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
        }
        const formData = new FormData();
        formData.append('file', file);
        return request(path, {
            method: 'POST',
            body: formData,
        });
    };
    const deleteRequest = async (path) => {
        const response = await fetch(buildUrl(path), {
            method: 'DELETE',
        });
        if (!response.ok) {
            throw new Error(`HTTP ${response.status}`);
        }
        return response.json();
    };
    return {
        request,
        analyzeText(text) {
            return request(endpoints_1.API_ENDPOINTS.analyzeText, {
                method: 'POST',
                body: { text },
                headers: { 'Content-Type': 'application/json' },
            });
        },
        analyzeImage(file) {
            return uploadFile(endpoints_1.API_ENDPOINTS.analyzeImage, file);
        },
        analyzeAudio(file) {
            return uploadFile(endpoints_1.API_ENDPOINTS.analyzeAudio, file);
        },
        analyzeVideo(file) {
            return uploadFile(endpoints_1.API_ENDPOINTS.analyzeVideo, file);
        },
        getHistory() {
            return request(endpoints_1.API_ENDPOINTS.history);
        },
        getStats() {
            return request(endpoints_1.API_ENDPOINTS.stats);
        },
        getReport(days = 7) {
            return request(endpoints_1.API_ENDPOINTS.report, {
                query: { days },
            });
        },
        getKnowledgeStats() {
            return request(endpoints_1.API_ENDPOINTS.knowledgeStats);
        },
        getProfiles() {
            return request(endpoints_1.API_ENDPOINTS.profiles);
        },
        getCurrentProfile() {
            return request(endpoints_1.API_ENDPOINTS.profile);
        },
        createProfile(values) {
            return request(endpoints_1.API_ENDPOINTS.profile, {
                method: 'POST',
                body: values,
                headers: { 'Content-Type': 'application/json' },
            });
        },
        switchProfile(profileId) {
            return request(endpoints_1.API_ENDPOINTS.profileSwitch, {
                method: 'POST',
                body: { profile_id: profileId },
                headers: { 'Content-Type': 'application/json' },
            });
        },
        deleteProfile(profileId) {
            return deleteRequest(`${endpoints_1.API_ENDPOINTS.profile}/${profileId}`);
        },
        getGuardians() {
            return request(endpoints_1.API_ENDPOINTS.guardians);
        },
        getNotifications() {
            return request(endpoints_1.API_ENDPOINTS.notifications);
        },
        createGuardian(values) {
            return request(endpoints_1.API_ENDPOINTS.guardian, {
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
            return request(`${endpoints_1.API_ENDPOINTS.guardian}/${guardianId}`, {
                method: 'PUT',
                body: {
                    notify_level: level,
                },
                headers: { 'Content-Type': 'application/json' },
            });
        },
        getChatSessions(userId) {
            return request(endpoints_1.API_ENDPOINTS.chatSession, {
                query: { user_id: userId },
            });
        },
        createChatSession(userId, title) {
            return request(endpoints_1.API_ENDPOINTS.chatSession, {
                method: 'POST',
                body: { user_id: userId, title },
                headers: { 'Content-Type': 'application/json' },
            });
        },
        getChatMessages(sessionId) {
            return request(`${endpoints_1.API_ENDPOINTS.chatSession}/${sessionId}`);
        },
        saveChatMessage(sessionId, message) {
            return request(`${endpoints_1.API_ENDPOINTS.chatSession}/${sessionId}/message`, {
                method: 'POST',
                body: message,
                headers: { 'Content-Type': 'application/json' },
            });
        },
        sendChatMessage(userId, message) {
            return request(endpoints_1.API_ENDPOINTS.chat, {
                method: 'POST',
                body: { user_id: userId, message },
                headers: { 'Content-Type': 'application/json' },
            });
        },
    };
}
