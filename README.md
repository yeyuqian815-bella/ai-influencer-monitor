# AI Influencer Monitor

AI 达人内容监控系统，支持 YouTube 和 X (Twitter) 数据的自动抓取、爆款检测及飞书通知。

## 功能特点

- **全量抓取**：一键触发所有达人的最新内容更新。
- **爆款检测**：基于历史数据均值自动识别高表现内容。
- **飞书通知**：每日定时推送内容摘要卡片。
- **数据可视化**：达人详情页支持粉丝增长趋势展示。

## 项目结构

- `frontend/`: React + Vite + Tailwind CSS 前端应用。
- `backend/`: Express + SQLite3 后端 API 服务。

## 快速开始

### 1. 安装依赖

在根目录下执行：
```bash
npm install
npm install:all
```

### 2. 配置环境变量

在 `backend/` 目录下创建 `.env` 文件：
```env
PORT=3001
# ScrapeCreators API Key 和飞书 Webhook 可以在页面设置中配置
```

### 3. 启动项目

#### 开发模式
```bash
npm run dev
```

#### 生产构建
构建前端：
```bash
npm run build
```

启动后端：
```bash
npm start
```

## 技术栈

- **前端**: React, React Router, Recharts, Tailwind CSS, Lucide Icons, dayjs
- **后端**: Node.js, Express, SQLite3, node-cron, axios
- **API**: ScrapeCreators API
