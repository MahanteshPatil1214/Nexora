package com.nexora.controller;

import com.nexora.dto.CreateRequestRequest;
import com.nexora.dto.RequestDetailResponse;
import com.nexora.security.CurrentUser;
import com.nexora.service.RequestService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/requests")
public class RequestController {

    private final RequestService requestService;

    public RequestController(RequestService requestService) {
        this.requestService = requestService;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public RequestDetailResponse create(@Valid @RequestBody CreateRequestRequest request,
                                        Authentication authentication) {
        return requestService.create(request, CurrentUser.require(authentication));
    }

    @GetMapping("/{id}")
    public RequestDetailResponse getById(@PathVariable Long id) {
        return requestService.getById(id);
    }
}
