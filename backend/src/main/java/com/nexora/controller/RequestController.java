package com.nexora.controller;

import com.nexora.dto.AssignRequest;
import com.nexora.dto.CreateRequestRequest;
import com.nexora.dto.DuplicateRequestResponse;
import com.nexora.dto.HistoryEntryResponse;
import com.nexora.dto.PageResponse;
import com.nexora.dto.PriorityUpdateRequest;
import com.nexora.dto.RequestDetailResponse;
import com.nexora.dto.RequestSummaryResponse;
import com.nexora.dto.StatusUpdateRequest;
import com.nexora.entity.Priority;
import com.nexora.entity.RequestStatus;
import com.nexora.security.CurrentUser;
import com.nexora.service.RequestService;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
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

    @GetMapping
    public PageResponse<RequestSummaryResponse> list(
            @RequestParam(required = false) RequestStatus status,
            @RequestParam(required = false) Priority priority,
            @RequestParam(required = false) String q,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            Authentication authentication) {
        return requestService.list(status, priority, q, page, size, CurrentUser.require(authentication));
    }

    @GetMapping("/duplicates")
    public List<DuplicateRequestResponse> findDuplicates(@RequestParam Long categoryId,
                                                         @RequestParam String location,
                                                         Authentication authentication) {
        return requestService.findSimilarActive(categoryId, location, CurrentUser.require(authentication));
    }

    @GetMapping("/{id}")
    public RequestDetailResponse getById(@PathVariable Long id, Authentication authentication) {
        return requestService.getById(id, CurrentUser.require(authentication));
    }

    @GetMapping("/{id}/history")
    public List<HistoryEntryResponse> getHistory(@PathVariable Long id, Authentication authentication) {
        return requestService.getHistory(id, CurrentUser.require(authentication));
    }

    @PatchMapping("/{id}/assign")
    public RequestDetailResponse assign(@PathVariable Long id,
                                        @Valid @RequestBody AssignRequest request,
                                        Authentication authentication) {
        return requestService.assign(id, request, CurrentUser.require(authentication));
    }

    @PatchMapping("/{id}/priority")
    public RequestDetailResponse updatePriority(@PathVariable Long id,
                                                @Valid @RequestBody PriorityUpdateRequest request,
                                                Authentication authentication) {
        return requestService.updatePriority(id, request, CurrentUser.require(authentication));
    }

    @PatchMapping("/{id}/status")
    public RequestDetailResponse updateStatus(@PathVariable Long id,
                                              @Valid @RequestBody StatusUpdateRequest request,
                                              Authentication authentication) {
        return requestService.updateStatus(id, request, CurrentUser.require(authentication));
    }
}
