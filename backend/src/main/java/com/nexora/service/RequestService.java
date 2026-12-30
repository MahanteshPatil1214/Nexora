package com.nexora.service;

import com.nexora.dto.CreateRequestRequest;
import com.nexora.dto.PageResponse;
import com.nexora.dto.RequestDetailResponse;
import com.nexora.dto.RequestSummaryResponse;
import com.nexora.entity.Category;
import com.nexora.entity.Priority;
import com.nexora.entity.Request;
import com.nexora.entity.RequestHistory;
import com.nexora.entity.RequestStatus;
import com.nexora.entity.User;
import com.nexora.exception.BadRequestException;
import com.nexora.exception.ResourceNotFoundException;
import com.nexora.repository.CategoryRepository;
import com.nexora.repository.RequestHistoryRepository;
import com.nexora.repository.RequestRepository;
import com.nexora.repository.UserRepository;
import com.nexora.security.AppUserPrincipal;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class RequestService {

    private static final int MAX_PAGE_SIZE = 100;

    private final RequestRepository requestRepository;
    private final CategoryRepository categoryRepository;
    private final UserRepository userRepository;
    private final RequestHistoryRepository requestHistoryRepository;
    private final RequestNumberGenerator requestNumberGenerator;
    private final RequestAccess requestAccess;

    public RequestService(RequestRepository requestRepository,
                          CategoryRepository categoryRepository,
                          UserRepository userRepository,
                          RequestHistoryRepository requestHistoryRepository,
                          RequestNumberGenerator requestNumberGenerator,
                          RequestAccess requestAccess) {
        this.requestRepository = requestRepository;
        this.categoryRepository = categoryRepository;
        this.userRepository = userRepository;
        this.requestHistoryRepository = requestHistoryRepository;
        this.requestNumberGenerator = requestNumberGenerator;
        this.requestAccess = requestAccess;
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

    private static String escapeLike(String value) {
        return value.replace("\\", "\\\\")
                .replace("%", "\\%")
                .replace("_", "\\_");
    }
}
