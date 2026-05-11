from io import BytesIO

from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)
client.headers.update({'Authorization': 'Bearer test-token'})


def test_health():
    response = client.get('/health')
    assert response.status_code == 200
    body = response.json()
    assert body['code'] == 0
    assert body['data']['status'] == 'ok'


def test_profile_flow():
    initial_profile_response = client.get('/api/profile')
    assert initial_profile_response.status_code == 200
    assert initial_profile_response.json()['code'] == 0

    create_response = client.post('/api/profile', json={
        'name': '测试画像',
        'age_group': 'adult',
        'occupation': 'office',
        'risk_preference': 'medium',
    })
    assert create_response.status_code == 200
    create_body = create_response.json()
    assert create_body['code'] == 0
    profile_id = create_body['data']['id']

    list_response = client.get('/api/profiles')
    assert list_response.status_code == 200
    list_body = list_response.json()
    assert list_body['code'] == 0
    assert any(item['id'] == profile_id for item in list_body['data'])

    switch_response = client.post('/api/profile/switch', json={'profile_id': profile_id})
    assert switch_response.status_code == 200
    assert switch_response.json()['code'] == 0

    current_response = client.get('/api/profile')
    assert current_response.status_code == 200
    current_body = current_response.json()
    assert current_body['code'] == 0
    assert current_body['data']['id'] == profile_id




def test_profile_query_mode_and_delete():
    create_response = client.post('/api/profile', params={
        'name': 'Query画像',
        'age_group': 'senior',
        'occupation': 'retired',
        'risk_preference': 'low',
    })
    assert create_response.status_code == 200
    create_body = create_response.json()
    assert create_body['code'] == 0
    profile_id = create_body['data']['id']

    delete_response = client.delete(f'/api/profile/{profile_id}')
    assert delete_response.status_code == 200
    assert delete_response.json()['code'] == 0

    list_response = client.get('/api/profiles')
    assert list_response.status_code == 200
    list_body = list_response.json()
    assert list_body['code'] == 0
    assert not any(item['id'] == profile_id for item in list_body['data'])



def test_profile_delete_missing_item_returns_404():
    response = client.delete('/api/profile/999999')
    assert response.status_code == 404
    body = response.json()
    assert body['code'] == 404
    assert body['message'] == 'profile not found'
    assert body['data'] is None



def test_profile_switch_query_mode_requires_profile_id():
    response = client.post('/api/profile/switch')
    assert response.status_code == 400
    body = response.json()
    assert body['code'] == 400
    assert body['message'] == 'profile_id is required'
    assert body['data'] is None



def test_profile_switch_missing_profile_returns_404():
    response = client.post('/api/profile/switch', json={'profile_id': 999999})
    assert response.status_code == 404
    body = response.json()
    assert body['code'] == 404
    assert body['message'] == 'profile not found'
    assert body['data'] is None



def test_guardian_list_contains_created_item():
    create_response = client.post('/api/guardian', json={
        'name': '列表监护人',
        'phone': '13800000001',
        'notify_level': 'all',
    })
    assert create_response.status_code == 200
    guardian_id = create_response.json()['data']['id']

    list_response = client.get('/api/guardians')
    assert list_response.status_code == 200
    body = list_response.json()
    assert body['code'] == 0
    assert any(item['id'] == guardian_id and item['level'] == 'all' for item in body['data'])


def test_guardian_update_changes_existing_level():
    create_response = client.post('/api/guardian', json={
        'name': '更新监护人',
        'phone': '13800000009',
        'notify_level': 'high',
    })
    assert create_response.status_code == 200
    guardian_id = create_response.json()['data']['id']

    update_response = client.put(f'/api/guardian/{guardian_id}', json={
        'notify_level': 'all',
    })
    assert update_response.status_code == 200
    update_body = update_response.json()
    assert update_body['code'] == 0
    assert update_body['data']['id'] == guardian_id

    list_response = client.get('/api/guardians')
    assert list_response.status_code == 200
    list_body = list_response.json()
    assert list_body['code'] == 0
    matches = [item for item in list_body['data'] if item['id'] == guardian_id]
    assert len(matches) == 1
    assert matches[0]['level'] == 'all'


def test_guardian_update_missing_item_returns_404():
    response = client.put('/api/guardian/999999', json={
        'notify_level': 'all',
    })
    assert response.status_code == 404
    body = response.json()
    assert body['code'] == 404
    assert body['message'] == 'guardian not found'
    assert body['data'] is None



