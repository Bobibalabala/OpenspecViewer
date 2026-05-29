# OpenSpec Viewer

一个用于浏览 OpenSpec 目录结构的本地 Web 浏览器，支持 Markdown 渲染、任务进度追踪、AI 翻译和多模型配置切换。

## 功能

- **项目浏览** — 添加多个 OpenSpec 项目，通过下拉菜单切换，配置持久化
- **侧边栏导航** — 按 Active Changes / Archive / Specs 分组展示，支持搜索过滤，宽度可拖拽调整
- **Markdown 渲染** — 语法高亮、表格、任务列表等完整渲染
- **任务视图** — 解析 `tasks.md` 中的 `- [ ]` / `- [x]` 勾选框，以卡片+进度条形式展示完成度
- **AI 翻译** — 一键将 Change/Spec 内容翻译为中文或英文，翻译结果带缓存，切换页面不丢失
- **多模型配置** — 支持配置多组 LLM（如 Ollama 本地 + DashScope 云端），翻译时快速切换
- **文件监听** — SSE 实时检测文件变更，顶部弹出刷新提示
- **日志查看** — Settings 面板内置日志查看器，按需加载，支持滚动浏览
- **可调节侧边栏** — 拖拽右边界调整侧边栏宽度，宽度记忆到本地

## 技术栈

| 层 | 技术 |
|---|------|
| 前端 | React 18, TypeScript, Tailwind CSS, Vite |
| 后端 | FastAPI (Python), uvicorn |
| 翻译 | OpenAI 兼容 API (Ollama, DashScope, DeepSeek 等) |
| Markdown | markdown-it, highlight.js |

## 安装

### 方式一：pip 安装

```bash
# 构建并安装
./scripts/build-pip.sh

# 启动服务
openspec-viewer --prod

# 访问 http://localhost:8765
```

### 方式二：单二进制文件

```bash
# 构建独立可执行文件
./scripts/build-binary.sh

# 运行
./dist/openspec-viewer

# 访问 http://localhost:8765
```

### 方式三：Docker

```bash
# 启动
docker compose up -d

# 访问 http://localhost:8765
```

修改 `docker-compose.yml` 中的 volume 挂载路径以适配你的项目目录。

### 方式四：Homebrew（仅 macOS）

```bash
brew install --build-from-source --HEAD ./Formula/openspec-viewer.rb
brew services start openspec-viewer
```

### 方式五：开发模式

```bash
# 终端 1：启动后端
cd server && python main.py

# 终端 2：启动前端
npm install && npm run dev

# 访问 http://localhost:5173（Vite 代理到 8765）
```

## 使用指南

### 添加项目

1. 点击 `+` 按钮
2. 输入包含 `openspec/` 目录的项目路径（如 `/Users/you/my-project`）
3. 确认添加

> 路径只需指向项目根目录或 openspec/ 父目录，系统会自动检测。

### 浏览内容

- **左侧边栏**：Active Changes、Archive、Specs 三类目录树
- **搜索框**：输入关键字过滤
- **拖拽调整**：拖动侧边栏右边界调整宽度

### 查看任务进度

- 打开 `tasks.md` 文件
- 点击 **Task View** 按钮切换到任务看板
- 已完成的显示为灰色，未完成的保持黑色
- 每个任务组标题显示完成进度条

### 配置 AI 翻译

1. 点击齿轮图标 **⚙** 进入 Settings
2. 在 **LLM Configuration** 区域添加模型配置：
   - **Name**：自定义名称（如 "Ollama Local"）
   - **Base URL**：API 地址（如 `http://127.0.0.1:11434/v1`）
   - **API Key**：密钥（点击 Show/Hide 切换可见性）
   - **Model**：模型名（如 `qwen3.5:9b`）
3. 点击卡片设为 **Active**，翻译时默认使用
4. 点击 **Test Connection** 验证连接

> 旧版单模型配置会自动迁移为新格式。

### 翻译文档

