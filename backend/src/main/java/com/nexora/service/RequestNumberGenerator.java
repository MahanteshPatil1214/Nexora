package com.nexora.service;

import java.util.UUID;
import org.springframework.stereotype.Component;

/**
 * Produces human-friendly request numbers such as NXR-1024.
 * The numeric part is derived from the database id, so numbers are unique.
 */
@Component
public class RequestNumberGenerator {

    private static final int OFFSET = 1000;
    private static final String PREFIX = "NXR-";

    /**
     * Placeholder used for the first insert, before the database id is known.
     * Fits the 20 character limit of requests.request_no.
     */
    public String temporary() {
        return "TMP-" + UUID.randomUUID().toString().replace("-", "").substring(0, 12);
    }

    public String format(long requestId) {
        return PREFIX + (OFFSET + requestId);
    }
}
