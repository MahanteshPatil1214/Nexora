package com.nexora.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.nexora.dto.AssignRequest;
import com.nexora.dto.HistoryEntryResponse;
import com.nexora.dto.PriorityUpdateRequest;
import com.nexora.dto.RequestDetailResponse;
import com.nexora.dto.StatusUpdateRequest;
import com.nexora.entity.Category;
import com.nexora.entity.Department;
import com.nexora.entity.Priority;
import com.nexora.entity.Request;
import com.nexora.entity.RequestHistory;
import com.nexora.entity.RequestStatus;
import com.nexora.entity.Role;
import com.nexora.entity.User;
import com.nexora.repository.CategoryRepository;
import com.nexora.repository.RequestHistoryRepository;
import com.nexora.repository.RequestRepository;
import com.nexora.repository.UserRepository;
import com.nexora.security.AppUserPrincipal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

/**
 * Allowed transitions, actor rules, notes and history through RequestService.
 * Every test starts from a fresh request fixture so no state leaks between cases.
 */
@ExtendWith(MockitoExtension.class)
class RequestWorkflowServiceTest {

    @Mock
    private RequestRepository requestRepository;

    @Mock
    private CategoryRepository categoryRepository;

    @Mock
    private UserRepository userRepository;

    @Mock
    private RequestHistoryRepository requestHistoryRepository;

    private RequestService requestService;

    private final User admin = user(1L, "Admin", Role.ADMIN);
    private final User requester = user(10L, "Asha", Role.REQUESTER);
    private final User otherRequester = user(11L, "Bina", Role.REQUESTER);
    private final User technician = user(20L, "Ravi", Role.TECHNICIAN);
    private final User otherTechnician = user(21L, "Old Tech", Role.TECHNICIAN);

    @BeforeEach
    void setUp() {
        requestService = new RequestService(
                requestRepository,
                categoryRepository,
                userRepository,
                requestHistoryRepository,
                new RequestNumberGenerator(),
                new RequestAccess()
        );
    }

    // ------------------------------------------------------------
    // Allowed transitions
    // ------------------------------------------------------------

    @Test
    void assign_fromOpen_movesToAssignedAndRecordsHistory() {
        Request request = request(RequestStatus.OPEN, requester, null);
        stubRequest(request);
        when(userRepository.findById(20L)).thenReturn(Optional.of(technician));
        when(userRepository.getReferenceById(1L)).thenReturn(admin);
        stubSave();

        RequestDetailResponse response = requestService.assign(24L, new AssignRequest(20L), principal(admin));

        assertThat(response.status()).isEqualTo(RequestStatus.ASSIGNED);
        assertThat(response.assignedTo()).isNotNull();
        assertThat(response.assignedTo().id()).isEqualTo(20L);
        assertThat(response.assignedTo().name()).isEqualTo("Ravi");
        assertThat(response.resolvedAt()).isNull();
        assertThat(response.closedAt()).isNull();
        assertThat(request.getAssignedTo()).isSameAs(technician);
        assertThat(request.getUpdatedAt()).isAfter(request.getCreatedAt());

        RequestHistory history = captureHistory();
        assertThat(history.getRequest()).isSameAs(request);
        assertThat(history.getChangedBy()).isSameAs(admin);
        assertThat(history.getOldStatus()).isEqualTo(RequestStatus.OPEN);
        assertThat(history.getNewStatus()).isEqualTo(RequestStatus.ASSIGNED);
        assertThat(history.getNote()).isEqualTo("Assigned to Ravi");
    }

    @Test
    void assign_fromReopened_movesToAssigned() {
        Request request = request(RequestStatus.REOPENED, requester, null);
        stubRequest(request);
        when(userRepository.findById(20L)).thenReturn(Optional.of(technician));
        when(userRepository.getReferenceById(1L)).thenReturn(admin);
        stubSave();

        RequestDetailResponse response = requestService.assign(24L, new AssignRequest(20L), principal(admin));

        assertThat(response.status()).isEqualTo(RequestStatus.ASSIGNED);
        assertThat(response.assignedTo().id()).isEqualTo(20L);

        RequestHistory history = captureHistory();
        assertThat(history.getOldStatus()).isEqualTo(RequestStatus.REOPENED);
        assertThat(history.getNewStatus()).isEqualTo(RequestStatus.ASSIGNED);
    }

