整站流水线在 main 提交和手动触发时构建前后端并上传 ACR，PR 仅构建。前端 dist 固定在发布镜像 /app/frontend，使用完整 Git SHA 标签，发布摘要记录不可变镜像摘要，不使用 latest。Secrets 为 ACR_REGISTRY、ACR_USERNAME、ACR_PASSWORD 及现有四项 DEPLOY Secrets。

build 成功后 deploy 等待 production 审批，再经受限 SSH 整站入口更新前后端，检查健康状态与公网版本。首次需安装 deploy/install-app-deployer.sh；数据库密码始终留在服务器。操作细节和回滚范围见根目录 README。

ACR 个人版拒绝 OCI 证明清单时，关闭 BuildKit provenance 和 SBOM 附件以发布普通单架构镜像。此设置不取消镜像摘要校验，但不再随镜像发布构建来源证明和软件物料清单。
