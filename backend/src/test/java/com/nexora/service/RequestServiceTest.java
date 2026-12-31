package com.nexora.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import com.nexora.dto.CreateRequestRequest;
import com.nexora.dto.DuplicateRequestResponse;
import com.nexora.dto.PageResponse;
import com.nexora.dto.RequestDetailResponse;
import com.nexora.dto.RequestSummaryResponse;
import com.nexora.entity.Category;
import com.nexora.entity.Department;
import com.nexora.entity.Priority;
import com.nexora.entity.Request;
import com.nexora.entity.RequestHistory;
import com.nexora.entity.RequestStatus;
import com.nexora.entity.Role;
import com.nexora.entity.User;
import com.nexora.exception.BadRequestException;
import com.nexora.exception.ResourceNotFoundException;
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
import org.mockito.ArgumentMatchers;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.security.access.AccessDeniedException;

@ExtendWith(MockitoExtension.class)
class RequestServiceTest {

    @Mock
    private RequestRepository requestRepository;

    @Mock
    private CategoryRepository categoryRepository;

    @Mock
    private UserRepository userRepository;

    @Mock
    private RequestHistoryRepository requestHistoryRepository;

    @Mock
    private AuditService auditService;

    private RequestService requestService;

    @BeforeEach
    void setUp() {
        requestService = new RequestService(
                requestRepository,
                categoryRepository,
                userRepository,
                requestHistoryRepository,
                new RequestNumberGenerator(),
                new RequestAccess(),
                auditService
        );
    }

    @Test
    void create_generatesReadableNumberSavesCreationHistoryAndStartsOpen() {
        User creator = user(10L, "Asha", Role.REQUESTER);
        Category category = category(3L, "Network");
        when(userRepository.findById(10L)).thenReturn(Optional.of(creator));
        when(categoryRepository.findById(3L)).thenReturn(Optional.of(category));
        when(requestRepository.saveAndFlush(any(Request.class))).thenAnswer(invocation -> {
            Request entity = invocation.getArgument(0);
            entity.setId(24L);
            return entity;
        });

        RequestDetailResponse response = requestService.create(
                new CreateRequestRequest("  Projector not working  ", "  No display after power on ",
                        3L, "  Computer Lab 2  ", Priority.HIGH),
                principal(10L, Role.REQUESTER));

        assertThat(response.id()).isEqualTo(24L);
        assertThat(response.requestNo()).isEqualTo("NXR-1024");
        assertThat(response.title()).isEqualTo("Projector not working");
        assertThat(response.description()).isEqualTo("No display after power on");
        assertThat(response.location()).isEqualTo("Computer Lab 2");
        assertThat(response.categoryId()).isEqualTo(3L);
        assertThat(response.categoryName()).isEqualTo("Network");
        assertThat(response.priority()).isEqualTo(Priority.HIGH);
        assertThat(response.status()).isEqualTo(RequestStatus.OPEN);
        assertThat(response.createdBy().id()).isEqualTo(10L);
        assertThat(response.assignedTo()).isNull();
        assertThat(response.resolutionNotes()).isNull();

        ArgumentCaptor<Request> requestCaptor = ArgumentCaptor.forClass(Request.class);
        verify(requestRepository).saveAndFlush(requestCaptor.capture());
        Request saved = requestCaptor.getValue();
        assertThat(saved.getRequestNo()).isEqualTo("NXR-1024");
        assertThat(saved.getStatus()).isEqualTo(RequestStatus.OPEN);
        assertThat(saved.getCreatedBy()).isSameAs(creator);
        assertThat(saved.getCategory()).isSameAs(category);
        assertThat(saved.getAssignedTo()).isNull();

        ArgumentCaptor<RequestHistory> historyCaptor = ArgumentCaptor.forClass(RequestHistory.class);
        verify(requestHistoryRepository).save(historyCaptor.capture());
        RequestHistory history = historyCaptor.getValue();
        assertThat(history.getRequest()).isSameAs(saved);
        assertThat(history.getChangedBy()).isSameAs(creator);
        assertThat(history.getOldStatus()).isNull();
        assertThat(history.getNewStatus()).isEqualTo(RequestStatus.OPEN);
        assertThat(history.getNote()).isEqualTo("Request created");
    }

