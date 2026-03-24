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

## 部署说明 (Vercel)

由于项目采用了前端 Vite + 后端 Express 的结构，在 Vercel 部署时需要注意：

1. **输出目录**：已在 `vercel.json` 中配置 `outputDirectory: "frontend/dist"`。
2. **后端服务**：Vercel 主要是静态托管和 Serverless 函数。当前的后端使用 SQLite 数据库，不支持在 Vercel 这种无状态环境下持久化数据。建议：
   - 将前端部署到 Vercel。
   - 将后端部署到支持持久化存储的服务（如 Render, Railway, 或自己的服务器）。
   - 或者将数据库迁移到云数据库（如 Supabase, MongoDB Atlas）。

## 技术栈

- **前端**: React, React Router, Recharts, Tailwind CSS, Lucide Icons, dayjs
- **后端**: Node.js, Express, SQLite3, node-cron, axios
- **API**: ScrapeCreators API