def test_chat_session_and_message_flow():
    create_response = client.post('/api/chat/session', json={
        'user_id': 'test-user',
        'title': '测试会话',
    })
    assert create_response.status_code == 200
    create_body = create_response.json()
    assert create_body['code'] == 0
    session_id = create_body['data']['session_id']

    save_response = client.post(f'/api/chat/session/{session_id}/message', json={
        'role': 'user',
        'content': '你好',
        'message_type': 'text',
    })
    assert save_response.status_code == 200
    assert save_response.json()['code'] == 0

    sessions_response = client.get('/api/chat/sessions/test-user')
    assert sessions_response.status_code == 200
    sessions_body = sessions_response.json()
    assert sessions_body['code'] == 0
    assert any(item['id'] == session_id for item in sessions_body['data'])

    messages_response = client.get(f'/api/chat/session/{session_id}/messages')
    assert messages_response.status_code == 200
    messages_body = messages_response.json()
    assert messages_body['code'] == 0
    assert any(item['content'] == '你好' for item in messages_body['data'])




def test_clear_chat_clears_in_memory_history():
    chat_response = client.post('/api/chat', json={
        'user_id': 'clear-memory-user',
        'message': '请记录这条消息',
    })
    assert chat_response.status_code == 200

    clear_response = client.delete('/api/chat/clear-memory-user')
    assert clear_response.status_code == 200
    assert clear_response.json()['code'] == 0
    assert clear_response.json()['data']['cleared'] is True

    from app.services.chat import chat_service
    assert 'clear-memory-user' not in chat_service.conversations



def test_clear_chat_missing_user_returns_not_cleared():
    response = client.delete('/api/chat/missing-clear-user')
    assert response.status_code == 200
    body = response.json()
    assert body['code'] == 0
    assert body['data']['cleared'] is False



def test_report_default_days_matches_expected_period():
    response = client.get('/api/report')
    assert response.status_code == 200
    body = response.json()
    assert body['code'] == 0
    assert body['data']['period'] == '最近7天'



def test_knowledge_stats_contains_expected_keys():
    response = client.get('/api/knowledge/stats')
    assert response.status_code == 200
    body = response.json()
    assert body['code'] == 0
    assert {'total_cases', 'original_cases', 'sogou_cases'}.issubset(body['data'].keys())



def test_image_cases_include_created_at_field():
    response = client.get('/api/image-cases')
    assert response.status_code == 200
    body = response.json()
    assert body['code'] == 0
    assert all('created_at' in item for item in body['data'])


def test_chat_session_query_mode():
    create_response = client.post('/api/chat/session', params={
        'user_id': 'query-session-user',
        'title': 'Query Session',
    })
    assert create_response.status_code == 200
    create_body = create_response.json()
    assert create_body['code'] == 0
    session_id = create_body['data']['session_id']

    save_response = client.post(
        f'/api/chat/session/{session_id}/message',
        params={
            'role': 'assistant',
            'content': 'query mode message',
            'message_type': 'text',
        },
    )
    assert save_response.status_code == 200
    assert save_response.json()['code'] == 0

    messages_response = client.get(f'/api/chat/session/{session_id}/messages')
    assert messages_response.status_code == 200
    messages_body = messages_response.json()
    assert messages_body['code'] == 0
    assert any(item['content'] == 'query mode message' for item in messages_body['data'])



def test_chat_empty_session_messages():
    create_response = client.post('/api/chat/session', json={
        'user_id': 'empty-session-user',
        'title': '空会话',
    })
    assert create_response.status_code == 200
    session_id = create_response.json()['data']['session_id']

    messages_response = client.get(f'/api/chat/session/{session_id}/messages')
    assert messages_response.status_code == 200
    body = messages_response.json()
    assert body['code'] == 0
    assert body['data'] == []



def test_chat_missing_session_messages_returns_404():
    response = client.get('/api/chat/session/999999/messages')
    assert response.status_code == 404
    body = response.json()
    assert body['code'] == 404
    assert body['message'] == 'chat session not found'
    assert body['data'] is None