    @Test
    void create_rejectsUnknownCategory() {
        when(userRepository.findById(10L)).thenReturn(Optional.of(user(10L, "Asha", Role.REQUESTER)));
        when(categoryRepository.findById(99L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> requestService.create(
                new CreateRequestRequest("Title", "Description", 99L, "Lab 2", Priority.LOW),
                principal(10L, Role.REQUESTER)))
                .isInstanceOf(ResourceNotFoundException.class)
                .hasMessageContaining("Category not found");

        verify(requestRepository, never()).saveAndFlush(any(Request.class));
        verifyNoInteractions(requestHistoryRepository);
    }

    @Test
    void getById_allowsOwnerAdminAndAssignedTechnicianOnly() {
        Request request = sampleRequest();
        when(requestRepository.findDetailedById(24L)).thenReturn(Optional.of(request));

        // Owner (requester 10) and any admin can read it.
        assertThat(requestService.getById(24L, principal(10L, Role.REQUESTER)).requestNo()).isEqualTo("NXR-1024");
        assertThat(requestService.getById(24L, principal(1L, Role.ADMIN)).id()).isEqualTo(24L);

        // Another requester cannot open it by guessing the id.
        assertThatThrownBy(() -> requestService.getById(24L, principal(11L, Role.REQUESTER)))
                .isInstanceOf(AccessDeniedException.class);

        // A technician who is not assigned cannot read it either.
        assertThatThrownBy(() -> requestService.getById(24L, principal(20L, Role.TECHNICIAN)))
                .isInstanceOf(AccessDeniedException.class);

        // Once assigned, the technician can read it.
        request.setAssignedTo(user(20L, "Ravi", Role.TECHNICIAN));
        assertThat(requestService.getById(24L, principal(20L, Role.TECHNICIAN)).id()).isEqualTo(24L);

        // Another technician still cannot.
        assertThatThrownBy(() -> requestService.getById(24L, principal(21L, Role.TECHNICIAN)))
                .isInstanceOf(AccessDeniedException.class);
    }

    @Test
    void getById_throwsNotFoundWhenMissing() {
        when(requestRepository.findDetailedById(404L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> requestService.getById(404L, principal(1L, Role.ADMIN)))
                .isInstanceOf(ResourceNotFoundException.class)
                .hasMessageContaining("Request not found");
    }

    @Test
    void list_rejectsInvalidPagingParameters() {
        AppUserPrincipal user = principal(10L, Role.REQUESTER);

        assertThatThrownBy(() -> requestService.list(null, null, null, -1, 10, user))
                .isInstanceOf(BadRequestException.class);
        assertThatThrownBy(() -> requestService.list(null, null, null, 0, 0, user))
                .isInstanceOf(BadRequestException.class);
        assertThatThrownBy(() -> requestService.list(null, null, null, 0, 101, user))
                .isInstanceOf(BadRequestException.class);

        verifyNoInteractions(requestRepository);
    }

    @Test
    void list_mapsEntitiesIntoPageResponse() {
        Request request = sampleRequest();
        when(requestRepository.findAll(
                ArgumentMatchers.<Specification<Request>>any(), any(Pageable.class)))
                .thenReturn(new PageImpl<>(List.of(request), PageRequest.of(0, 10), 1));

        PageResponse<RequestSummaryResponse> result = requestService.list(
                RequestStatus.OPEN, Priority.HIGH, "  nxr  ", 0, 10, principal(10L, Role.REQUESTER));

        assertThat(result.content()).hasSize(1);
        assertThat(result.page()).isZero();
        assertThat(result.size()).isEqualTo(10);
        assertThat(result.totalElements()).isEqualTo(1);
        assertThat(result.totalPages()).isEqualTo(1);
        assertThat(result.first()).isTrue();
        assertThat(result.last()).isTrue();

        RequestSummaryResponse item = result.content().get(0);
        assertThat(item.id()).isEqualTo(24L);
        assertThat(item.requestNo()).isEqualTo("NXR-1024");
        assertThat(item.title()).isEqualTo("Projector not working");
        assertThat(item.categoryName()).isEqualTo("Network");
        assertThat(item.priority()).isEqualTo(Priority.HIGH);
        assertThat(item.status()).isEqualTo(RequestStatus.OPEN);
        assertThat(item.createdById()).isEqualTo(10L);
        assertThat(item.createdByName()).isEqualTo("Asha");
        assertThat(item.assignedToId()).isNull();
        assertThat(item.assignedToName()).isNull();
    }

    @Test
    @SuppressWarnings({"unchecked", "rawtypes"})
    void list_searchMatchesTitleAndRequestNoWithEscapedWildcards() {
        when(requestRepository.findAll(
                ArgumentMatchers.<Specification<Request>>any(), any(Pageable.class)))
                .thenReturn(new PageImpl<>(List.of()));

        requestService.list(null, null, "  NXR_50%  ", 0, 10, principal(1L, Role.ADMIN));

        ArgumentCaptor<Specification<Request>> specCaptor = ArgumentCaptor.forClass(Specification.class);
        verify(requestRepository).findAll(specCaptor.capture(), any(Pageable.class));

        // Evaluate the captured specification against mocks to verify the LIKE
        // pattern is lower-cased, trimmed and escapes '%' and '_'.
        org.springframework.data.jpa.domain.Specification<Request> spec = specCaptor.getValue();
        jakarta.persistence.criteria.CriteriaBuilder cb =
                org.mockito.Mockito.mock(jakarta.persistence.criteria.CriteriaBuilder.class);
        jakarta.persistence.criteria.CriteriaQuery<Request> query =
                org.mockito.Mockito.mock(jakarta.persistence.criteria.CriteriaQuery.class);
        jakarta.persistence.criteria.Root<Request> root =
                org.mockito.Mockito.mock(jakarta.persistence.criteria.Root.class);
        jakarta.persistence.criteria.Path title = org.mockito.Mockito.mock(jakarta.persistence.criteria.Path.class);
        jakarta.persistence.criteria.Path requestNo = org.mockito.Mockito.mock(jakarta.persistence.criteria.Path.class);
        jakarta.persistence.criteria.Expression lowered =
                org.mockito.Mockito.mock(jakarta.persistence.criteria.Expression.class);
        jakarta.persistence.criteria.Predicate likePredicate =
                org.mockito.Mockito.mock(jakarta.persistence.criteria.Predicate.class);

        when(root.get("title")).thenReturn(title);
        when(root.get("requestNo")).thenReturn(requestNo);
        when(cb.conjunction()).thenReturn(likePredicate);
        when(cb.lower(title)).thenReturn(lowered);
        when(cb.lower(requestNo)).thenReturn(lowered);
        when(cb.like(ArgumentMatchers.<jakarta.persistence.criteria.Expression<String>>any(),
                ArgumentMatchers.anyString(), ArgumentMatchers.eq('\\'))).thenReturn(likePredicate);
        when(cb.or(ArgumentMatchers.any(jakarta.persistence.criteria.Predicate.class),
                ArgumentMatchers.any(jakarta.persistence.criteria.Predicate.class))).thenReturn(likePredicate);
        when(cb.and(ArgumentMatchers.any(jakarta.persistence.criteria.Predicate.class),
                ArgumentMatchers.any(jakarta.persistence.criteria.Predicate.class))).thenReturn(likePredicate);

        spec.toPredicate(root, query, cb);

        verify(cb, org.mockito.Mockito.times(2)).like(lowered, "%nxr\\_50\\%%", '\\');
        verify(cb).lower(title);
        verify(cb).lower(requestNo);
    }

    @Test
    @SuppressWarnings({"unchecked", "rawtypes"})
    void list_blankSearchDoesNotAddALikeFilter() {
        when(requestRepository.findAll(
                ArgumentMatchers.<Specification<Request>>any(), any(Pageable.class)))
                .thenReturn(new PageImpl<>(List.of()));

        requestService.list(null, null, "   ", 0, 10, principal(1L, Role.ADMIN));

        ArgumentCaptor<Specification<Request>> specCaptor = ArgumentCaptor.forClass(Specification.class);
        verify(requestRepository).findAll(specCaptor.capture(), any(Pageable.class));

        jakarta.persistence.criteria.CriteriaBuilder cb =
                org.mockito.Mockito.mock(jakarta.persistence.criteria.CriteriaBuilder.class);
        jakarta.persistence.criteria.CriteriaQuery<Request> query =
                org.mockito.Mockito.mock(jakarta.persistence.criteria.CriteriaQuery.class);
        jakarta.persistence.criteria.Root<Request> root =
                org.mockito.Mockito.mock(jakarta.persistence.criteria.Root.class);
        when(cb.conjunction()).thenReturn(org.mockito.Mockito.mock(jakarta.persistence.criteria.Predicate.class));

        specCaptor.getValue().toPredicate(root, query, cb);

        verify(cb, org.mockito.Mockito.never()).like(
                ArgumentMatchers.any(jakarta.persistence.criteria.Expression.class),
                ArgumentMatchers.anyString());
        verify(cb, org.mockito.Mockito.never()).like(
                ArgumentMatchers.any(jakarta.persistence.criteria.Expression.class),
                ArgumentMatchers.anyString(), ArgumentMatchers.anyChar());
    }

    @Test
    void findSimilarActive_normalizesLocationAndReturnsOnlyMinimalFields() {
        Request existing = sampleRequest();
        when(requestRepository.findSimilarActive(
                ArgumentMatchers.eq(3L),
                ArgumentMatchers.eq("computer lab 2"),
                ArgumentMatchers.eq(List.of(RequestStatus.OPEN, RequestStatus.ASSIGNED,
                        RequestStatus.IN_PROGRESS, RequestStatus.REOPENED)),
                any(Pageable.class)))
                .thenReturn(List.of(existing));

        List<DuplicateRequestResponse> result = requestService.findSimilarActive(
                3L, "  Computer Lab 2  ", principal(10L, Role.REQUESTER));

        assertThat(result).hasSize(1);
        DuplicateRequestResponse duplicate = result.get(0);
        assertThat(duplicate.id()).isEqualTo(24L);
        assertThat(duplicate.requestNo()).isEqualTo("NXR-1024");
        assertThat(duplicate.title()).isEqualTo("Projector not working");
        assertThat(duplicate.status()).isEqualTo(RequestStatus.OPEN);
        assertThat(duplicate.location()).isEqualTo("Computer Lab 2");
        assertThat(duplicate.createdAt()).isNotNull();
    }

    @Test
    void findSimilarActive_returnsEmptyForBlankLocationWithoutQuerying() {
        assertThat(requestService.findSimilarActive(
                3L, "   ", principal(10L, Role.REQUESTER))).isEmpty();

        verifyNoInteractions(requestRepository);
    }

    @Test
    void findSimilarActive_rejectsNonRequesterRoles() {
        assertThatThrownBy(() -> requestService.findSimilarActive(
                3L, "Computer Lab 2", principal(1L, Role.TECHNICIAN)))
                .isInstanceOf(AccessDeniedException.class);

        verifyNoInteractions(requestRepository);
    }

    private static Request sampleRequest() {
        User creator = user(10L, "Asha", Role.REQUESTER);
        Request request = new Request();
        request.setId(24L);
        request.setRequestNo("NXR-1024");
        request.setTitle("Projector not working");
        request.setDescription("No display after power on");
        request.setLocation("Computer Lab 2");
        request.setCategory(category(3L, "Network"));
        request.setPriority(Priority.HIGH);
        request.setStatus(RequestStatus.OPEN);
        request.setCreatedBy(creator);
        request.setCreatedAt(LocalDateTime.now());
        request.setUpdatedAt(LocalDateTime.now());
        return request;
    }

    private static Category category(Long id, String name) {
        Department department = new Department("IT");
        department.setId(1L);
        Category category = new Category(name, department);
        category.setId(id);
        return category;
    }

    private static User user(Long id, String name, Role role) {
        User user = new User(name, "user" + id + "@example.com", "hash", role);
        user.setId(id);
        user.setActive(true);
        return user;
    }

    private static AppUserPrincipal principal(Long id, Role role) {
        return new AppUserPrincipal(user(id, "User " + id, role));
    }
}
