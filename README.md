# Flow Desk

一个用 Vite、React、TypeScript 搭建的前端项目，已经配置好 Playwright 端到端测试。

## 常用命令

```bash
npm install
npm run dev
npm run build
npm run test:e2e
```

## 项目结构

```text
src/
  App.tsx        # 主要界面与交互逻辑
  main.tsx       # React 入口
  styles.css     # 页面样式
tests/
  app.spec.ts    # Playwright 端到端测试
playwright.config.ts
vite.config.ts
```

Playwright 会在测试前自动启动 Vite 开发服务器，并在 Chromium 桌面端与移动端视口中执行测试。
