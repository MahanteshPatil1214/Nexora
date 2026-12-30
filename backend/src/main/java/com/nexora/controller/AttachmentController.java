package com.nexora.controller;

import com.nexora.dto.AttachmentResponse;
import com.nexora.security.CurrentUser;
import com.nexora.service.AttachmentService;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api/requests/{requestId}/attachments")
public class AttachmentController {

    private final AttachmentService attachmentService;

    public AttachmentController(AttachmentService attachmentService) {
        this.attachmentService = attachmentService;
    }

    @GetMapping
    public List<AttachmentResponse> list(@PathVariable Long requestId, Authentication authentication) {
        return attachmentService.list(requestId, CurrentUser.require(authentication));
    }

    @PostMapping(consumes = "multipart/form-data")
    @ResponseStatus(HttpStatus.CREATED)
    public AttachmentResponse upload(@PathVariable Long requestId,
                                     @RequestParam(value = "file", required = false) MultipartFile file,
                                     Authentication authentication) {
        return attachmentService.upload(requestId, file, CurrentUser.require(authentication));
    }
}
