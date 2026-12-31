# Agent

# 环境

Node.js v26.15.1


## 启动方式

在 VS Code 打开 `D:\Data\data\my-code\works`，点击“终端 → 新建终端”。第一次安装时，在 PowerShell 运行以下命令。

```powershell
Set-Location D:\Data\data\my-code\works\agent-app
npm.cmd ci
npm.cmd start
```

当前电脑已安装依赖。以后在 `agent-app` 目录执行 `npm.cmd start` 即可。这个命令先构建 Vue 页面，再启动 Fastify。前端和后端共用 [http://127.0.0.1:4000](http://127.0.0.1:4000)，SQLite 由 Node.js 自动创建。

1. 打开上面的地址，在左下角“设置”填入云枢 AI 新签发的 API Key，点击“保存密钥”。也可以点击输入框下方的钥匙图标。12 个模型共用一把密钥。密钥保存在本机 `backend/.env`，已排除在 Git 之外。
2. 默认接口为 `https://mp.xlinks.site/v1`，默认模型为 `gpt-6-luna`。点击输入框下方的模型名可搜索和切换模型。浏览器会记住上次选择，切换保留对话，下一条消息使用新模型。先发送“只回复 OK”，确认帐号有模型权限。显示“已配置”仅表示本地有密钥。工具调用还需要上游支持 OpenAI Chat Completions 流式输出和 tools。
3. 点击“了解项目”可以填入示例问题。按 Enter 发送，Shift+Enter 换行。右上角可展开项目文件，点文件名查看内容。
4. 结束时在运行服务的终端按 Ctrl+C。遇到 `EADDRINUSE`，先打开上面的地址检查服务是否已经启动，避免重复启动。

### 工作区和数据

默认工作区是 `agent-app`。可以在 `backend/.env` 修改 `WORKSPACE` 为其他项目的绝对路径，修改后重启服务。建议每个项目使用独立会话。Pi 可直接写入工作区文件。每次调用 PowerShell 前页面都会展示命令，点击“允许一次”才执行，等待两分钟自动拒绝。获准命令使用当前 Windows 用户权限，可以访问工作区以外的资源。工具读取的内容和附件可能作为上下文发送给模型供应商。

前端代码在 `frontend/src`，后端入口在 `backend/src/server.ts`。SQLite 会话、任务和审批记录保存在 `backend/data/agent.db`，Pi 上下文保存在 `backend/data/sessions`。下方目录和数据表包含后续规划，当前版本以单工作区和多模型为主，长期记忆、浏览器工具、Skills 和 MCP 尚未接入。

### 本地验证

在 `agent-app` 中运行 `npm.cmd run check` 检查 TypeScript，运行 `npm.cmd test` 用本机模拟模型验证 Pi 工具审批和流式回复。测试无需真实密钥。

# 架构

## 技术选型

前端 element-plu-x
后端 pi
数据库 SQLite

## 目录结构

agent-app/
├─ frontend/                       # Vue3 + Element Plus X
│
├─ backend/
│  ├─ src/
│  │  ├─ app.ts                   # Fastify 应用初始化
│  │  ├─ server.ts                # 服务启动入口
│  │  │
│  │  ├─ config/                  # 全局配置
│  │  │  ├─ env.ts                # 环境变量
│  │  │  ├─ database.ts           # 数据库配置
│  │  │  └─ models.ts             # 模型配置
│  │  │
│  │  ├─ modules/                 # 业务模块
│  │  │  │
│  │  │  ├─ agent/                # Agent 核心调度
│  │  │  │  ├─ agent.routes.ts
│  │  │  │  ├─ agent.service.ts
│  │  │  │  ├─ agent.runtime.ts
│  │  │  │  ├─ agent.events.ts
│  │  │  │  └─ agent.types.ts
│  │  │  │
│  │  │  ├─ chat/                 # 对话管理
│  │  │  │  ├─ chat.routes.ts
│  │  │  │  ├─ chat.service.ts
│  │  │  │  └─ chat.schema.ts
│  │  │  │
│  │  │  ├─ session/              # 会话管理
│  │  │  │  ├─ session.routes.ts
│  │  │  │  ├─ session.service.ts
│  │  │  │  └─ session.repository.ts
│  │  │  │
│  │  │  ├─ workspace/            # 项目工作区
│  │  │  │  ├─ workspace.routes.ts
│  │  │  │  ├─ workspace.service.ts
│  │  │  │  └─ workspace.repository.ts
│  │  │  │
│  │  │  ├─ model/                # 模型管理
│  │  │  │  ├─ model.routes.ts
│  │  │  │  ├─ model.service.ts
│  │  │  │  └─ model.provider.ts
│  │  │  │
│  │  │  ├─ memory/               # 长期记忆
│  │  │  │  ├─ memory.service.ts
│  │  │  │  └─ memory.repository.ts
│  │  │  │
│  │  │  ├─ permission/           # 工具权限审批
│  │  │  │  ├─ permission.routes.ts
│  │  │  │  └─ permission.service.ts
│  │  │  │
│  │  │  └─ settings/             # 用户设置
│  │  │     ├─ settings.routes.ts
│  │  │     └─ settings.service.ts
│  │  │
│  │  ├─ core/                    # Agent 能力层
│  │  │  ├─ pi/
│  │  │  │  ├─ client.ts          # Pi SDK 初始化
│  │  │  │  ├─ session.ts         # Pi 会话实例
│  │  │  │  ├─ adapter.ts         # Pi 接口适配
│  │  │  │  └─ events.ts          # Pi 事件转换
│  │  │  │
│  │  │  ├─ tools/                # 自定义工具及权限包装
│  │  │  │  ├─ filesystem.ts
│  │  │  │  ├─ terminal.ts
│  │  │  │  ├─ search.ts
│  │  │  │  ├─ browser.ts
│  │  │  │  └─ registry.ts
│  │  │  │
│  │  │  ├─ skills/               # 技能管理
│  │  │  │  ├─ loader.ts
│  │  │  │  └─ manager.ts
│  │  │  │
│  │  │  ├─ mcp/                  # MCP 扩展
│  │  │  │  ├─ client.ts
│  │  │  │  └─ manager.ts
│  │  │  │
│  │  │  └─ prompts/              # 系统提示词
│  │  │     ├─ system.md
│  │  │     ├─ coding.md
│  │  │     └─ plan.md
│  │  │
│  │  ├─ database/
│  │  │  ├─ index.ts
│  │  │  ├─ schema.ts
│  │  │  └─ migrations/
│  │  │
│  │  ├─ plugins/                 # Fastify 插件
│  │  │  ├─ cors.ts
│  │  │  ├─ auth.ts
│  │  │  └─ error-handler.ts
│  │  │
│  │  ├─ utils/
│  │  │  ├─ logger.ts
│  │  │  ├─ sse.ts
│  │  │  └─ path.ts
│  │  │
│  │  └─ types/
│  │     └─ index.ts
│  │
│  ├─ data/
│  │  ├─ agent.db                 # SQLite 数据库
│  │  ├─ sessions/                # Pi 会话记录
│  │  └─ uploads/                 # 上传文件
│  │
│  ├─ skills/                     # 实际技能文件
│  ├─ tests/
│  ├─ .env
│  ├─ .env.example
│  ├─ .gitignore
│  ├─ package.json
│  └─ tsconfig.json
│
└─ README.md

# 前端

## 页面布局

┌──────────────┬──────────────────────────┬──────────────┐
│ 侧边栏       │ 对话区                   │ 可选项目面板 │
│              │                          │              │
│ 新建对话     │ 用户问题                 │ 文件/任务    │
│ 最近对话     │ Agent 回复和工具进度     │              │
│ 项目         │                          │              │
│ 设置         │ 输入框、附件、发送       │              │
└──────────────┴──────────────────────────┴──────────────┘


# 后端

## 数据表设计

| 数据表 | 保存内容 |
|---|---|
| `workspaces` | 项目名称、项目路径 |
| `sessions` | 会话标题、Pi 会话标识 |
| `messages` | 前端展示的历史消息 |
| `runs` | 每次 Agent 任务及状态 |
| `run_events` | 可恢复的执行事件 |
| `tool_calls` | 工具调用记录 |
| `approvals` | 用户授权记录 |
| `providers` | API 供应商配置和密钥引用 |
| `models` | 模型名称、能力、上下文限制 |
| `memories` | 项目长期记忆 |
| `settings` | 用户偏好设置 |

## 接口设计



# 其他

## 开发任务

| 阶段 | 开发内容 | 对应产品体验 |
|---|---|---|
| V0.1 | Pi SDK 接入、模型调用、SSE | Claude 基础对话 |
| V0.2 | 历史会话、模型切换、持久化 | Claude Chat |
| V0.3 | 工作区、文件读取、代码搜索 | 项目代码问答 |
| V0.4 | 文件修改、终端执行、权限确认 | Claude Code |
| V0.5 | 任务规划、代码 Diff、停止与恢复 | Codex 编程体验 |
| V0.6 | Skills、MCP、长期记忆 | 可扩展 Agent |
| V1.0 | 多 Agent 协作、后台任务、隔离执行 | 完整 Agent 工作台 |