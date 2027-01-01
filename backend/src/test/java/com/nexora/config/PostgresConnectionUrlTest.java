package com.nexora.config;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import org.junit.jupiter.api.Test;

class PostgresConnectionUrlTest {

    @Test
    void parsesPooledNeonUriAndRenamesChannelBinding() {
        PostgresConnectionUrl parsed = PostgresConnectionUrl.parse(
                "postgresql://neondb_owner:secret@ep-cool-breeze-boqzdk3t-pooler.c-11.us-east-2.aws.neon.tech/"
                        + "neondb?sslmode=require&channel_binding=require");

        assertThat(parsed.jdbcUrl()).isEqualTo(
                "jdbc:postgresql://ep-cool-breeze-boqzdk3t-pooler.c-11.us-east-2.aws.neon.tech/"
                        + "neondb?sslmode=require&channelBinding=require");
        assertThat(parsed.username()).isEqualTo("neondb_owner");
        assertThat(parsed.password()).isEqualTo("secret");
    }

    @Test
    void parsesDirectUriWithPortAndExtraParameters() {
        PostgresConnectionUrl parsed = PostgresConnectionUrl.parse(
                "postgres://app:pass@db.example.com:5432/nexora?sslmode=require&connect_timeout=10");

        assertThat(parsed.jdbcUrl()).isEqualTo(
                "jdbc:postgresql://db.example.com:5432/nexora?sslmode=require&connect_timeout=10");
        assertThat(parsed.username()).isEqualTo("app");
        assertThat(parsed.password()).isEqualTo("pass");
    }

    @Test
    void parsesUriWithoutQuery() {
        PostgresConnectionUrl parsed = PostgresConnectionUrl.parse(
                "postgresql://user:pass@db.example.com/nexora");

        assertThat(parsed.jdbcUrl()).isEqualTo("jdbc:postgresql://db.example.com/nexora");
        assertThat(parsed.username()).isEqualTo("user");
        assertThat(parsed.password()).isEqualTo("pass");
    }

    @Test
    void decodesPercentEncodedCredentials() {
        PostgresConnectionUrl parsed = PostgresConnectionUrl.parse(
                "postgresql://user%40college:p%3Ass%2Bword@db.example.com/nexora?sslmode=require");

        assertThat(parsed.username()).isEqualTo("user@college");
        assertThat(parsed.password()).isEqualTo("p:ss+word");
    }

    @Test
    void rejectsNonPostgresUri() {
        assertThatThrownBy(() -> PostgresConnectionUrl.parse("mysql://user:pass@db.example.com/nexora"))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("postgresql://");
    }

    @Test
    void rejectsMissingCredentials() {
        assertThatThrownBy(() -> PostgresConnectionUrl.parse("postgresql://db.example.com/nexora"))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("credentials");
        assertThatThrownBy(() -> PostgresConnectionUrl.parse("postgresql://user@db.example.com/nexora"))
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
