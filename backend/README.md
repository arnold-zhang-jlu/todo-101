# 后端

Java 21、Spring Boot 3.5.16、JdbcTemplate 和 MySQL。接口遵循根目录 API.md。

先按根目录 README.md 创建专用数据库，并设置 DB_PASSWORD；DB_USER 默认 todo101，DB_URL 默认连接 127.0.0.1:3306/todo101。

```bash
mvn package
java -jar target/backend-0.0.1-SNAPSHOT.jar
```

服务仅监听 127.0.0.1:8080，启动时创建不存在的 todos 表，不删除已有数据。不要在仓库中保存密码。
