const COZE_BASE_URL = 'https://api.coze.cn';

function json(res, status, data) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(data));
}

async function readJsonBody(req) {
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  const raw = Buffer.concat(chunks).toString('utf8');
  return raw ? JSON.parse(raw) : {};
}

async function cozeFetch(path, options = {}) {
  const token = process.env.COZE_API_TOKEN;
  if (!token) {
    throw new Error('服务器未配置 COZE_API_TOKEN 环境变量');
  }

  const response = await fetch(`${COZE_BASE_URL}${path}`, {
    ...options,
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json',
      ...(options.headers || {})
    }
  });

  const text = await response.text();
  let data;
  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    data = { raw: text };
  }

  if (!response.ok || (typeof data.code !== 'undefined' && data.code !== 0)) {
    const msg = data?.msg || data?.message || response.statusText || 'Coze API 调用失败';
    throw new Error(msg);
  }

  return data;
}

function extractAnswer(messages) {
  if (!Array.isArray(messages)) return '';

  const answers = messages
    .filter((item) => item.role === 'assistant' && item.type === 'answer')
    .map((item) => item.content)
    .filter(Boolean);

  if (answers.length) return answers.join('\n\n');

  const fallback = messages
    .filter((item) => item.role === 'assistant' && item.content)
    .map((item) => item.content)
    .filter(Boolean);

  return fallback.join('\n\n');
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return json(res, 405, { ok: false, error: '只支持 POST 请求' });
  }

  try {
    const body = await readJsonBody(req);
    const message = String(body.message || '').trim();
    const conversationId = String(body.conversationId || '').trim();
    const userId = String(body.userId || `${process.env.COZE_USER_PREFIX || 'web_user'}_${Date.now()}`).trim();

    if (!message) {
      return json(res, 400, { ok: false, error: '请输入消息内容' });
    }

    const botId = process.env.COZE_BOT_ID || '7638176127919456296';

    const chatPath = conversationId
      ? `/v3/chat?conversation_id=${encodeURIComponent(conversationId)}`
      : '/v3/chat';

    const chatPayload = {
      bot_id: botId,
      user_id: userId,
      stream: false,
      auto_save_history: true,
      publish_status: 'published_online',
      additional_messages: [
        {
          role: 'user',
          type: 'question',
          content_type: 'text',
          content: message
        }
      ]
    };

    const chatResp = await cozeFetch(chatPath, {
      method: 'POST',
      body: JSON.stringify(chatPayload)
    });

    const chatData = chatResp.data || {};
    const newConversationId = chatData.conversation_id || conversationId;
    const chatId = chatData.id;

    if (!newConversationId || !chatId) {
      throw new Error('Coze 没有返回 conversation_id 或 chat_id，请确认智能体已发布到 API 渠道');
    }

    let status = chatData.status || 'created';
    let lastRetrieve = chatData;

    for (let i = 0; i < 30; i++) {
      if (['completed', 'failed', 'canceled', 'requires_action', 'required_action'].includes(status)) break;

      await new Promise((resolve) => setTimeout(resolve, 1000));

      const retrieveResp = await cozeFetch(
        `/v3/chat/retrieve?conversation_id=${encodeURIComponent(newConversationId)}&chat_id=${encodeURIComponent(chatId)}`,
        { method: 'GET' }
      );

      lastRetrieve = retrieveResp.data || {};
      status = lastRetrieve.status || status;
    }

    if (status !== 'completed') {
      throw new Error(`本轮对话未正常完成，当前状态：${status}`);
    }

    const messagesResp = await cozeFetch(
      `/v3/chat/message/list?conversation_id=${encodeURIComponent(newConversationId)}&chat_id=${encodeURIComponent(chatId)}`,
      { method: 'GET' }
    );

    const answer = extractAnswer(messagesResp.data);

    return json(res, 200, {
      ok: true,
      answer,
      conversationId: newConversationId,
      chatId,
      status
    });
  } catch (error) {
    return json(res, 500, {
      ok: false,
      error: error.message || '服务器错误'
    });
  }
}
