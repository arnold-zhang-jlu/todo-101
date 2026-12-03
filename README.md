# todo-101

React + Java 21 / Spring Boot + MySQL 的最小待办列表，支持添加、标记完成/取消、删除。API 约定见 API.md。

## 发布版本

页面加载时，浏览器控制台显示后端版本和 Git 提交；GET /api/version 返回同样的信息，并禁止缓存。本地构建显示 local，CI 将版本写进 JAR，因此重启、换服务器和回滚不会改变镜像对应的版本。

版本示例：20261203.2，表示北京时间 2026-12-03 的第 2 次 main 发布流水线（push 或手动触发）。失败运行也占号，PR 不占号，同一次运行重试沿用原编号；不是成功上线次数。日期取流水线创建时间。编号依赖 GitHub 当日运行记录，请勿删除当天记录；超过每日 1000 条时明确失败，不生成不完整编号。SHA 镜像标签仍是发布定位依据。

首次上线需要同时部署新后端、执行 frontend 中的 npm ci 和 npm run build，并将 dist 内容上传到服务器 /var/www/todo101；刷新页面打开浏览器控制台即可查看。此后只更新后端镜像也能显示新后端版本，这不是前端版本号。

## 整站构建和审批部署

前端 npm ci / npm run build 与后端构建在同一个 build Job 完成。前端产物放进发布镜像的 /app/frontend，release.json 记录与后端相同的版本和提交。只有全部构建成功才进入 production 审批；批准一次发布前后端，不需要额外上传前端。浏览器控制台另打印编译进前端的提交，便于识别浏览器是否仍缓存旧页面。

首次使用前需在服务器安装 deploy/deploy-todo101-app：将 deploy 目录的两个文件上传后，以 root 执行 bash install-app-deployer.sh。安装器备份并更新受限 SSH 入口，保留原 sudo/公钥限制，不授予普通 shell、文件上传或 Docker 权限；安装本身不更新应用。更新入口后不要部署旧的纯后端镜像（缺少 /app/frontend 会在更新服务前拒绝）。

整站部署先从镜像提取并校验静态文件，备份原页面和镜像摘要，再调用原后端部署脚本。后端健康且版本与前端一致才发布页面；先复制带哈希的 assets，最后原子替换 index.html，并检查 Nginx 实际返回的页面。失败时尝试恢复页面和旧后端；不会让两者同时原子切换，切换期间可能短暂出现新后端/旧页面。旧 assets 保留供已打开页面使用，备份和旧 assets 需后续按磁盘使用量清理。不要同时手工调用旧后端脚本与整站脚本。

GitHub 最后校验公网 /api/version 与 /release.json 的版本、提交一致。公网链路核验失败会标记流水线失败，不额外在客户端自动回滚。宿主机 Nginx、HTTPS 和 MySQL 保持不变。

流水线分为 build 和 deploy 两个 Job。main 推送自动构建和发布镜像，build 解析 ACR 真实摘要并传给 deploy；PR 只验证构建，不发布、不部署。

deploy 引用 production 环境，必须在 GitHub Settings → Environments → production 配置 Required reviewers。构建成功后，同一次运行中的 deploy 等待批准；点击 Review deployments，勾选 production，再点击 Approve and deploy。无需输入分支或提交，部署固定为本次构建的摘要，并核验公网提交。即使有更新的构建也不会改变已等待审批的镜像。不要删除环境审批规则，否则部署将不再暂停。

Run workflow 不再有输入框，但会重新构建所选 main 提交，然后同样等待审批。审批等待期间同一 main 流水线占用串行队列；不准备部署时取消该次运行，再处理新构建。GitHub 队列不是无限保留每次推送的 FIFO 队列。审批失败回滚仍需线上验收。

除 ACR Secrets 外，需要 DEPLOY_HOST（47.97.229.215）、DEPLOY_USER（todo101-deploy）、DEPLOY_SSH_KEY（专用私钥）、DEPLOY_KNOWN_HOSTS（预先核验的服务器公钥）。私钥只在部署步骤写入临时文件，步骤结束清理；SSH 强制核验服务器身份。服务器须保留 /usr/local/sbin/todo101-deploy-entry、sudo 放行规则及受限 authorized_keys，并已通过 docker login 登录 ACR。

服务器部署脚本检查 /api/todos，失败会尝试恢复旧镜像；公网提交核验失败则流水线报错。SSH 超时不代表远端已停止执行，请先用 Workbench 查看容器状态。MySQL、Nginx 和 HTTPS 仍不在本流水线中部署，数据库结构变更需单独评估。完整整站部署与失败回滚仍需真实服务器验收。

本地构建 Docker 镜像前，先执行 npm ci --prefix frontend 和 npm run build --prefix frontend，再 mkdir -p backend/target/frontend && cp -a frontend/dist/. backend/target/frontend/。生产部署必须使用 CI 生成含有效 release.json 的镜像，普通本地构建不作为生产发布。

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
