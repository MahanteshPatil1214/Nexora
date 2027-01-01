package com.nexora.config;

import java.net.URI;
import java.util.Arrays;
import java.util.stream.Collectors;

/**
 * Converts a PostgreSQL connection URI (for example the pooled/unpooled
 * {@code DATABASE_URL} values pulled by the Neon CLI) into the pieces pgJDBC
 * and Spring Boot expect.
 *
 * <p>pgJDBC does not accept a {@code postgresql://} URI with embedded
 * credentials; the username and password must be passed separately and the URL
 * must use the {@code jdbc:postgresql://} form. pgJDBC also names the channel-binding
 * option {@code channelBinding} instead of Neon's {@code channel_binding}.
 */
record PostgresConnectionUrl(String jdbcUrl, String username, String password) {

    static PostgresConnectionUrl parse(String connectionUri) {
        if (connectionUri == null || connectionUri.isBlank()) {
            throw new IllegalArgumentException("Database connection URI must not be empty");
        }
        URI uri;
        try {
            uri = URI.create(connectionUri.trim());
        } catch (IllegalArgumentException ex) {
            throw new IllegalArgumentException("Invalid PostgreSQL connection URI", ex);
        }

        String scheme = uri.getScheme();
        if (!"postgresql".equalsIgnoreCase(scheme) && !"postgres".equalsIgnoreCase(scheme)) {
            throw new IllegalArgumentException("Expected a postgresql:// connection URI");
        }

        String rawAuthority = uri.getRawAuthority();
        if (rawAuthority == null || rawAuthority.isBlank()) {
            throw new IllegalArgumentException("PostgreSQL connection URI is missing a host");
        }
        int userInfoSeparator = rawAuthority.lastIndexOf('@');
        if (userInfoSeparator <= 0 || userInfoSeparator == rawAuthority.length() - 1) {
            throw new IllegalArgumentException("PostgreSQL connection URI is missing credentials");
        }

        String userInfo = uri.getUserInfo();
        if (userInfo == null || userInfo.isEmpty()) {
            throw new IllegalArgumentException("PostgreSQL connection URI is missing credentials");
        }
        String[] credentials = userInfo.split(":", 2);
        if (credentials.length != 2 || credentials[0].isEmpty()) {
            throw new IllegalArgumentException("PostgreSQL connection URI must include a user and password");
        }

        String hostAndPort = rawAuthority.substring(userInfoSeparator + 1);
        String path = uri.getRawPath() == null ? "" : uri.getRawPath();
        String query = normalizeQuery(uri.getRawQuery());

        StringBuilder jdbcUrl = new StringBuilder("jdbc:postgresql://")
                .append(hostAndPort)
                .append(path);
        if (!query.isEmpty()) {
            jdbcUrl.append('?').append(query);
        }
        return new PostgresConnectionUrl(jdbcUrl.toString(), credentials[0], credentials[1]);
    }

    private static String normalizeQuery(String rawQuery) {
        if (rawQuery == null || rawQuery.isEmpty()) {
            return "";
        }
        return Arrays.stream(rawQuery.split("&", -1))
                .map(parameter -> {
                    int equals = parameter.indexOf('=');
                    String name = equals >= 0 ? parameter.substring(0, equals) : parameter;
                    if ("channel_binding".equalsIgnoreCase(name)) {
                        return "channelBinding" + (equals >= 0 ? parameter.substring(equals) : "");
                    }
                    return parameter;
                })
                .collect(Collectors.joining("&"));
    }
}
