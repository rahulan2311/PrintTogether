# Multi-stage production build for PrintTogether backend (Java 21)
FROM maven:3.9.9-eclipse-temurin-21 AS build
WORKDIR /app
COPY pom.xml .
RUN mvn -q -B dependency:go-offline
COPY src ./src
RUN mvn -q -B package -DskipTests

FROM eclipse-temurin:21-jre-alpine
RUN addgroup -S printtogether && adduser -S printtogether -G printtogether
WORKDIR /app
COPY --from=build /app/target/printtogether-backend-*.jar /app/app.jar
RUN mkdir -p /var/lib/printtogether/uploads && chown -R printtogether:printtogether /var/lib/printtogether /app
USER printtogether
EXPOSE 8080
ENV SPRING_PROFILES_ACTIVE=prod
HEALTHCHECK --interval=30s --timeout=5s --retries=3 CMD wget -qO- http://127.0.0.1:8080/api/health || exit 1
ENTRYPOINT ["java", "-XX:MaxRAMPercentage=75.0", "-jar", "/app/app.jar"]
