package com.nexora.controller;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.ArgumentMatchers.isNull;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.nexora.dto.DuplicateRequestResponse;
import com.nexora.dto.PageResponse;
import com.nexora.dto.RequestSummaryResponse;
import com.nexora.entity.Priority;
import com.nexora.entity.RequestStatus;
import com.nexora.entity.Role;
import com.nexora.entity.User;
import com.nexora.exception.GlobalExceptionHandler;
import com.nexora.security.AppUserPrincipal;
import com.nexora.service.RequestService;
import java.time.LocalDateTime;
import java.util.List;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

@ExtendWith(MockitoExtension.class)
class RequestControllerTest {

    @Mock
    private RequestService requestService;

    private MockMvc mockMvc;

    @BeforeEach
    void setUp() {
        mockMvc = MockMvcBuilders.standaloneSetup(new RequestController(requestService))
                .setControllerAdvice(new GlobalExceptionHandler())
                .build();
    }

    @Test
    void list_passesStatusAndPriorityFiltersToService() throws Exception {
        PageResponse<RequestSummaryResponse> page =
                new PageResponse<>(List.of(), 0, 10, 0, 0, true, true);
        when(requestService.list(eq(RequestStatus.OPEN), eq(Priority.HIGH), isNull(),
                eq(0), eq(10), any(AppUserPrincipal.class))).thenReturn(page);

        mockMvc.perform(get("/api/requests")
                        .param("status", "OPEN")
                        .param("priority", "HIGH")
                        .principal(authentication(10L, Role.ADMIN)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content").isArray())
                .andExpect(jsonPath("$.content").isEmpty())
                .andExpect(jsonPath("$.totalElements").value(0));

        ArgumentCaptor<AppUserPrincipal> principal = ArgumentCaptor.forClass(AppUserPrincipal.class);
        verify(requestService).list(eq(RequestStatus.OPEN), eq(Priority.HIGH), isNull(),
                eq(0), eq(10), principal.capture());
        org.assertj.core.api.Assertions.assertThat(principal.getValue().getId()).isEqualTo(10L);
        org.assertj.core.api.Assertions.assertThat(principal.getValue().getRole()).isEqualTo(Role.ADMIN);
    }

    @Test
    void list_withoutFiltersPassesNulls() throws Exception {
        when(requestService.list(isNull(), isNull(), isNull(), eq(0), eq(10), any(AppUserPrincipal.class)))
                .thenReturn(new PageResponse<>(List.of(), 0, 10, 0, 0, true, true));

        mockMvc.perform(get("/api/requests").principal(authentication(5L, Role.REQUESTER)))
                .andExpect(status().isOk());

        verify(requestService).list(isNull(), isNull(), isNull(), eq(0), eq(10), any(AppUserPrincipal.class));
    }

    @Test
    void list_passesSearchTermAlongsideFiltersAndPaging() throws Exception {
        when(requestService.list(eq(RequestStatus.IN_PROGRESS), eq(Priority.CRITICAL), eq("NXR-1024"),
                eq(2), eq(25), any(AppUserPrincipal.class)))
                .thenReturn(new PageResponse<>(List.of(), 2, 25, 0, 0, false, true));

        mockMvc.perform(get("/api/requests")
                        .param("status", "IN_PROGRESS")
                        .param("priority", "CRITICAL")
                        .param("q", "NXR-1024")
                        .param("page", "2")
                        .param("size", "25")
                        .principal(authentication(7L, Role.TECHNICIAN)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.page").value(2))
                .andExpect(jsonPath("$.size").value(25));

        verify(requestService).list(eq(RequestStatus.IN_PROGRESS), eq(Priority.CRITICAL), eq("NXR-1024"),
                eq(2), eq(25), any(AppUserPrincipal.class));
    }

    @Test
    void list_returns400ForUnknownStatusOrPriority() throws Exception {
        mockMvc.perform(get("/api/requests")
                        .param("status", "NOT_A_STATUS")
                        .principal(authentication(1L, Role.ADMIN)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400));

        mockMvc.perform(get("/api/requests")
                        .param("priority", "URGENT")
                        .principal(authentication(1L, Role.ADMIN)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400));

        verifyNoInteractions(requestService);
    }

    @Test
    void findDuplicates_passesCategoryAndLocationAndReturnsList() throws Exception {
        when(requestService.findSimilarActive(eq(3L), eq("Computer Lab 2"), any(AppUserPrincipal.class)))
                .thenReturn(List.of(new DuplicateRequestResponse(
                        24L, "NXR-1024", "Projector not working", RequestStatus.OPEN,
                        "Computer Lab 2", LocalDateTime.now())));

        mockMvc.perform(get("/api/requests/duplicates")
                        .param("categoryId", "3")
                        .param("location", "Computer Lab 2")
                        .principal(authentication(10L, Role.REQUESTER)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].id").value(24))
                .andExpect(jsonPath("$[0].requestNo").value("NXR-1024"))
                .andExpect(jsonPath("$[0].title").value("Projector not working"))
                .andExpect(jsonPath("$[0].description").doesNotExist());

        verify(requestService).findSimilarActive(eq(3L), eq("Computer Lab 2"), any(AppUserPrincipal.class));
    }

    private static Authentication authentication(Long id, Role role) {
        User user = new User("Test User", "user" + id + "@example.com", "hash", role);
        user.setId(id);
        user.setActive(true);
        AppUserPrincipal principal = new AppUserPrincipal(user);
        return UsernamePasswordAuthenticationToken.authenticated(principal, null, principal.getAuthorities());
    }
}