    @Test
    void assign_whileAssigned_reassignsTechnicianAndKeepsStatus() {
        Request request = request(RequestStatus.ASSIGNED, requester, otherTechnician);
        stubRequest(request);
        when(userRepository.findById(20L)).thenReturn(Optional.of(technician));
        when(userRepository.getReferenceById(1L)).thenReturn(admin);
        stubSave();

        RequestDetailResponse response = requestService.assign(24L, new AssignRequest(20L), principal(admin));

        assertThat(response.status()).isEqualTo(RequestStatus.ASSIGNED);
        assertThat(response.assignedTo().id()).isEqualTo(20L);

        RequestHistory history = captureHistory();
        assertThat(history.getOldStatus()).isEqualTo(RequestStatus.ASSIGNED);
        assertThat(history.getNewStatus()).isEqualTo(RequestStatus.ASSIGNED);
        assertThat(history.getNote()).isEqualTo("Reassigned from Old Tech to Ravi");
    }

    @Test
    void assign_sameTechnician_isIdempotent() {
        Request request = request(RequestStatus.ASSIGNED, requester, technician);
        stubRequest(request);
        when(userRepository.findById(20L)).thenReturn(Optional.of(technician));

        RequestDetailResponse response = requestService.assign(24L, new AssignRequest(20L), principal(admin));

        assertThat(response.assignedTo().id()).isEqualTo(20L);
        assertThat(response.status()).isEqualTo(RequestStatus.ASSIGNED);
        verify(requestRepository, never()).save(any(Request.class));
        verify(requestHistoryRepository, never()).save(any(RequestHistory.class));
    }

    @Test
    void updateStatus_openToCancelled_byOwner() {
        Request request = request(RequestStatus.OPEN, requester, null);
        stubRequest(request);
        when(userRepository.getReferenceById(10L)).thenReturn(requester);
        stubSave();

        RequestDetailResponse response = requestService.updateStatus(24L,
                new StatusUpdateRequest(RequestStatus.CANCELLED, "No longer needed"), principal(requester));

        assertThat(response.status()).isEqualTo(RequestStatus.CANCELLED);
        assertThat(response.resolvedAt()).isNull();
        assertThat(response.closedAt()).isNull();

        RequestHistory history = captureHistory();
        assertThat(history.getOldStatus()).isEqualTo(RequestStatus.OPEN);
        assertThat(history.getNewStatus()).isEqualTo(RequestStatus.CANCELLED);
        assertThat(history.getNote()).isEqualTo("No longer needed");
        assertThat(history.getChangedBy()).isSameAs(requester);
    }

    @Test
    void updateStatus_openToRejected_byAdminWithReason() {
        Request request = request(RequestStatus.OPEN, requester, null);
        stubRequest(request);
        when(userRepository.getReferenceById(1L)).thenReturn(admin);
        stubSave();

        RequestDetailResponse response = requestService.updateStatus(24L,
                new StatusUpdateRequest(RequestStatus.REJECTED, "Duplicate of NXR-1000"), principal(admin));

        assertThat(response.status()).isEqualTo(RequestStatus.REJECTED);
        assertThat(response.closedAt()).isNull();

        RequestHistory history = captureHistory();
        assertThat(history.getOldStatus()).isEqualTo(RequestStatus.OPEN);
        assertThat(history.getNewStatus()).isEqualTo(RequestStatus.REJECTED);
        assertThat(history.getNote()).isEqualTo("Duplicate of NXR-1000");
        assertThat(history.getChangedBy()).isSameAs(admin);
    }

    @Test
    void updateStatus_assignedToInProgress_byAssignedTechnician() {
        Request request = request(RequestStatus.ASSIGNED, requester, technician);
        stubRequest(request);
        when(userRepository.getReferenceById(20L)).thenReturn(technician);
        stubSave();

        RequestDetailResponse response = requestService.updateStatus(24L,
                new StatusUpdateRequest(RequestStatus.IN_PROGRESS, "On my way"), principal(technician));

        assertThat(response.status()).isEqualTo(RequestStatus.IN_PROGRESS);
        assertThat(response.resolvedAt()).isNull();
        assertThat(response.closedAt()).isNull();

        RequestHistory history = captureHistory();
        assertThat(history.getOldStatus()).isEqualTo(RequestStatus.ASSIGNED);
        assertThat(history.getNewStatus()).isEqualTo(RequestStatus.IN_PROGRESS);
        assertThat(history.getNote()).isEqualTo("On my way");
        assertThat(history.getChangedBy()).isSameAs(technician);
    }

