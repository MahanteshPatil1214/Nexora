package com.nexora.controller;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.nexora.entity.Role;
import com.nexora.entity.User;
import com.nexora.exception.GlobalExceptionHandler;
import com.nexora.security.AppUserPrincipal;
import com.nexora.service.AttachmentService;
import com.nexora.service.CommentService;
import com.nexora.service.RequestService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.MediaType;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

/**
 * Changing the id in the URL must never let a requester read or change
 * someone else's request. Ownership is enforced in the service layer and
 * surfaced as a clean 403 response by the API.
 */
@ExtendWith(MockitoExtension.class)
class RequestOwnershipWebTest {

    @Mock
    private RequestService requestService;

    @Mock
    private CommentService commentService;

    @Mock
    private AttachmentService attachmentService;

    private MockMvc mockMvc;

    @BeforeEach
    void setUp() {
        mockMvc = MockMvcBuilders.standaloneSetup(
                        new RequestController(requestService),
                        new CommentController(commentService),
                        new AttachmentController(attachmentService),
                        new AttachmentFileController(attachmentService))
                .setControllerAdvice(new GlobalExceptionHandler())
                .build();
    }

    @Test
    void requesterCannotOpenSomeoneElsesRequestById() throws Exception {
        Authentication otherRequester = authentication(11L, Role.REQUESTER);
        when(requestService.getById(eq(42L), any(AppUserPrincipal.class)))
                .thenThrow(new AccessDeniedException("denied"));

        mockMvc.perform(get("/api/requests/42").principal(otherRequester))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.status").value(403))
                .andExpect(jsonPath("$.message").value("You do not have permission to perform this action"));
    }

    @Test
    void unassignedTechnicianCannotOpenRequestOrChangeStatus() throws Exception {
        Authentication technician = authentication(21L, Role.TECHNICIAN);
        when(requestService.getById(eq(42L), any(AppUserPrincipal.class)))
                .thenThrow(new AccessDeniedException("denied"));
        when(requestService.updateStatus(eq(42L), any(), any(AppUserPrincipal.class)))
                .thenThrow(new AccessDeniedException("denied"));

        mockMvc.perform(get("/api/requests/42").principal(technician))
                .andExpect(status().isForbidden());
        mockMvc.perform(patch("/api/requests/42/status")
                        .principal(technician)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\":\"IN_PROGRESS\",\"note\":null}"))
                .andExpect(status().isForbidden());
    }

    @Test
    void otherRequesterCannotReadOrPostCommentsOrAttachments() throws Exception {
        Authentication otherRequester = authentication(11L, Role.REQUESTER);
        when(commentService.listComments(eq(42L), any(AppUserPrincipal.class)))
                .thenThrow(new AccessDeniedException("denied"));
        when(commentService.addComment(eq(42L), any(), any(AppUserPrincipal.class)))
                .thenThrow(new AccessDeniedException("denied"));
        when(attachmentService.list(eq(42L), any(AppUserPrincipal.class)))
                .thenThrow(new AccessDeniedException("denied"));
        when(attachmentService.download(eq(9L), any(AppUserPrincipal.class)))
                .thenThrow(new AccessDeniedException("denied"));

        mockMvc.perform(get("/api/requests/42/comments").principal(otherRequester))
                .andExpect(status().isForbidden());
        mockMvc.perform(post("/api/requests/42/comments")
                        .principal(otherRequester)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"message\":\"Trying to comment\"}"))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/api/requests/42/attachments").principal(otherRequester))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/api/attachments/9").principal(otherRequester))
                .andExpect(status().isForbidden());
    }

    private static Authentication authentication(Long id, Role role) {
        User user = new User("User " + id, "user" + id + "@example.com", "hash", role);
        user.setId(id);
        user.setActive(true);
        AppUserPrincipal principal = new AppUserPrincipal(user);
        return UsernamePasswordAuthenticationToken.authenticated(principal, null, principal.getAuthorities());
    }
}
