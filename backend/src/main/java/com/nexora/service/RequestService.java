package com.nexora.service;

import com.nexora.dto.CreateRequestRequest;
import com.nexora.dto.RequestDetailResponse;
import com.nexora.entity.Category;
import com.nexora.entity.Request;
import com.nexora.entity.RequestHistory;
import com.nexora.entity.RequestStatus;
import com.nexora.entity.User;
import com.nexora.exception.ResourceNotFoundException;
import com.nexora.repository.CategoryRepository;
import com.nexora.repository.RequestHistoryRepository;
import com.nexora.repository.RequestRepository;
import com.nexora.repository.UserRepository;
import com.nexora.security.AppUserPrincipal;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class RequestService {

    private final RequestRepository requestRepository;
    private final CategoryRepository categoryRepository;
    private final UserRepository userRepository;
    private final RequestHistoryRepository requestHistoryRepository;
    private final RequestNumberGenerator requestNumberGenerator;

    public RequestService(RequestRepository requestRepository,
                          CategoryRepository categoryRepository,
                          UserRepository userRepository,
                          RequestHistoryRepository requestHistoryRepository,
                          RequestNumberGenerator requestNumberGenerator) {
        this.requestRepository = requestRepository;
        this.categoryRepository = categoryRepository;
        this.userRepository = userRepository;
        this.requestHistoryRepository = requestHistoryRepository;
        this.requestNumberGenerator = requestNumberGenerator;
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
    public RequestDetailResponse getById(Long id) {
        Request request = requestRepository.findDetailedById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Request not found: " + id));
        return RequestDetailResponse.from(request);
    }
}
