import { Card, Switch, Form } from 'antd'

export default function Settings() {
  return (
    <div style={{ padding: 20 }}>
      <Card title="系统设置">
        <Form layout="vertical">
          <Form.Item label="启用监护人通知">
            <Switch defaultChecked />
          </Form.Item>
          <Form.Item label="自动保存检测记录">
            <Switch defaultChecked />
          </Form.Item>
          <Form.Item label="启用知识库自动进化">
            <Switch defaultChecked />
          </Form.Item>
        </Form>
      </Card>
    </div>
  )
}
