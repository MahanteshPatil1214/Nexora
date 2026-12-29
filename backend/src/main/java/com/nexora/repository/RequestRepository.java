package com.nexora.repository;

import com.nexora.entity.Request;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface RequestRepository extends JpaRepository<Request, Long> {

    Optional<Request> findByRequestNo(String requestNo);
}