    @Test
    void updateStatus_inProgressToResolved_storesNotesAndResolvedAt() {
        Request request = request(RequestStatus.IN_PROGRESS, requester, technician);
        LocalDateTime oldUpdatedAt = request.getUpdatedAt();
        stubRequest(request);
        when(userRepository.getReferenceById(20L)).thenReturn(technician);
        stubSave();

        RequestDetailResponse response = requestService.updateStatus(24L,
                new StatusUpdateRequest(RequestStatus.RESOLVED, "  Replaced HDMI cable  "), principal(technician));

        assertThat(response.status()).isEqualTo(RequestStatus.RESOLVED);
        assertThat(response.resolutionNotes()).isEqualTo("Replaced HDMI cable");
        assertThat(response.resolvedAt()).isNotNull();
        assertThat(response.closedAt()).isNull();
        assertThat(response.updatedAt()).isAfter(oldUpdatedAt);

        RequestHistory history = captureHistory();
        assertThat(history.getOldStatus()).isEqualTo(RequestStatus.IN_PROGRESS);
        assertThat(history.getNewStatus()).isEqualTo(RequestStatus.RESOLVED);
        assertThat(history.getNote()).isEqualTo("Replaced HDMI cable");
        assertThat(history.getChangedBy()).isSameAs(technician);
    }

    @Test
    void updateStatus_resolvedToClosed_byRequesterSetsClosedAt() {
        Request request = request(RequestStatus.RESOLVED, requester, technician);
        LocalDateTime resolvedAt = LocalDateTime.now().minusMinutes(5);
        request.setResolvedAt(resolvedAt);
        request.setResolutionNotes("Replaced HDMI cable");
        stubRequest(request);
        when(userRepository.getReferenceById(10L)).thenReturn(requester);
        stubSave();

        RequestDetailResponse response = requestService.updateStatus(24L,
                new StatusUpdateRequest(RequestStatus.CLOSED, "Working now, thanks"), principal(requester));

        assertThat(response.status()).isEqualTo(RequestStatus.CLOSED);
        assertThat(response.closedAt()).isNotNull();
        assertThat(response.resolvedAt()).isEqualTo(resolvedAt);
        assertThat(response.resolutionNotes()).isEqualTo("Replaced HDMI cable");

        RequestHistory history = captureHistory();
        assertThat(history.getOldStatus()).isEqualTo(RequestStatus.RESOLVED);
        assertThat(history.getNewStatus()).isEqualTo(RequestStatus.CLOSED);
        assertThat(history.getNote()).isEqualTo("Working now, thanks");
        assertThat(history.getChangedBy()).isSameAs(requester);
    }

    @Test
    void updateStatus_resolvedToReopened_byRequesterClearsResolvedAtAndKeepsReason() {
        Request request = request(RequestStatus.RESOLVED, requester, technician);
        request.setResolvedAt(LocalDateTime.now().minusMinutes(5));
        request.setResolutionNotes("Replaced HDMI cable");
        stubRequest(request);
        when(userRepository.getReferenceById(10L)).thenReturn(requester);
        stubSave();

        RequestDetailResponse response = requestService.updateStatus(24L,
                new StatusUpdateRequest(RequestStatus.REOPENED, "  Still flickering  "), principal(requester));

        assertThat(response.status()).isEqualTo(RequestStatus.REOPENED);
        assertThat(response.resolvedAt()).isNull();
        assertThat(response.closedAt()).isNull();
        assertThat(response.resolutionNotes()).isEqualTo("Replaced HDMI cable");

        RequestHistory history = captureHistory();
        assertThat(history.getOldStatus()).isEqualTo(RequestStatus.RESOLVED);
        assertThat(history.getNewStatus()).isEqualTo(RequestStatus.REOPENED);
        assertThat(history.getNote()).isEqualTo("Still flickering");
        assertThat(history.getChangedBy()).isSameAs(requester);
    }

    @Test
    void updatePriority_adminChangesPriority() {
        Request request = request(RequestStatus.OPEN, requester, null);
        LocalDateTime oldUpdatedAt = request.getUpdatedAt();
        stubRequest(request);
        stubSave();

        RequestDetailResponse response = requestService.updatePriority(24L,
                new PriorityUpdateRequest(Priority.CRITICAL), principal(admin));

        assertThat(response.priority()).isEqualTo(Priority.CRITICAL);
        assertThat(request.getPriority()).isEqualTo(Priority.CRITICAL);
        assertThat(response.updatedAt()).isAfter(oldUpdatedAt);
        verify(requestRepository).save(request);
    }

