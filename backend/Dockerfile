# ---- Build stage ----
FROM maven:3.9-eclipse-temurin-21 AS build
WORKDIR /app

# Use a public Maven Central mirror so shared CI runners don't hit 429s.
COPY docker/maven-settings.xml /tmp/maven-settings.xml

# Cache dependencies before copying the source so rebuilds are fast.
COPY pom.xml .
RUN set -eux; \
    for attempt in 1 2 3 4; do \
        if mvn -B -q -s /tmp/maven-settings.xml dependency:go-offline; then \
            break; \
        fi; \
        if [ "$attempt" -eq 4 ]; then exit 1; fi; \
        sleep $((attempt * 10)); \
    done

COPY src ./src
RUN set -eux; \
    for attempt in 1 2 3 4; do \
        if mvn -B -q -s /tmp/maven-settings.xml -DskipTests package; then \
            break; \
        fi; \
        if [ "$attempt" -eq 4 ]; then exit 1; fi; \
        sleep $((attempt * 10)); \
    done

# ---- Runtime stage ----
FROM eclipse-temurin:21-jre
WORKDIR /app

# curl is used by the container healthcheck against /actuator/health.
RUN apt-get update \
    && apt-get install -y --no-install-recommends curl \
    && rm -rf /var/lib/apt/lists/* \
    && groupadd --system nexora \
    && useradd --system --gid nexora --home-dir /app --shell /usr/sbin/nologin nexora \
    && mkdir -p /app/uploads \
    && chown -R nexora:nexora /app

COPY --from=build /app/target/*.jar app.jar

USER nexora
EXPOSE 8080

ENV UPLOAD_DIR=/app/uploads
ENTRYPOINT ["java", "-jar", "/app/app.jar"]
