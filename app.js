const form = document.getElementById('chatForm');
const input = document.getElementById('userInput');
const messages = document.getElementById('messages');
const sendBtn = document.getElementById('sendBtn');
const statusEl = document.getElementById('status');

let conversationId = localStorage.getItem('coze_conversation_id') || '';
let userId = localStorage.getItem('coze_user_id');

if (!userId) {
  userId = `web_${Date.now()}_${Math.random().toString(16).slice(2)}`;
  localStorage.setItem('coze_user_id', userId);
}

function setStatus(text) {
  statusEl.textContent = text;
}

function addMessage(role, text, isError = false) {
  const row = document.createElement('div');
  row.className = `message ${role}${isError ? ' error' : ''}`;

  const avatar = document.createElement('div');
  avatar.className = 'avatar';
  avatar.textContent = role === 'user' ? '你' : 'AI';

  const bubble = document.createElement('div');
  bubble.className = 'bubble';
  bubble.textContent = text;

  row.appendChild(avatar);
  row.appendChild(bubble);
  messages.appendChild(row);
  messages.scrollTop = messages.scrollHeight;
  return bubble;
}

function autoResize() {
  input.style.height = 'auto';
  input.style.height = Math.min(input.scrollHeight, 160) + 'px';
}

input.addEventListener('input', autoResize);
input.addEventListener('keydown', (event) => {
  if (event.key === 'Enter' && !event.shiftKey) {
    event.preventDefault();
    form.requestSubmit();
  }
});

form.addEventListener('submit', async (event) => {
  event.preventDefault();

  const text = input.value.trim();
  if (!text) return;

  addMessage('user', text);
  input.value = '';
  autoResize();

  sendBtn.disabled = true;
  input.disabled = true;
  setStatus('回复生成中……');
  const pending = addMessage('bot', '正在思考……');

  try {
    const response = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: text, conversationId, userId })
    });

    const data = await response.json();
    if (!response.ok || !data.ok) {
      throw new Error(data.error || '请求失败');
    }

    conversationId = data.conversationId || conversationId;
    if (conversationId) {
      localStorage.setItem('coze_conversation_id', conversationId);
    }

    pending.textContent = data.answer || '智能体没有返回文本内容。';
    setStatus('已就绪');
  } catch (error) {
    pending.textContent = `出错了：${error.message}`;
    pending.parentElement.classList.add('error');
    setStatus('请求失败');
  } finally {
    sendBtn.disabled = false;
    input.disabled = false;
    input.focus();
  }
});