def test_chat_save_message_missing_session_returns_404():
    response = client.post('/api/chat/session/999999/message', json={
        'role': 'user',
        'content': 'missing session',
        'message_type': 'text',
    })
    assert response.status_code == 404
    body = response.json()
    assert body['code'] == 404
    assert body['message'] == 'chat session not found'
    assert body['data'] is None



def test_chat_missing_message_validation_error():
    response = client.post('/api/chat', json={'user_id': 'bad-user'})
    assert response.status_code == 422
    body = response.json()
    assert body['code'] == 422
    assert body['message'] == 'validation error'
    assert isinstance(body['data'], list)



def test_chat_save_message_validation_error():
    create_response = client.post('/api/chat/session', json={
        'user_id': 'save-validation-user',
        'title': '校验会话',
    })
    assert create_response.status_code == 200
    session_id = create_response.json()['data']['session_id']

    response = client.post(f'/api/chat/session/{session_id}/message', json={'role': 'user'})
    assert response.status_code == 422
    body = response.json()
    assert body['code'] == 422
    assert body['message'] == 'validation error'
    assert isinstance(body['data'], list)



def test_reporting_endpoints():
    history_response = client.get('/api/history')
    assert history_response.status_code == 200
    assert history_response.json()['code'] == 0

    stats_response = client.get('/api/stats')
    assert stats_response.status_code == 200
    stats_body = stats_response.json()
    assert stats_body['code'] == 0
    assert 'medium_risk' in stats_body['data']

    report_response = client.get('/api/report')
    assert report_response.status_code == 200
    assert report_response.json()['code'] == 0

    knowledge_stats_response = client.get('/api/knowledge/stats')
    assert knowledge_stats_response.status_code == 200
    assert knowledge_stats_response.json()['code'] == 0



def test_stats_include_medium_risk_count():
    client.post('/api/analyze/text', json={'text': '我是客服，请稍后点击链接完成简单核验'})

    response = client.get('/api/stats')
    assert response.status_code == 200
    body = response.json()
    assert body['code'] == 0
    assert 'medium_risk' in body['data']
    assert body['data']['medium_risk'] >= 0


def test_report_with_custom_days():
    response = client.get('/api/report', params={'days': 3})
    assert response.status_code == 200
    body = response.json()
    assert body['code'] == 0
    assert body['data'] is not None


def test_cases_and_knowledge_endpoints():
    add_case_response = client.post('/api/cases', json={
        'title': '测试诈骗案例',
        'type': '刷单返利',
        'keywords': ['刷单', '返利'],
        'features': '先垫付后返利',
        'description': '用于测试的案例',
    })
    assert add_case_response.status_code == 200
    add_case_body = add_case_response.json()
    assert add_case_body['code'] == 0
    case_id = add_case_body['data']['id']

    list_cases_response = client.get('/api/cases')
    assert list_cases_response.status_code == 200
    list_cases_body = list_cases_response.json()
    assert list_cases_body['code'] == 0
    assert any(item.get('id') == case_id for item in list_cases_body['data'])

    delete_case_response = client.delete(f'/api/cases/{case_id}')
    assert delete_case_response.status_code == 200
    assert delete_case_response.json()['code'] == 0

    list_after_delete_response = client.get('/api/cases')
    assert list_after_delete_response.status_code == 200
    list_after_delete_body = list_after_delete_response.json()
    assert list_after_delete_body['code'] == 0
    assert not any(item.get('id') == case_id for item in list_after_delete_body['data'])

    add_knowledge_response = client.post('/api/knowledge/add', json={
        'title': '测试知识条目',
        'content': '这是用于自动化测试的知识内容',
        'source': 'pytest',
    })
    assert add_knowledge_response.status_code == 200
    add_knowledge_body = add_knowledge_response.json()
    assert add_knowledge_body['code'] == 0
    assert add_knowledge_body['data']['status'] == 'success'
    assert add_knowledge_body['data']['total'] >= 1


def test_delete_missing_case_returns_404():
    response = client.delete('/api/cases/999999')
    assert response.status_code == 404
    body = response.json()
    assert body['code'] == 404
    assert body['message'] == 'case not found'
    assert body['data'] is None


def test_case_query_mode():
    response = client.post('/api/cases', params={
        'title': 'Query案例',
        'type': '测试类型',
        'keywords': '关键词1,关键词2',
        'features': '特征描述',
        'description': 'query 创建案例',
    })
    assert response.status_code == 200
    body = response.json()
    assert body['code'] == 0
    assert body['data']['title'] == 'Query案例'
    assert body['data']['keywords'] == ['关键词1', '关键词2']