1. 打开任意 Change 或 Spec 的 Markdown 文件
2. 点击右上方 **中** / **EN** 按钮
3. 自动检测源语言并翻译
4. 翻译结果带缓存，切换文件后返回仍保留
5. 点击左侧模型下拉可切换翻译引擎

### 翻译模型对照

| 推荐模型 | Base URL | 特点 |
|----------|----------|------|
| Ollama qwen3.5:9b | `http://127.0.0.1:11434/v1` | 本地免费，无网络限制 |
| DashScope qwen3.5-plus | `https://coding.dashscope.aliyuncs.com/v1` | 阿里云，需 API Key |
| DeepSeek | `https://api.deepseek.com/v1` | 性价比高 |

### 删除项目

1. 确保目标项目为当前激活项
2. 点击 `×` 按钮
3. 在弹出卡片中确认删除

## 配置存储

所有配置存储在 `~/.openspec-viewer/`：

| 文件 | 内容 |
|------|------|
| `settings.json` | LLM 模型配置、翻译语言偏好 |
| `projects.json` | 已添加的项目列表 |
| `logs/app.log` | 服务端运行日志（1MB × 3 滚动） |

## API 端点

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/api/projects` | 项目列表 |
| POST | `/api/projects` | 添加项目 |
| DELETE | `/api/projects/{id}` | 删除项目 |
| GET | `/api/projects/{id}/tree` | 文件树 |
| GET | `/api/projects/{id}/file?path=` | 读取文件 |
| GET | `/api/projects/{id}/tasks?path=` | 解析任务 |
| GET | `/api/projects/{id}/watch` | SSE 文件监听 |
| POST | `/api/translate` | AI 翻译 |
| GET | `/api/settings` | 获取配置 |
| PUT | `/api/settings` | 更新配置 |
| GET | `/api/logs?lines=200` | 查看日志 |

## 项目结构

```
openspec-local-viewer/
├── server/                 # Python 后端
│   ├── main.py             # FastAPI 入口 + 静态文件服务
│   ├── storage.py          # JSON 配置读写 + 多模型迁移
│   ├── watcher.py          # 文件变更 SSE 推送
│   ├── logger.py           # RotatingFileHandler 日志
│   └── api/
│       ├── projects.py     # 项目 CRUD
│       ├── files.py        # 文件树、内容读取、Markdown 解析
│       ├── settings.py     # 配置读写 + API Key 掩码
│       └── translate.py    # LLM 翻译代理
├── src/                    # React 前端
│   ├── App.tsx             # 主布局 + 浏览器历史集成
│   ├── components/
│   │   ├── Sidebar.tsx         # 可拖拽侧边栏 + 搜索
│   │   ├── ContentPanel.tsx    # Markdown 渲染 + 翻译缓存
│   │   ├── TaskView.tsx        # 任务卡片视图
│   │   ├── TaskCard.tsx        # 单任务卡片
│   │   ├── TranslateButton.tsx # 翻译按钮 + 模型选择器
│   │   ├── SettingsPanel.tsx   # 设置面板（多模型管理 + 日志）
│   │   ├── ProjectSwitcher.tsx # 项目下拉 + 删除确认
│   │   ├── AddProjectModal.tsx # 添加项目弹窗
│   │   ├── UpdateNotification.tsx # 文件变更提示
│   │   └── ProgressBar.tsx     # 进度条
│   ├── hooks/
│   │   ├── useProjects.ts      # 项目状态管理
│   │   ├── useFileSystem.ts    # 文件树 + SSE 同步
│   │   └── useSettings.ts      # 配置状态管理
│   └── lib/
│       ├── api.ts              # API 调用 + 类型定义
│       ├── llm.ts              # 翻译请求 + 语言检测
│       └── task-parser.ts      # 任务块解析
├── scripts/
│   ├── build-pip.sh            # pip 打包脚本
│   └── build-binary.sh         # PyInstaller 打包脚本
├── Dockerfile                  # Docker 镜像
├── docker-compose.yml          # Docker 一键部署
├── pyproject.toml              # pip 包配置
└── Formula/
    └── openspec-viewer.rb      # Homebrew formula
```