    @Test
    void updatePriority_samePriorityDoesNotWrite() {
        Request request = request(RequestStatus.OPEN, requester, null);
        stubRequest(request);

        RequestDetailResponse response = requestService.updatePriority(24L,
                new PriorityUpdateRequest(Priority.MEDIUM), principal(admin));

        assertThat(response.priority()).isEqualTo(Priority.MEDIUM);
        verify(requestRepository, never()).save(any(Request.class));
    }

    @Test
    void getHistory_returnsEntriesForPermittedUser() {
        Request request = request(RequestStatus.OPEN, requester, null);
        when(requestRepository.findById(24L)).thenReturn(Optional.of(request));

        LocalDateTime created = LocalDateTime.now().minusHours(2);
        LocalDateTime assigned = LocalDateTime.now().minusHours(1);
        RequestHistory first = new RequestHistory(request, requester, null, RequestStatus.OPEN, "Request created");
        first.setId(1L);
        first.setChangedAt(created);
        RequestHistory second = new RequestHistory(request, admin, RequestStatus.OPEN, RequestStatus.ASSIGNED, "Assigned to Ravi");
        second.setId(2L);
        second.setChangedAt(assigned);
        when(requestHistoryRepository.findByRequestIdOrderByChangedAtAscIdAsc(24L))
                .thenReturn(List.of(first, second));

        List<HistoryEntryResponse> history = requestService.getHistory(24L, principal(requester));

        assertThat(history).hasSize(2);
        HistoryEntryResponse entry = history.get(0);
        assertThat(entry.id()).isEqualTo(1L);
        assertThat(entry.oldStatus()).isNull();
        assertThat(entry.newStatus()).isEqualTo(RequestStatus.OPEN);
        assertThat(entry.note()).isEqualTo("Request created");
        assertThat(entry.changedById()).isEqualTo(10L);
        assertThat(entry.changedByName()).isEqualTo("Asha");
        assertThat(entry.changedByRole()).isEqualTo(Role.REQUESTER);
        assertThat(entry.changedAt()).isEqualTo(created);

        HistoryEntryResponse secondEntry = history.get(1);
        assertThat(secondEntry.oldStatus()).isEqualTo(RequestStatus.OPEN);
        assertThat(secondEntry.newStatus()).isEqualTo(RequestStatus.ASSIGNED);
        assertThat(secondEntry.changedByRole()).isEqualTo(Role.ADMIN);
    }

    // ------------------------------------------------------------
    // Helpers
    // ------------------------------------------------------------

    private void stubRequest(Request request) {
        when(requestRepository.findDetailedById(24L)).thenReturn(Optional.of(request));
    }

    private void stubSave() {
        when(requestRepository.save(any(Request.class))).thenAnswer(invocation -> invocation.getArgument(0));
    }

    private RequestHistory captureHistory() {
        ArgumentCaptor<RequestHistory> captor = ArgumentCaptor.forClass(RequestHistory.class);
        verify(requestHistoryRepository).save(captor.capture());
        return captor.getValue();
    }

    private static Request request(RequestStatus status, User creator, User assignee) {
        Request request = new Request();
        request.setId(24L);
        request.setRequestNo("NXR-1024");
        request.setTitle("Projector not working");
        request.setDescription("No display after power on");
        request.setLocation("Computer Lab 2");
        request.setCategory(category());
        request.setPriority(Priority.MEDIUM);
        request.setStatus(status);
        request.setCreatedBy(creator);
        request.setAssignedTo(assignee);
        LocalDateTime past = LocalDateTime.now().minusHours(1);
        request.setCreatedAt(past);
        request.setUpdatedAt(past);
        return request;
    }

    private static Category category() {
        Department department = new Department("IT");
        department.setId(1L);
        Category category = new Category("Network", department);
        category.setId(3L);
        return category;
    }

    private static User user(Long id, String name, Role role) {
        User user = new User(name, "user" + id + "@example.com", "hash", role);
        user.setId(id);
        user.setActive(true);
        return user;
    }

    private static AppUserPrincipal principal(User user) {
        return new AppUserPrincipal(user);
    }
}
