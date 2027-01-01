package com.nexora.controller;

import com.nexora.dto.AuthResponse;
import com.nexora.dto.DemoInfoResponse;
import com.nexora.dto.DemoLoginRequest;
import com.nexora.service.DemoAccountService;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * Public endpoints used by the sign-in pages to show one-click demo login
 * buttons. They return no accounts and issue no sessions unless demo mode is
 * enabled (DEMO_DATA_ENABLED=true).
 */
@RestController
@RequestMapping("/api/demo")
public class DemoController {

    private final DemoAccountService demoAccountService;

    public DemoController(DemoAccountService demoAccountService) {
        this.demoAccountService = demoAccountService;
    }

    @GetMapping("/accounts")
    public DemoInfoResponse accounts() {
        return demoAccountService.info();
    }

    @PostMapping("/login")
    public AuthResponse login(@Valid @RequestBody DemoLoginRequest request) {
        return demoAccountService.login(request.role());
    }
}
