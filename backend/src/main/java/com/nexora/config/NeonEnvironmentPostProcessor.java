package com.nexora.config;

import io.github.cdimascio.dotenv.Dotenv;
import io.github.cdimascio.dotenv.DotenvEntry;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.Optional;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.EnvironmentPostProcessor;
import org.springframework.boot.SpringApplication;
import org.springframework.core.Ordered;
import org.springframework.core.env.ConfigurableEnvironment;
import org.springframework.core.env.MapPropertySource;

/**
 * Makes Neon's environment variables work without changing the existing
 * Docker/Compose configuration.
 *
 * <ul>
 *   <li>Loads a local {@code .env.local} written by {@code neon deploy} with
 *       lower precedence than real environment variables.</li>
 *   <li>When the classic {@code DB_URL} is not set, maps Neon's pooled
 *       {@code DATABASE_URL} to Spring's datasource settings and the direct
 *       {@code DATABASE_URL_UNPOOLED} to Flyway (Neon requires the direct
 *       connection for migrations).</li>
 * </ul>
 */
public class NeonEnvironmentPostProcessor implements EnvironmentPostProcessor, Ordered {

    private static final Logger log = LoggerFactory.getLogger(NeonEnvironmentPostProcessor.class);
    static final String ENV_LOCAL_FILE = ".env.local";
    private static final String LOCAL_ENV_PROPERTY_SOURCE = "nexoraNeonLocalEnv";
    private static final String DATABASE_PROPERTY_SOURCE = "nexoraNeonDatabase";

    @Override
    public void postProcessEnvironment(ConfigurableEnvironment environment, SpringApplication application) {
        loadEnvLocal(environment, Path.of("").toAbsolutePath());
        applyNeonDatabase(environment);
    }

    @Override
    public int getOrder() {
        return Ordered.LOWEST_PRECEDENCE;
    }

    static void loadEnvLocal(ConfigurableEnvironment environment, Path startDirectory) {
        Optional<Path> directory = findEnvLocalDirectory(startDirectory);
        if (directory.isEmpty()) {
            return;
        }
        try {
            Dotenv dotenv = Dotenv.configure()
                    .directory(directory.get().toString())
                    .filename(ENV_LOCAL_FILE)
                    .ignoreIfMissing()
                    .load();
            Map<String, Object> values = new LinkedHashMap<>();
            for (DotenvEntry entry : dotenv.entries()) {
                values.put(entry.getKey(), entry.getValue());
            }
            if (!values.isEmpty()) {
                environment.getPropertySources()
                        .addLast(new MapPropertySource(LOCAL_ENV_PROPERTY_SOURCE, values));
                log.debug("Loaded {} variable(s) from {}", values.size(), directory.get().resolve(ENV_LOCAL_FILE));
            }
        } catch (RuntimeException ex) {
            throw new IllegalStateException("Failed to load " + ENV_LOCAL_FILE + " from " + directory.get(), ex);
        }
    }

    static Optional<Path> findEnvLocalDirectory(Path startDirectory) {
        Path directory = startDirectory == null ? null : startDirectory.toAbsolutePath().normalize();
        while (directory != null) {
            if (Files.isRegularFile(directory.resolve(ENV_LOCAL_FILE))) {
                return Optional.of(directory);
            }
            directory = directory.getParent();
        }
        return Optional.empty();
    }

    static void applyNeonDatabase(ConfigurableEnvironment environment) {
        // DB_URL is the existing Docker/Compose/local contract; leave it untouched.
        if (hasText(environment.getProperty("DB_URL"))) {
            return;
        }
        String pooledUrl = firstNonBlank(
                environment.getProperty("DATABASE_URL"),
                environment.getProperty("DATABASE_URL_UNPOOLED"));
        if (pooledUrl == null) {
            return;
        }

        PostgresConnectionUrl pooled = PostgresConnectionUrl.parse(pooledUrl);
        Map<String, Object> properties = new LinkedHashMap<>();
        properties.put("spring.datasource.url", pooled.jdbcUrl());
        properties.put("spring.datasource.username", pooled.username());
        properties.put("spring.datasource.password", pooled.password());
        log.debug("Using Neon pooled JDBC URL {}", pooled.jdbcUrl());

        String directUrl = environment.getProperty("DATABASE_URL_UNPOOLED");
        if (hasText(directUrl)) {
            PostgresConnectionUrl direct = PostgresConnectionUrl.parse(directUrl);
            properties.put("spring.flyway.url", direct.jdbcUrl());
            properties.put("spring.flyway.user", direct.username());
            properties.put("spring.flyway.password", direct.password());
            log.debug("Using Neon direct JDBC URL for Flyway {}", direct.jdbcUrl());
        }
        environment.getPropertySources()
                .addFirst(new MapPropertySource(DATABASE_PROPERTY_SOURCE, properties));
    }

    private static String firstNonBlank(String first, String second) {
        if (hasText(first)) {
            return first.trim();
        }
        if (hasText(second)) {
            return second.trim();
        }
        return null;
    }

    private static boolean hasText(String value) {
        return value != null && !value.isBlank();
    }
}
