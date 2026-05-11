import { createRouter, createWebHashHistory } from 'vue-router'

import AccountPage from './pages/AccountPage.vue'
import ChatPage from './pages/ChatPage.vue'
import DetectPage from './pages/DetectPage.vue'
import GuardianPage from './pages/GuardianPage.vue'
import HistoryPage from './pages/HistoryPage.vue'
import KnowledgePage from './pages/KnowledgePage.vue'
import ProfilePage from './pages/ProfilePage.vue'
import ReportPage from './pages/ReportPage.vue'

export const router = createRouter({
  history: createWebHashHistory(),
  routes: [
    { path: '/', redirect: '/detect' },
    { path: '/detect', component: DetectPage },
    { path: '/history', component: HistoryPage },
    { path: '/account', component: AccountPage },
    { path: '/profile', component: ProfilePage },
    { path: '/guardian', component: GuardianPage },
    { path: '/report', component: ReportPage },
    { path: '/chat', component: ChatPage },
    { path: '/knowledge', component: KnowledgePage }
  ]
})
