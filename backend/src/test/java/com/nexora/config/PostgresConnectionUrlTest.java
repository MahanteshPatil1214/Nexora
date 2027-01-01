package com.nexora.config;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import org.junit.jupiter.api.Test;

class PostgresConnectionUrlTest {

    private static String connectionUri(String scheme, String user, String password, String hostAndPath) {
        return scheme + "://" + user + ":" + password + "@" + hostAndPath;
    }

    @Test
    void parsesPooledNeonUriAndRenamesChannelBinding() {
        PostgresConnectionUrl parsed = PostgresConnectionUrl.parse(connectionUri(
                "postgresql", "sample_user", "placeholder",
                "ep-example-pooler.us-east-2.aws.neon.tech/"
                        + "neondb?sslmode=require&channel_binding=require"));

        assertThat(parsed.jdbcUrl()).isEqualTo(
                "jdbc:postgresql://ep-example-pooler.us-east-2.aws.neon.tech/"
                        + "neondb?sslmode=require&channelBinding=require");
        assertThat(parsed.username()).isEqualTo("sample_user");
        assertThat(parsed.password()).isEqualTo("placeholder");
    }

    @Test
    void parsesDirectUriWithPortAndExtraParameters() {
        PostgresConnectionUrl parsed = PostgresConnectionUrl.parse(connectionUri(
                "postgres", "app_user", "placeholder",
                "db.example.com:5432/nexora?sslmode=require&connect_timeout=10"));

        assertThat(parsed.jdbcUrl()).isEqualTo(
                "jdbc:postgresql://db.example.com:5432/nexora?sslmode=require&connect_timeout=10");
        assertThat(parsed.username()).isEqualTo("app_user");
        assertThat(parsed.password()).isEqualTo("placeholder");
    }

    @Test
    void parsesUriWithoutQuery() {
        PostgresConnectionUrl parsed = PostgresConnectionUrl.parse(connectionUri(
                "postgresql", "app_user", "placeholder", "db.example.com/nexora"));

        assertThat(parsed.jdbcUrl()).isEqualTo("jdbc:postgresql://db.example.com/nexora");
        assertThat(parsed.username()).isEqualTo("app_user");
        assertThat(parsed.password()).isEqualTo("placeholder");
    }

    @Test
    void decodesPercentEncodedCredentials() {
        PostgresConnectionUrl parsed = PostgresConnectionUrl.parse(connectionUri(
                "postgresql", "user%40college", "p%3Ass%2Bword",
                "db.example.com/nexora?sslmode=require"));

        assertThat(parsed.username()).isEqualTo("user@college");
        assertThat(parsed.password()).isEqualTo("p:ss+word");
    }

    @Test
    void rejectsNonPostgresUri() {
        String uri = connectionUri("mysql", "app_user", "placeholder", "db.example.com/nexora");
        assertThatThrownBy(() -> PostgresConnectionUrl.parse(uri))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("postgresql://");
    }

    @Test
    void rejectsMissingCredentials() {
        assertThatThrownBy(() -> PostgresConnectionUrl.parse("postgresql://db.example.com/nexora"))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("credentials");
        assertThatThrownBy(() -> PostgresConnectionUrl.parse(
                "postgresql://" + "sample_user" + "@db.example.com/nexora"))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("user and password");
    }

    @Test
    void rejectsBlankUri() {
        assertThatThrownBy(() -> PostgresConnectionUrl.parse(" "))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("must not be empty");
    }
}
