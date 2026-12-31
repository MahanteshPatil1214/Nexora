package com.nexora.service;

import com.nexora.dto.AssignRequest;
import com.nexora.dto.CreateRequestRequest;
import com.nexora.dto.DuplicateRequestResponse;
import com.nexora.dto.HistoryEntryResponse;
import com.nexora.dto.PageResponse;
import com.nexora.dto.PriorityUpdateRequest;
import com.nexora.dto.RequestDetailResponse;
import com.nexora.dto.RequestSummaryResponse;
import com.nexora.dto.StatusUpdateRequest;
import com.nexora.entity.Category;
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
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class RequestService {

    private static final int MAX_PAGE_SIZE = 100;
    private static final int MAX_DUPLICATE_RESULTS = 5;
    private static final List<RequestStatus> ACTIVE_DUPLICATE_STATUSES = List.of(
            RequestStatus.OPEN,
            RequestStatus.ASSIGNED,
            RequestStatus.IN_PROGRESS,
            RequestStatus.REOPENED
    );

    private final RequestRepository requestRepository;
    private final CategoryRepository categoryRepository;
    private final UserRepository userRepository;
    private final RequestHistoryRepository requestHistoryRepository;
    private final RequestNumberGenerator requestNumberGenerator;
    private final RequestAccess requestAccess;
    private final AuditService auditService;

    public RequestService(RequestRepository requestRepository,
                          CategoryRepository categoryRepository,
                          UserRepository userRepository,
                          RequestHistoryRepository requestHistoryRepository,
                          RequestNumberGenerator requestNumberGenerator,
                          RequestAccess requestAccess,
                          AuditService auditService) {
        this.requestRepository = requestRepository;
        this.categoryRepository = categoryRepository;
        this.userRepository = userRepository;
        this.requestHistoryRepository = requestHistoryRepository;
        this.requestNumberGenerator = requestNumberGenerator;
        this.requestAccess = requestAccess;
        this.auditService = auditService;
    }

    @Transactional
    public RequestDetailResponse create(CreateRequestRequest request, AppUserPrincipal principal) {
        User creator = userRepository.findById(principal.getId())
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));
        Category category = categoryRepository.findById(request.categoryId())
                .orElseThrow(() -> new ResourceNotFoundException("Category not found: " + request.categoryId()));

        Request entity = new Request();
        entity.setRequestNo(requestNumberGenerator.temporary());
        entity.setTitle(request.title().trim());
        entity.setDescription(request.description().trim());
        entity.setLocation(request.location().trim());
        entity.setCategory(category);
        entity.setPriority(request.priority());
        entity.setStatus(RequestStatus.OPEN);
        entity.setCreatedBy(creator);

        // Insert first to obtain the generated id, then replace the temporary
        // number with the readable NXR-<1000 + id> form before the commit.
        Request saved = requestRepository.saveAndFlush(entity);
        saved.setRequestNo(requestNumberGenerator.format(saved.getId()));

        requestHistoryRepository.save(new RequestHistory(saved, creator, null, RequestStatus.OPEN, "Request created"));
        auditService.record(principal.getId(), principal.getUsername(), AuditActions.REQUEST_CREATED,
                "REQUEST", saved.getId(), "Created request " + saved.getRequestNo());
        return RequestDetailResponse.from(saved);
    }

    @Transactional(readOnly = true)
    public RequestDetailResponse getById(Long id, AppUserPrincipal principal) {
        Request request = requestRepository.findDetailedById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Request not found: " + id));
        requestAccess.checkCanView(request, principal);
        return RequestDetailResponse.from(request);
    }

    @Transactional(readOnly = true)
    public PageResponse<RequestSummaryResponse> list(RequestStatus status, Priority priority, String q,
                                                    int page, int size, AppUserPrincipal principal) {
        if (page < 0) {
            throw new BadRequestException("page must be 0 or greater");
        }
        if (size < 1 || size > MAX_PAGE_SIZE) {
            throw new BadRequestException("size must be between 1 and " + MAX_PAGE_SIZE);
        }

        List<Specification<Request>> specs = new ArrayList<>();
        // Only rows the caller is allowed to see: all for admin, assigned for
        // technicians, own requests for requesters.
        specs.add(requestAccess.visibilitySpec(principal));
        if (status != null) {
            specs.add((root, query, cb) -> cb.equal(root.get("status"), status));
        }
        if (priority != null) {
            specs.add((root, query, cb) -> cb.equal(root.get("priority"), priority));
        }
        if (q != null && !q.isBlank()) {
            String pattern = "%" + escapeLike(q.trim().toLowerCase(Locale.ROOT)) + "%";
            specs.add((root, query, cb) -> cb.or(
                    cb.like(cb.lower(root.get("title")), pattern, '\\'),
                    cb.like(cb.lower(root.get("requestNo")), pattern, '\\')));
        }

        Pageable pageable = PageRequest.of(page, size,
                Sort.by(Sort.Direction.DESC, "createdAt").and(Sort.by(Sort.Direction.DESC, "id")));
        Page<Request> result = requestRepository.findAll(Specification.allOf(specs), pageable);
        return PageResponse.from(result, RequestSummaryResponse::from);
    }

    /**
     * Finds active (not resolved/closed/cancelled/rejected) requests with the
     * same category and a case-insensitive matching location, so the student
     * form can warn about a likely duplicate before submitting.
     */
    @Transactional(readOnly = true)
    public List<DuplicateRequestResponse> findSimilarActive(Long categoryId, String location,
                                                            AppUserPrincipal principal) {
        if (principal.getRole() != Role.REQUESTER) {
            throw new AccessDeniedException("Only students can check for duplicate requests");
        }
        if (categoryId == null || location == null || location.isBlank()) {
            return List.of();
        }
        String normalizedLocation = location.trim().toLowerCase(Locale.ROOT);
        Pageable limit = PageRequest.of(0, MAX_DUPLICATE_RESULTS);
        return requestRepository.findSimilarActive(
                        categoryId, normalizedLocation, ACTIVE_DUPLICATE_STATUSES, limit)
                .stream()
                .map(DuplicateRequestResponse::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<HistoryEntryResponse> getHistory(Long id, AppUserPrincipal principal) {
        Request request = requestRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Request not found: " + id));
        requestAccess.checkCanView(request, principal);
        return requestHistoryRepository.findByRequestIdOrderByChangedAtAscIdAsc(id).stream()
                .map(HistoryEntryResponse::from)
                .toList();
    }

    /**
     * Admin assigns a technician. OPEN/REOPENED requests move to ASSIGNED;
     * requests that are already ASSIGNED or IN_PROGRESS can be reassigned.
     */
    @Transactional
    public RequestDetailResponse assign(Long id, AssignRequest request, AppUserPrincipal principal) {
        if (principal.getRole() != Role.ADMIN) {
            throw new AccessDeniedException("Only admins can assign requests");
        }
        Request entity = requestRepository.findDetailedById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Request not found: " + id));
        User technician = userRepository.findById(request.technicianId())
                .orElseThrow(() -> new ResourceNotFoundException("Technician not found: " + request.technicianId()));
        if (technician.getRole() != Role.TECHNICIAN || !Boolean.TRUE.equals(technician.getActive())) {
            throw new BadRequestException("Selected user is not an active technician");
        }

        RequestStatus current = entity.getStatus();
        if (current != RequestStatus.OPEN && current != RequestStatus.REOPENED
                && current != RequestStatus.ASSIGNED && current != RequestStatus.IN_PROGRESS) {
            throw new BadRequestException("Cannot assign a request in status " + current);
        }
        User previous = entity.getAssignedTo();
        boolean sameTechnician = previous != null && previous.getId().equals(technician.getId())
                && (current == RequestStatus.ASSIGNED || current == RequestStatus.IN_PROGRESS);
        if (sameTechnician) {
            return RequestDetailResponse.from(entity);
        }

        String note;
        if (RequestWorkflow.isAllowed(current, RequestStatus.ASSIGNED)) {
            note = "Assigned to " + technician.getName();
            entity.setStatus(RequestStatus.ASSIGNED);
            entity.setResolvedAt(null);
            entity.setClosedAt(null);
        } else {
            note = previous == null
                    ? "Assigned to " + technician.getName()
                    : "Reassigned from " + previous.getName() + " to " + technician.getName();
        }
        entity.setAssignedTo(technician);
        entity.setUpdatedAt(LocalDateTime.now());
        Request saved = requestRepository.save(entity);
        saveHistory(saved, principal, current, saved.getStatus(), note);
        auditService.record(principal.getId(), principal.getUsername(), AuditActions.REQUEST_ASSIGNED,
                "REQUEST", saved.getId(), "Request " + saved.getRequestNo() + ": " + note);
        return RequestDetailResponse.from(saved);
    }

    @Transactional
    public RequestDetailResponse updatePriority(Long id, PriorityUpdateRequest request, AppUserPrincipal principal) {
        if (principal.getRole() != Role.ADMIN) {
            throw new AccessDeniedException("Only admins can change request priority");
        }
        Request entity = requestRepository.findDetailedById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Request not found: " + id));
        if (entity.getPriority() != request.priority()) {
            Priority previousPriority = entity.getPriority();
            entity.setPriority(request.priority());
            entity.setUpdatedAt(LocalDateTime.now());
            requestRepository.save(entity);
            auditService.record(principal.getId(), principal.getUsername(), AuditActions.REQUEST_PRIORITY_CHANGED,
                    "REQUEST", entity.getId(), "Request " + entity.getRequestNo() + ": priority "
                            + previousPriority + " -> " + request.priority());
        }
        return RequestDetailResponse.from(entity);
    }

    /**
     * Changes the status of a request following the transition table in
     * {@link RequestWorkflow}. Assignment (-> ASSIGNED) is handled separately
     * because it also needs a technician.
     */
    @Transactional
    public RequestDetailResponse updateStatus(Long id, StatusUpdateRequest request, AppUserPrincipal principal) {
        Request entity = requestRepository.findDetailedById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Request not found: " + id));

        RequestStatus from = entity.getStatus();
        RequestStatus to = request.status();
        if (from == to) {
            throw new BadRequestException("Request is already in status " + to);
        }
        if (to == RequestStatus.ASSIGNED) {
            throw new BadRequestException("Requests are assigned through PATCH /api/requests/{id}/assign");
        }
        Role requiredRole = RequestWorkflow.requiredRole(from, to)
                .orElseThrow(() -> new BadRequestException("Invalid status transition from " + from + " to " + to));
        if (principal.getRole() != requiredRole) {
            throw new AccessDeniedException("You are not allowed to change status from " + from + " to " + to);
        }
        checkActorOwnership(entity, from, to, principal);

        String note = trimToNull(request.note());
        if (RequestWorkflow.requiresNote(to) && note == null) {
            throw new BadRequestException(RequestWorkflow.noteRequirementMessage(to));
        }

        LocalDateTime now = LocalDateTime.now();
        entity.setStatus(to);
        entity.setUpdatedAt(now);
        if (to == RequestStatus.RESOLVED) {
            entity.setResolutionNotes(note);
            entity.setResolvedAt(now);
        } else if (to == RequestStatus.CLOSED) {
            // Requester confirmed the fix.
            entity.setClosedAt(now);
        } else if (to == RequestStatus.REOPENED) {
            // Back to the technician for another attempt.
            entity.setResolvedAt(null);
            entity.setClosedAt(null);
        }
        Request saved = requestRepository.save(entity);
        saveHistory(saved, principal, from, to, note);
        auditService.record(principal.getId(), principal.getUsername(), AuditActions.REQUEST_STATUS_CHANGED,
                "REQUEST", saved.getId(), "Request " + saved.getRequestNo() + ": status " + from + " -> " + to);
        return RequestDetailResponse.from(saved);
    }

    /**
     * Beyond the role check: requester actions require ownership of the
     * request, technician actions require being the assigned technician.
     */
    private static void checkActorOwnership(Request entity, RequestStatus from, RequestStatus to,
                                            AppUserPrincipal principal) {
        boolean requesterAction = (from == RequestStatus.OPEN && to == RequestStatus.CANCELLED)
                || (from == RequestStatus.RESOLVED
                && (to == RequestStatus.CLOSED || to == RequestStatus.REOPENED));
        if (requesterAction) {
            if (entity.getCreatedBy() == null || !entity.getCreatedBy().getId().equals(principal.getId())) {
                throw new AccessDeniedException("Only the requester who created this request can perform this action");
            }
        }
        boolean technicianAction = (from == RequestStatus.ASSIGNED && to == RequestStatus.IN_PROGRESS)
                || (from == RequestStatus.IN_PROGRESS && to == RequestStatus.RESOLVED);
        if (technicianAction) {
            if (entity.getAssignedTo() == null || !entity.getAssignedTo().getId().equals(principal.getId())) {
                throw new AccessDeniedException("Only the technician assigned to this request can perform this action");
            }
        }
    }

    private void saveHistory(Request request, AppUserPrincipal actor, RequestStatus oldStatus,
                             RequestStatus newStatus, String note) {
        User changedBy = userRepository.getReferenceById(actor.getId());
        requestHistoryRepository.save(new RequestHistory(request, changedBy, oldStatus, newStatus, note));
    }

    private static String trimToNull(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }

    private static String escapeLike(String value) {
        return value.replace("\\", "\\\\")
                .replace("%", "\\%")
                .replace("_", "\\_");
    }
}
