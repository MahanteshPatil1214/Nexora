# ---- Build stage ----
FROM maven:3.9-eclipse-temurin-21 AS build
WORKDIR /app

# Cache dependencies before copying the source so rebuilds are fast.
COPY pom.xml .
RUN mvn -B -q dependency:go-offline

COPY src ./src
RUN mvn -B -q -DskipTests package

# ---- Runtime stage ----
FROM eclipse-temurin:21-jre
WORKDIR /app

RUN groupadd --system nexora \
    && useradd --system --gid nexora --home-dir /app --shell /usr/sbin/nologin nexora \
    && mkdir -p /app/uploads \
    && chown -R nexora:nexora /app

COPY --from=build /app/target/*.jar app.jar

USER nexora
EXPOSE 8080

ENV UPLOAD_DIR=/app/uploads
ENTRYPOINT ["java", "-jar", "/app/app.jar"]
