# todo-101

React + Java 21 / Spring Boot + MySQL 的最小待办列表，支持添加、标记完成/取消、删除。API 约定见 API.md。

## 发布版本

页面加载时，浏览器控制台显示后端版本和 Git 提交；GET /api/version 返回同样的信息，并禁止缓存。本地构建显示 local，CI 将版本写进 JAR，因此重启、换服务器和回滚不会改变镜像对应的版本。

版本示例：20261203.2，表示北京时间 2026-12-03 的第 2 次 main 发布流水线（push 或手动触发）。失败运行也占号，PR 不占号，同一次运行重试沿用原编号；不是成功上线次数。日期取流水线创建时间。编号依赖 GitHub 当日运行记录，请勿删除当天记录；超过每日 1000 条时明确失败，不生成不完整编号。SHA 镜像标签仍是发布定位依据。

首次上线需要同时部署新后端、执行 frontend 中的 npm ci 和 npm run build，并将 dist 内容上传到服务器 /var/www/todo101；刷新页面打开浏览器控制台即可查看。此后只更新后端镜像也能显示新后端版本，这不是前端版本号。现有流水线不自动上传前端或自动部署服务器。

## 环境

- Java 21、Maven 3.9+
- Node.js 20.19+ 或 22.12+、npm
- MySQL 8.0+

## 数据库

在本机 MySQL 中创建专用数据库和账号。下方密码是占位值，请替换为自己的随机密码，不要提交真实密码。

```sql
CREATE DATABASE todo101 CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER 'todo101'@'127.0.0.1' IDENTIFIED BY 'replace-with-your-random-password';
GRANT SELECT, INSERT, UPDATE, DELETE, CREATE ON todo101.* TO 'todo101'@'127.0.0.1';
```

应用启动时自动创建不存在的 todos 表，不删除已有数据。

## 后端

```bash
cd backend
export DB_USER=todo101
export DB_PASSWORD='replace-with-your-random-password'
export DB_URL='jdbc:mysql://127.0.0.1:3306/todo101?useUnicode=true&characterEncoding=UTF-8'
mvn package
java -jar target/backend-0.0.1-SNAPSHOT.jar
```

后端只监听 127.0.0.1:8080。数据库密码必须通过环境变量提供，不使用 root 账号运行应用。

## 前端

在另一个终端执行：

```bash
cd frontend
npm ci
npm run dev
```

打开 http://127.0.0.1:5173。Vite 将 /api 请求代理到后端。

`npm run build` 生成 frontend/dist。该项目目前仅用于本机开发，无登录功能；不应直接暴露公网。
