"use strict";
/// <reference path="./src/global.d.ts" />
Object.defineProperty(exports, "__esModule", { value: true });
exports.miniappClient = void 0;
exports.createDefaultMiniappClient = createDefaultMiniappClient;
exports.setLatestAnalyzeResult = setLatestAnalyzeResult;
exports.getLatestAnalyzeResult = getLatestAnalyzeResult;
exports.setLatestActionContext = setLatestActionContext;
exports.getLatestActionContext = getLatestActionContext;
exports.setLatestDetectNavigationContext = setLatestDetectNavigationContext;
exports.getLatestDetectNavigationContext = getLatestDetectNavigationContext;
exports.setLatestReportContext = setLatestReportContext;
exports.getLatestReportContext = getLatestReportContext;
exports.setLatestChatContext = setLatestChatContext;
exports.getLatestChatContext = getLatestChatContext;
const client_1 = require("./src/api/client");
const DEFAULT_MINIAPP_BASE_URL = 'http://192.168.41.61:8000';
function createDefaultMiniappClient() {
    return (0, client_1.createMiniappClient)({
        baseUrl: DEFAULT_MINIAPP_BASE_URL,
        timeout: 10000,
    });
}
exports.miniappClient = createDefaultMiniappClient();
function setLatestAnalyzeResult(result) {
    getApp().globalData.latestAnalyzeResult = result;
}
function getLatestAnalyzeResult() {
    return getApp().globalData.latestAnalyzeResult;
}
function setLatestActionContext(context) {
    getApp().globalData.latestActionContext = context;
}
function getLatestActionContext() {
    return getApp().globalData.latestActionContext;
}
function setLatestDetectNavigationContext(context) {
    getApp().globalData.latestDetectNavigationContext = context;
}
function getLatestDetectNavigationContext() {
    return getApp().globalData.latestDetectNavigationContext;
}
function setLatestReportContext(context) {
    getApp().globalData.latestReportContext = context;
}
function getLatestReportContext() {
    return getApp().globalData.latestReportContext;
}
function setLatestChatContext(context) {
    getApp().globalData.latestChatContext = context;
}
function getLatestChatContext() {
    return getApp().globalData.latestChatContext;
}
App({
    globalData: {
        appName: 'A30 反诈助手',
        miniappClient: exports.miniappClient,
        latestAnalyzeResult: null,
        latestActionContext: null,
        latestDetectNavigationContext: null,
        latestReportContext: null,
        latestChatContext: null,
    },
});
