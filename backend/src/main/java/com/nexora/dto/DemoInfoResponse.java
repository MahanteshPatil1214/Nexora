package com.nexora.dto;

import java.util.List;

public record DemoInfoResponse(
        boolean enabled,
        List<DemoAccountResponse> accounts
) {

    public static DemoInfoResponse disabled() {
        return new DemoInfoResponse(false, List.of());
    }
}
