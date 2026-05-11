import { Alert, Empty, Spin } from 'antd'

type FeedbackStateVariant = 'default' | 'compact'

interface FeedbackStateProps {
  loading?: boolean
  error?: string
  empty?: boolean
  emptyDescription?: string
  loadingTip?: string
  variant?: FeedbackStateVariant
}

export default function FeedbackState({
  loading = false,
  error = '',
  empty = false,
  emptyDescription,
  loadingTip = '正在加载内容...',
  variant = 'default'
}: FeedbackStateProps) {
  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: variant === 'compact' ? '16px 0' : '24px 0' }}>
        <Spin tip={loadingTip} />
      </div>
    )
  }

  if (error) {
    return <Alert type="error" showIcon message={error} style={{ marginBottom: variant === 'compact' ? 0 : 16 }} />
  }

  if (!empty) {
    return null
  }

  return (
    <Empty
      image={Empty.PRESENTED_IMAGE_SIMPLE}
      description={emptyDescription || '暂无数据'}
      style={{ marginTop: variant === 'compact' ? 0 : 24 }}
    />
  )
}
