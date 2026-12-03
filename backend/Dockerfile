ARG JAVA_IMAGE=eclipse-temurin:21-jre-jammy
FROM ${JAVA_IMAGE}
WORKDIR /app
COPY --chown=10001:10001 target/backend-0.0.1-SNAPSHOT.jar /app/backend.jar
COPY --chown=10001:10001 target/frontend/ /app/frontend/
USER 10001:10001
ENV JAVA_TOOL_OPTIONS="-Xms128m -Xmx512m"
ENTRYPOINT ["java", "-jar", "/app/backend.jar"]
