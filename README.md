# Flow Desk

一个用 Vite、React、TypeScript 和 Node.js 搭建的项目工作看板。前端通过 `/api` 访问后端任务接口，后端默认把运行数据保存到 `.data/tasks.json`。

## 常用命令

```bash
npm install
npm run dev
npm run build
npm test
npm run test:unit
npm run test:api
npm run test:e2e
```

默认端口：

- 前端：`http://127.0.0.1:5173`
- 后端：`http://127.0.0.1:3001`

如果端口被占用，可以临时指定：

```powershell
$env:VITE_PORT = '5174'
$env:API_PORT = '3002'
npm run dev -- --host 127.0.0.1 --port 5174
```

## 项目结构

```text
src/
  App.tsx        # 主界面与交互逻辑
  api.ts         # 前端 API 客户端
  main.tsx       # React 入口
  styles.css     # 页面样式
server/
  app.js         # HTTP 路由
  index.js       # 后端启动入口
  task-domain.js # 任务业务规则
  task-store.js  # 内存与文件存储
tests/
  app.spec.ts              # Playwright 端到端测试
  api/tasks-api.test.js    # HTTP 接口测试
  unit/task-domain.test.js # 业务规则单元测试
```
