# todo-101

React + Java 21 / Spring Boot + MySQL 的最小待办列表，支持添加、标记完成/取消、删除。API 约定见 API.md。

## 发布版本

页面加载时，浏览器控制台显示后端版本和 Git 提交；GET /api/version 返回同样的信息，并禁止缓存。本地构建显示 local，CI 将版本写进 JAR，因此重启、换服务器和回滚不会改变镜像对应的版本。

版本示例：20261203.2，表示北京时间 2026-12-03 的第 2 次 main 发布流水线（push 或手动触发）。失败运行也占号，PR 不占号，同一次运行重试沿用原编号；不是成功上线次数。日期取流水线创建时间。编号依赖 GitHub 当日运行记录，请勿删除当天记录；超过每日 1000 条时明确失败，不生成不完整编号。SHA 镜像标签仍是发布定位依据。

首次上线需要同时部署新后端、执行 frontend 中的 npm ci 和 npm run build，并将 dist 内容上传到服务器 /var/www/todo101；刷新页面打开浏览器控制台即可查看。此后只更新后端镜像也能显示新后端版本，这不是前端版本号。

## 后端自动部署

流水线分为 build 和 deploy 两个 Job。main 推送只构建和发布镜像，deploy 显示跳过；PR 只验证构建，不发布、不部署。构建摘要会显示 Manual deployment commit（完整提交 SHA）。

部署时，在 Actions 中打开 Backend image and deploy，点击 Run workflow，分支选择 main，将已成功构建的完整提交 SHA 填入 image_commit，再点击运行。此次运行跳过 build，仅执行 deploy：从 ACR 拉取该提交的 SHA 标签，解析真实摘要，经受限 SSH 入口部署，核验公网版本对应所选提交。不重新构建，不生成新版本号。部署历史版本也是同一操作，请有意选择目标；镜像不存在时在连接服务器前失败。这里的手动点击是另开一次运行，不是同一次构建中的审批按钮。

除 ACR Secrets 外，需要 DEPLOY_HOST（47.97.229.215）、DEPLOY_USER（todo101-deploy）、DEPLOY_SSH_KEY（专用私钥）、DEPLOY_KNOWN_HOSTS（预先核验的服务器公钥）。私钥只在部署步骤写入临时文件，步骤结束清理；SSH 强制核验服务器身份。服务器须保留 /usr/local/sbin/todo101-deploy-entry、sudo 放行规则及受限 authorized_keys，并已通过 docker login 登录 ACR。

服务器部署脚本检查 /api/todos，失败会尝试恢复旧镜像；公网提交核验失败则流水线报错，不额外自动回滚。SSH 超时不代表远端已停止执行，请先用 Workbench 查看容器状态。前端、MySQL、Nginx 和 HTTPS 仍不在本流水线中部署，数据库结构变更需单独评估。首次 CI 到公网的完整部署与失败回滚仍需实际验收。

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
