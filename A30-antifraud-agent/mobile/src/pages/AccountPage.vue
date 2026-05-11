<template>
  <section class="page-card">
    <header class="page-header">
      <div>
        <h2>我的账号</h2>
        <p>管理当前登录身份，与反诈画像分开。</p>
      </div>
      <button class="ghost-btn" :disabled="loading" @click="loadAccount">刷新</button>
    </header>

    <div v-if="errorMessage" class="feedback error">{{ errorMessage }}</div>
    <div v-if="actionMessage" class="feedback success">{{ actionMessage }}</div>

    <div v-if="account" class="page-section">
      <div class="summary-grid">
        <div class="summary-item">
          <span class="summary-label">昵称</span>
          <strong>{{ account.display_name }}</strong>
        </div>
        <div class="summary-item">
          <span class="summary-label">登录方式</span>
          <strong>{{ account.auth_provider === 'wechat' ? '微信登录' : '游客登录' }}</strong>
        </div>
        <div class="summary-item">
          <span class="summary-label">手机号</span>
          <strong>{{ account.phone_masked || '未绑定' }}</strong>
        </div>
      </div>
    </div>

    <form class="page-section form-grid" @submit.prevent="saveAccount">
      <label>
        昵称
        <input v-model="displayName" type="text" maxlength="24" placeholder="请输入昵称" />
      </label>
      <label>
        头像地址
        <input v-model="avatarUrl" type="text" placeholder="https://example.com/avatar.png" />
      </label>
      <div class="action-row">
        <button class="primary-btn" type="submit" :disabled="loading">保存账号</button>
        <button class="secondary-btn" type="button" :disabled="loading" @click="loginAsGuest">游客登录</button>
        <button class="ghost-btn" type="button" :disabled="loading || !account" @click="logout">退出登录</button>
      </div>
    </form>
  </section>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue'
import type { AccountUser } from '../../../shared/types/account'
import { getAccountMe, loginGuest, logoutAccount, updateAccountMe } from '../account-api'
import { clearAuthToken, setAuthToken } from '../api-client'

const loading = ref(false)
const errorMessage = ref('')
const actionMessage = ref('')
const account = ref<AccountUser | null>(null)
const displayName = ref('')
const avatarUrl = ref('')

async function loadAccount() {
  loading.value = true
  errorMessage.value = ''
  try {
    const me = await getAccountMe()
    account.value = me
    displayName.value = me.display_name
    avatarUrl.value = me.avatar_url || ''
  } catch (error) {
    account.value = null
    errorMessage.value = '账号加载失败，请先登录。'
  } finally {
    loading.value = false
  }
}

async function loginAsGuest() {
  loading.value = true
  errorMessage.value = ''
  try {
    const session = await loginGuest({ display_name: '移动端用户' })
    setAuthToken(session.token)
    account.value = session.user
    displayName.value = session.user.display_name
    avatarUrl.value = session.user.avatar_url || ''
    actionMessage.value = '已完成游客登录。'
  } catch (error) {
    errorMessage.value = '游客登录失败。'
  } finally {
    loading.value = false
  }
}

async function saveAccount() {
  loading.value = true
  errorMessage.value = ''
  try {
    const updated = await updateAccountMe({ display_name: displayName.value, avatar_url: avatarUrl.value || null })
    account.value = updated
    actionMessage.value = '账号信息已保存。'
  } catch (error) {
    errorMessage.value = '账号保存失败。'
  } finally {
    loading.value = false
  }
}

async function logout() {
  loading.value = true
  errorMessage.value = ''
  try {
    await logoutAccount()
  } catch (error) {
  } finally {
    clearAuthToken()
    account.value = null
    displayName.value = ''
    avatarUrl.value = ''
    actionMessage.value = '已退出登录。'
    loading.value = false
  }
}

onMounted(() => {
  void loadAccount()
})
</script>
