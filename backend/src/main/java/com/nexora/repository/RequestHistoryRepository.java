package com.nexora.repository;

import com.nexora.entity.RequestHistory;
import java.util.List;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

public interface RequestHistoryRepository extends JpaRepository<RequestHistory, Long> {

    @EntityGraph(attributePaths = "changedBy")
    List<RequestHistory> findByRequestIdOrderByChangedAtAscIdAsc(Long requestId);
}
