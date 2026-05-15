# Coze 对话流智能体网页部署包

这个项目会把你的 Coze Bot 做成一个网页聊天入口。

## 你提供的信息

- Bot ID：`7638176127919456296`
- Chatflow ID：`7623728790443212826`

说明：网页实际调用 Coze API 时主要使用 `Bot ID`。你的智能体如果是“单 Agent 对话流模式”，对话流会随 Bot 的已发布版本一起生效。Chatflow ID 主要用于你在 Coze 后台定位该对话流。

## 为什么不把 Token 写进网页？

你刚才提供的 `pat_...` 是私密访问令牌。  
如果直接放到 `index.html` 或前端 JS 里，任何打开网页的人都能在浏览器开发者工具里看到它。

所以这个项目采用：

前端网页 → 自己的 `/api/chat` 后端接口 → Coze API

真实 Token 只放在 Vercel 的 Environment Variables 里。

## 最简单部署方法：Vercel

### 第 1 步：准备 Vercel 账号

打开 Vercel 官网，使用 GitHub 或邮箱登录。

### 第 2 步：上传项目

有两种方式：

#### 方式 A：使用 GitHub

1. 新建一个 GitHub 仓库。
2. 把本项目所有文件上传进去。
3. 在 Vercel 里选择 `Add New Project`。
4. 选择这个 GitHub 仓库。
5. 点击 Deploy。

#### 方式 B：使用 Vercel CLI

如果你电脑能安装 Node.js，可以在项目目录运行：

```bash
npm install -g vercel
vercel
```

按照提示登录并部署。

### 第 3 步：配置环境变量

在 Vercel 项目中进入：

`Settings` → `Environment Variables`

添加：

```text
COZE_API_TOKEN=你的真实 pat Token
COZE_BOT_ID=7638176127919456296
```

添加完成后，重新部署一次：

`Deployments` → 选择最新部署 → `Redeploy`

### 第 4 步：测试

打开 Vercel 给你的网址，例如：

```text
https://你的项目名.vercel.app
```

输入一句话，看 Coze 智能体是否正常回复。

## Coze 后台需要确认的设置

请确认你的智能体已经发布到 API 渠道，并且 Token 至少开通以下权限：

- `chat`
- `getChat`
- `listMessage`

官方文档里说明，非流式调用 `stream=false` 时，需要 `auto_save_history=true`，然后轮询“查看对话详情”，等状态为 `completed` 后，再调用“查看对话消息详情”获取模型回复。

## 常见错误

### 1. 提示没有配置 COZE_API_TOKEN

说明 Vercel 环境变量没填，或填完后没有重新部署。

### 2. 提示权限不足

请到 Coze 的 Personal Access Token 页面，检查 Token 权限是否包含：

- chat
- getChat
- listMessage

### 3. 提示智能体没有发布

请在 Coze 里点击发布，并确认发布到了 API 渠道。  
如果只发布到 Chat SDK 渠道，API 调用可能不可用。

### 4. 能打开网页，但回复失败

可能原因：

- Token 已过期或写错
- Bot ID 写错
- 智能体没有发布到 API 渠道
- 当前 Coze 账号额度或权限不足
- 智能体调用了需要客户端执行的插件，导致状态变成 `required_action`

## 本地测试

复制 `.env.example` 为 `.env.local`，填入真实 Token：

```bash
cp .env.example .env.local
```

然后安装 Vercel CLI 并运行：

```bash
npm install -g vercel
vercel dev
```

浏览器打开：

```text
http://localhost:3000
```
