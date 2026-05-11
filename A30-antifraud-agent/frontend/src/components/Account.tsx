import { useEffect, useState } from 'react'
import { Alert, Button, Card, Descriptions, Form, Input, Space, Tag, message } from 'antd'
import type { AccountUser } from '../../../shared/types/account'
import { getAccountMe, loginGuest, logoutAccount, updateAccountMe } from '../api/account'
import { clearAuthToken, setAuthToken } from '../api/client'
import FeedbackState from './FeedbackState'

export default function Account() {
  const [form] = Form.useForm()
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [actionMessage, setActionMessage] = useState('')
  const [account, setAccount] = useState<AccountUser | null>(null)

  useEffect(() => {
    void loadAccount()
  }, [])

  const syncForm = (nextAccount: AccountUser | null) => {
    form.setFieldsValue({
      display_name: nextAccount?.display_name || '',
      avatar_url: nextAccount?.avatar_url || ''
    })
  }

  const bootstrapGuestSession = async () => {
    const session = await loginGuest({ display_name: 'Web 用户' })
    setAuthToken(session.token)
    setAccount(session.user)
    syncForm(session.user)
    return session.user
  }

  const loadAccount = async () => {
    setLoading(true)
    setError('')
    try {
      const nextAccount = await getAccountMe()
      setAccount(nextAccount)
      syncForm(nextAccount)
    } catch (e) {
      try {
        const nextAccount = await bootstrapGuestSession()
        setActionMessage('已自动创建游客账号。')
        message.success('已自动登录游客账号')
        setAccount(nextAccount)
        syncForm(nextAccount)
      } catch (loginError) {
        console.error(loginError)
        setAccount(null)
        syncForm(null)
      }
    } finally {
      setLoading(false)
    }
  }

  const handleGuestLogin = async () => {
    setLoading(true)
    setError('')
    try {
      const nextAccount = await bootstrapGuestSession()
      setActionMessage('游客登录成功。')
      message.success('登录成功')
      setAccount(nextAccount)
      syncForm(nextAccount)
    } catch (e) {
      console.error(e)
      setError('登录失败，请确认后端服务是否可用。')
      message.error('登录失败')
    } finally {
      setLoading(false)
    }
  }

  const handleSave = async (values: { display_name: string; avatar_url?: string }) => {
    if (!values.display_name.trim()) {
      setError('请输入账号昵称。')
      return
    }

    setSaving(true)
    setError('')
    try {
      const nextAccount = await updateAccountMe({
        display_name: values.display_name.trim(),
        avatar_url: values.avatar_url?.trim() ? values.avatar_url.trim() : null
      })
      setAccount(nextAccount)
      syncForm(nextAccount)
      setActionMessage('账号信息已保存。')
      message.success('保存成功')
    } catch (e) {
      console.error(e)
      setError('保存账号失败，请稍后重试。')
      message.error('保存失败')
    } finally {
      setSaving(false)
    }
  }

  const handleLogout = async () => {
    setLoading(true)
    setError('')
    try {
      await logoutAccount()
    } catch (e) {
      console.error(e)
    } finally {
      clearAuthToken()
      setAccount(null)
      syncForm(null)
      setActionMessage('已退出登录。')
      setLoading(false)
    }
  }

  return (
    <div style={{ padding: 20 }}>
      <Card
        title="我的账号"
        extra={
          <Space>
            <Button onClick={() => void loadAccount()} loading={loading}>刷新</Button>
            <Button type="primary" onClick={() => void handleGuestLogin()} loading={loading}>游客登录</Button>
            <Button danger onClick={() => void handleLogout()} disabled={!account} loading={loading}>退出登录</Button>
          </Space>
        }
      >
        {actionMessage && <Alert style={{ marginBottom: 16 }} type="success" showIcon message={actionMessage} />}
        <FeedbackState loading={loading} error={error} />

        {!loading && account && (
          <Descriptions bordered column={1} size="small" style={{ marginBottom: 16 }}>
            <Descriptions.Item label="账号 ID">{account.id}</Descriptions.Item>
            <Descriptions.Item label="登录方式">
              <Tag color={account.auth_provider === 'wechat' ? 'green' : 'blue'}>
                {account.auth_provider === 'wechat' ? '微信登录' : '游客登录'}
              </Tag>
            </Descriptions.Item>
            <Descriptions.Item label="手机号">{account.phone_masked || '未绑定'}</Descriptions.Item>
          </Descriptions>
        )}

        {!loading && !account && !error && (
          <Alert
            type="info"
            showIcon
            message="当前未登录，可先用游客账号进入，再补充昵称与头像。"
            style={{ marginBottom: 16 }}
          />
        )}

        <Card size="small" type="inner" title="账号资料">
          <Form form={form} layout="vertical" onFinish={handleSave}>
            <Form.Item name="display_name" label="账号昵称" rules={[{ required: true, message: '请输入账号昵称' }]}>
              <Input placeholder="请输入账号昵称" disabled={!account} />
            </Form.Item>
            <Form.Item name="avatar_url" label="头像地址">
              <Input placeholder="请输入头像地址（可选）" disabled={!account} />
            </Form.Item>
            <Button type="primary" htmlType="submit" loading={saving} disabled={!account}>保存账号</Button>
          </Form>
        </Card>
      </Card>
    </div>
  )
}
