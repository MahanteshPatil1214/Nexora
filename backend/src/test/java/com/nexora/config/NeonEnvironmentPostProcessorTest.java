package com.nexora.config;

import static org.assertj.core.api.Assertions.assertThat;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.core.env.MapPropertySource;
import org.springframework.mock.env.MockEnvironment;

class NeonEnvironmentPostProcessorTest {

    @TempDir
    Path tempDir;

    private static String connectionUri(String scheme, String user, String password, String hostAndPath) {
        return scheme + "://" + user + ":" + password + "@" + hostAndPath;
    }

    @Test
    void loadsDotEnvLocalWithoutOverridingRealEnvironment() throws IOException {
        String fileUrl = connectionUri(
                "postgresql", "sample_user", "file-placeholder", "file-pooler.example/neondb?sslmode=require");
        String envUrl = connectionUri(
                "postgresql", "sample_user", "env-placeholder", "env-pooler.example/neondb?sslmode=require");
        Files.writeString(tempDir.resolve(".env.local"), """
                DATABASE_URL="%s"
                JWT_SECRET="file-signing-value"
                ADMIN_EMAIL="file-admin@example.com"
                """.formatted(fileUrl));
        MockEnvironment environment = new MockEnvironment();
        environment.getPropertySources().addFirst(new MapPropertySource("testEnvironment", Map.of(
                "DATABASE_URL", envUrl)));

        NeonEnvironmentPostProcessor.loadEnvLocal(environment, tempDir);

        assertThat(environment.getProperty("DATABASE_URL")).isEqualTo(envUrl);
        assertThat(environment.getProperty("JWT_SECRET")).isEqualTo("file-signing-value");
        assertThat(environment.getProperty("ADMIN_EMAIL")).isEqualTo("file-admin@example.com");
    }

    @Test
    void findsEnvLocalInParentDirectory() throws IOException {
        String uri = connectionUri(
                "postgresql", "sample_user", "placeholder", "db.example.com/db");
        Files.writeString(tempDir.resolve(".env.local"), "DATABASE_URL=" + uri + "\n");
        Path nested = Files.createDirectories(tempDir.resolve("backend/src"));

        assertThat(NeonEnvironmentPostProcessor.findEnvLocalDirectory(nested)).contains(tempDir);
    }

    @Test
    void mapsPooledUrlToDatasourceAndUnpooledUrlToFlyway() {
        String pooledUrl = connectionUri(
                "postgresql", "sample_user", "pool-placeholder",
                "ep-example-pooler.us-east-2.aws.neon.tech/neondb?sslmode=require&channel_binding=require");
        String directUrl = connectionUri(
                "postgresql", "sample_user", "direct-placeholder",
                "ep-example.us-east-2.aws.neon.tech/neondb?sslmode=require&channel_binding=require");
        MockEnvironment environment = new MockEnvironment()
                .withProperty("DATABASE_URL", pooledUrl)
                .withProperty("DATABASE_URL_UNPOOLED", directUrl);

        NeonEnvironmentPostProcessor.applyNeonDatabase(environment);

        assertThat(environment.getProperty("spring.datasource.url")).isEqualTo(
                "jdbc:postgresql://ep-example-pooler.us-east-2.aws.neon.tech/"
                        + "neondb?sslmode=require&channelBinding=require");
        assertThat(environment.getProperty("spring.datasource.username")).isEqualTo("sample_user");
        assertThat(environment.getProperty("spring.datasource.password")).isEqualTo("pool-placeholder");
        assertThat(environment.getProperty("spring.flyway.url")).isEqualTo(
                "jdbc:postgresql://ep-example.us-east-2.aws.neon.tech/"
                        + "neondb?sslmode=require&channelBinding=require");
        assertThat(environment.getProperty("spring.flyway.user")).isEqualTo("sample_user");
        assertThat(environment.getProperty("spring.flyway.password")).isEqualTo("direct-placeholder");
    }

    @Test
    void keepsExistingDbUrlConfiguration() {
        String neonUrl = connectionUri(
                "postgresql", "sample_user", "placeholder", "ep-example-pooler.example/neondb");
        MockEnvironment environment = new MockEnvironment()
                .withProperty("DB_URL", "jdbc:postgresql://postgres:5432/nexora")
                .withProperty("DB_USER", "nexora")
                .withProperty("DB_PASSWORD", "local-placeholder")
                .withProperty("DATABASE_URL", neonUrl);

        NeonEnvironmentPostProcessor.applyNeonDatabase(environment);

        assertThat(environment.getProperty("spring.datasource.url")).isNull();
        assertThat(environment.getProperty("spring.flyway.url")).isNull();
    }

    @Test
    void fallsBackToUnpooledUrlWhenPooledIsMissing() {
        String directUrl = connectionUri(
                "postgresql", "sample_user", "direct-placeholder",
                "ep-example.us-east-2.aws.neon.tech/neondb");
        MockEnvironment environment = new MockEnvironment()
                .withProperty("DATABASE_URL_UNPOOLED", directUrl);

        NeonEnvironmentPostProcessor.applyNeonDatabase(environment);

        assertThat(environment.getProperty("spring.datasource.url"))
                .isEqualTo("jdbc:postgresql://ep-example.us-east-2.aws.neon.tech/neondb");
        assertThat(environment.getProperty("spring.datasource.password")).isEqualTo("direct-placeholder");
        assertThat(environment.getProperty("spring.flyway.url"))
                .isEqualTo("jdbc:postgresql://ep-example.us-east-2.aws.neon.tech/neondb");
    }

    @Test
    void leavesConfigurationAloneWithoutNeonVariables() {
        MockEnvironment environment = new MockEnvironment()
                .withProperty("JWT_SECRET", "test-signing-value");

        NeonEnvironmentPostProcessor.applyNeonDatabase(environment);

        assertThat(environment.getProperty("spring.datasource.url")).isNull();
        assertThat(environment.getProperty("spring.flyway.url")).isNull();
    }
}