def test_knowledge_add_query_mode_uses_default_source():
    response = client.post('/api/knowledge/add', params={
        'title': 'Query知识',
        'content': 'query 模式添加知识内容',
    })
    assert response.status_code == 200
    body = response.json()
    assert body['code'] == 0
    assert body['data']['status'] == 'success'


def test_image_case_endpoints():
    add_response = client.post('/api/image-cases', json={
        'title': '测试图片案例',
        'type': '虚假页面',
        'description': '测试图片案例描述',
        'keywords': ['转账', '验证码'],
        'risk_indicators': ['诱导输入', '伪造界面'],
        'example_text': '这是示例文本',
    })
    assert add_response.status_code == 200
    add_body = add_response.json()
    assert add_body['code'] == 0
    case_id = add_body['data']['id']

    list_response = client.get('/api/image-cases')
    assert list_response.status_code == 200
    list_body = list_response.json()
    assert list_body['code'] == 0
    assert any(item['id'] == case_id for item in list_body['data'])

    delete_response = client.delete(f'/api/image-cases/{case_id}')
    assert delete_response.status_code == 200
    assert delete_response.json()['code'] == 0

    list_after_delete_response = client.get('/api/image-cases')
    assert list_after_delete_response.status_code == 200
    list_after_delete_body = list_after_delete_response.json()
    assert list_after_delete_body['code'] == 0
    assert not any(item['id'] == case_id for item in list_after_delete_body['data'])


def test_delete_missing_image_case_returns_404():
    response = client.delete('/api/image-cases/999999')
    assert response.status_code == 404
    body = response.json()
    assert body['code'] == 404
    assert body['message'] == 'image case not found'
    assert body['data'] is None


def test_image_case_query_mode():
    response = client.post('/api/image-cases', params={
        'title': 'Query图片案例',
        'type': 'fake-page',
        'description': 'query 模式图片案例',
        'keywords': '按钮,转账',
        'risk_indicators': '伪造UI,诱导输入',
        'example_text': 'example text',
    })
    assert response.status_code == 200
    body = response.json()
    assert body['code'] == 0
    assert body['data']['keywords'] == ['按钮', '转账']
    assert body['data']['risk_indicators'] == ['伪造UI', '诱导输入']


def test_performance_endpoint():
    response = client.get('/api/performance')
    assert response.status_code == 200
    body = response.json()
    assert body['code'] == 0
    assert body['data']['total_requests'] >= 0




def test_analyze_text_high_risk_triggers_guardian_notification():
    client.post('/api/guardian', json={
        'name': '高风险监护人',
        'phone': '13800000002',
        'notify_level': 'high',
    })

    response = client.post('/api/analyze/text', json={'text': '我是公检法，需要你马上转到安全账户并提供验证码'})
    assert response.status_code == 200
    body = response.json()
    assert body['code'] == 0
    assert body['data']['risk_level'] == 'high'
    assert body['data']['guardian_notified']['status'] == 'ok'
    assert len(body['data']['guardian_notified']['notified']) >= 1


def test_analyze_file_endpoints():
    test_file = ('sample.txt', BytesIO(b'test payload'), 'text/plain')

    audio_response = client.post('/api/analyze/audio', files={'file': test_file})
    assert audio_response.status_code == 200
    assert audio_response.json()['code'] == 0

    image_response = client.post('/api/analyze/image', files={'file': ('sample.txt', BytesIO(b'test payload'), 'text/plain')})
    assert image_response.status_code == 200
    assert image_response.json()['code'] == 0

    video_response = client.post('/api/analyze/video', files={'file': ('sample.txt', BytesIO(b'test payload'), 'text/plain')})
    assert video_response.status_code == 200
    assert video_response.json()['code'] == 0


def test_analyze_upload_requires_file():
    response = client.post('/api/analyze/audio')
    assert response.status_code == 422
    body = response.json()
    assert body['code'] == 422
    assert body['message'] == 'validation error'
    assert isinstance(body['data'], list)


def test_validation_error_shape():
    response = client.post('/api/profile', json={'name': 'bad-payload'})
    assert response.status_code == 422
    body = response.json()
    assert body['code'] == 422
    assert body['message'] == 'validation error'
    assert isinstance(body['data'], list)
