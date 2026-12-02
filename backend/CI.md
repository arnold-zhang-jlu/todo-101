镜像流水线在 main 提交和手动触发时构建并上传 ACR，PR 仅构建。使用完整 Git SHA 标签，发布摘要记录不可变镜像摘要，不使用 latest。Secrets 为 ACR_REGISTRY、ACR_USERNAME、ACR_PASSWORD。

目前仅实现镜像自动发布，不自动修改云服务器。需将工作流发布到 GitHub 后验证 Actions 和 ACR 结果；服务器自动部署下一步需要专用 SSH 凭证、核验主机公钥、部署健康检查与回滚入口。现有网站不变，数据库密码留在服务器。
