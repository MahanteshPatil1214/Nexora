package com.nexora.config;

import static org.assertj.core.api.Assertions.assertThat;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.core.env.MapPropertySource;
import org.springframework.mock.env.MockEnvironment;

class NeonEnvironmentPostProcessorTest {

    @TempDir
    Path tempDir;

    @Test
    void loadsDotEnvLocalWithoutOverridingRealEnvironment() throws IOException {
        Files.writeString(tempDir.resolve(".env.local"), """
                DATABASE_URL="postgresql://neondb_owner:filepass@file-pooler.example/neondb?sslmode=require"
                JWT_SECRET="file-secret"
                ADMIN_EMAIL="file-admin@example.com"
                """);
        MockEnvironment environment = new MockEnvironment();
        environment.getPropertySources().addFirst(new MapPropertySource("testEnvironment", java.util.Map.of(
                "DATABASE_URL", "postgresql://neondb_owner:envpass@env-pooler.example/neondb?sslmode=require")));

        NeonEnvironmentPostProcessor.loadEnvLocal(environment, tempDir);

        assertThat(environment.getProperty("DATABASE_URL"))
                .isEqualTo("postgresql://neondb_owner:envpass@env-pooler.example/neondb?sslmode=require");
        assertThat(environment.getProperty("JWT_SECRET")).isEqualTo("file-secret");
        assertThat(environment.getProperty("ADMIN_EMAIL")).isEqualTo("file-admin@example.com");
    }

    @Test
    void findsEnvLocalInParentDirectory() throws IOException {
        Files.writeString(tempDir.resolve(".env.local"), "DATABASE_URL=postgresql://u:p@host/db\n");
        Path nested = Files.createDirectories(tempDir.resolve("backend/src"));

        assertThat(NeonEnvironmentPostProcessor.findEnvLocalDirectory(nested)).contains(tempDir);
    }

    @Test
    void mapsPooledUrlToDatasourceAndUnpooledUrlToFlyway() {
        MockEnvironment environment = new MockEnvironment()
                .withProperty("DATABASE_URL",
                        "postgresql://neondb_owner:poolpass@ep-test-pooler.us-east-2.aws.neon.tech/"
                                + "neondb?sslmode=require&channel_binding=require")
                .withProperty("DATABASE_URL_UNPOOLED",
                        "postgresql://neondb_owner:directpass@ep-test.us-east-2.aws.neon.tech/"
                                + "neondb?sslmode=require&channel_binding=require");

        NeonEnvironmentPostProcessor.applyNeonDatabase(environment);

        assertThat(environment.getProperty("spring.datasource.url")).isEqualTo(
                "jdbc:postgresql://ep-test-pooler.us-east-2.aws.neon.tech/"
                        + "neondb?sslmode=require&channelBinding=require");
        assertThat(environment.getProperty("spring.datasource.username")).isEqualTo("neondb_owner");
        assertThat(environment.getProperty("spring.datasource.password")).isEqualTo("poolpass");
        assertThat(environment.getProperty("spring.flyway.url")).isEqualTo(
                "jdbc:postgresql://ep-test.us-east-2.aws.neon.tech/"
                        + "neondb?sslmode=require&channelBinding=require");
        assertThat(environment.getProperty("spring.flyway.user")).isEqualTo("neondb_owner");
        assertThat(environment.getProperty("spring.flyway.password")).isEqualTo("directpass");
    }

    @Test
    void keepsExistingDbUrlConfiguration() {
        MockEnvironment environment = new MockEnvironment()
                .withProperty("DB_URL", "jdbc:postgresql://postgres:5432/nexora")
                .withProperty("DB_USER", "nexora")
                .withProperty("DB_PASSWORD", "localpass")
                .withProperty("DATABASE_URL", "postgresql://neondb_owner:pass@ep-test-pooler.example/neondb");

        NeonEnvironmentPostProcessor.applyNeonDatabase(environment);

        assertThat(environment.getProperty("spring.datasource.url")).isNull();
        assertThat(environment.getProperty("spring.flyway.url")).isNull();
    }

    @Test
    void fallsBackToUnpooledUrlWhenPooledIsMissing() {
        MockEnvironment environment = new MockEnvironment()
                .withProperty("DATABASE_URL_UNPOOLED",
                        "postgresql://neondb_owner:directpass@ep-test.us-east-2.aws.neon.tech/neondb");

        NeonEnvironmentPostProcessor.applyNeonDatabase(environment);

        assertThat(environment.getProperty("spring.datasource.url"))
                .isEqualTo("jdbc:postgresql://ep-test.us-east-2.aws.neon.tech/neondb");
        assertThat(environment.getProperty("spring.datasource.password")).isEqualTo("directpass");
        assertThat(environment.getProperty("spring.flyway.url"))
                .isEqualTo("jdbc:postgresql://ep-test.us-east-2.aws.neon.tech/neondb");
    }

    @Test
    void leavesConfigurationAloneWithoutNeonVariables() {
        MockEnvironment environment = new MockEnvironment().withProperty("JWT_SECRET", "secret");

        NeonEnvironmentPostProcessor.applyNeonDatabase(environment);

        assertThat(environment.getProperty("spring.datasource.url")).isNull();
        assertThat(environment.getProperty("spring.flyway.url")).isNull();
    }
}
