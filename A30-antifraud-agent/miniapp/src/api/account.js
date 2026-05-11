"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.loginGuest = loginGuest;
exports.loginWechat = loginWechat;
exports.getAccountMe = getAccountMe;
exports.updateAccountMe = updateAccountMe;
exports.logoutAccount = logoutAccount;
const app_1 = require("../../app");
function loginGuest(values) {
    return app_1.miniappClient.loginGuest(values.display_name || '小程序用户');
}
function loginWechat(values) {
    return app_1.miniappClient.loginWechat(values.code, values.display_name, values.avatar_url);
}
function getAccountMe() {
    return app_1.miniappClient.getAccountMe();
}
function updateAccountMe(values) {
    return app_1.miniappClient.updateAccountMe(values.display_name, values.avatar_url);
}
async function logoutAccount() {
    const result = await app_1.miniappClient.request('/api/auth/logout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
    });
    app_1.miniappClient.clearToken();
    return result;
}
