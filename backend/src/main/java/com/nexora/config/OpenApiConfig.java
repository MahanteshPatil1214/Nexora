package com.nexora.config;

import io.swagger.v3.oas.models.Components;
import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Info;
import io.swagger.v3.oas.models.security.SecurityRequirement;
import io.swagger.v3.oas.models.security.SecurityScheme;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class OpenApiConfig {

    public static final String BEARER_SCHEME = "bearerAuth";

    @Bean
    public OpenAPI nexoraOpenApi() {
        return new OpenAPI()
                .info(new Info()
                        .title("Nexora API")
                        .version("v1")
                        .description("""
                                Request management API for the Nexora platform.

                                Roles: REQUESTER (own requests), TECHNICIAN (assigned requests)
                                and ADMIN (everything, plus users, departments, categories and reports).
                                Authenticate with POST /api/auth/login and send the returned JWT as
                                `Authorization: Bearer <token>`.
                                """))
                .components(new Components()
                        .addSecuritySchemes(BEARER_SCHEME, new SecurityScheme()
                                .type(SecurityScheme.Type.HTTP)
                                .scheme("bearer")
                                .bearerFormat("JWT")))
                .addSecurityItem(new SecurityRequirement().addList(BEARER_SCHEME));
    }
}
