# 待办 API

版本接口：GET /api/version，无请求体，返回 200 和 `{"version":"20261203.2","commit":"完整提交 SHA"}`。响应包含 Cache-Control: no-store；本地构建的两个字段均为 local，版本固化在后端镜像中。

基础路径 `/api/todos`，JSON 编码。待办对象：`{"id":1,"title":"学习部署","completed":false}`。

| 方法 | 路径 | 请求体 | 成功响应 |
| --- | --- | --- | --- |
| GET | /api/todos | 无 | 200，数组，按 id 降序 |
| POST | /api/todos | `{"title":"学习部署"}` | 201，新增待办 |
| PATCH | /api/todos/{id} | `{"completed":true}` | 200，更新后待办 |
| DELETE | /api/todos/{id} | 无 | 204，无响应体 |

标题去除首尾空白后长度为 1–200，添加时 completed=false。PATCH 的 completed 必须为布尔值；id 必须为正整数。无效请求返回 400，不存在的待办返回 404。错误响应 `{"message":"说明"}`。

后端仅监听 127.0.0.1:8080，前端监听 127.0.0.1:5173，前端开发代理 /api 到后端。MySQL 使用本机 3306 端口的 todo101 专用库。无登录、筛选或分页。
