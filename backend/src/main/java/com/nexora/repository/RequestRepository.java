package com.nexora.repository;

import com.nexora.entity.Request;
import com.nexora.entity.RequestStatus;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface RequestRepository extends JpaRepository<Request, Long>, JpaSpecificationExecutor<Request> {

    Optional<Request> findByRequestNo(String requestNo);

    @EntityGraph(attributePaths = {"category", "category.department", "createdBy", "assignedTo"})
    @Query("select r from Request r where r.id = :id")
    Optional<Request> findDetailedById(@Param("id") Long id);

    @Override
    @EntityGraph(attributePaths = {"category", "createdBy", "assignedTo"})
    Page<Request> findAll(Specification<Request> spec, Pageable pageable);

    @Query("select r.status, count(r) from Request r group by r.status")
    List<Object[]> countByStatus();

    @Query("select r.status, count(r) from Request r where r.createdBy.id = :userId group by r.status")
    List<Object[]> countByStatusForCreator(@Param("userId") Long userId);

    @Query("select r.status, count(r) from Request r where r.assignedTo.id = :userId group by r.status")
    List<Object[]> countByStatusForAssignee(@Param("userId") Long userId);

    @Query("select r.priority, count(r) from Request r group by r.priority")
    List<Object[]> countByPriority();

    @Query("select r.category.id, r.category.name, r.category.department.name, count(r) "
            + "from Request r group by r.category.id, r.category.name, r.category.department.name "
            + "order by count(r) desc, r.category.name asc")
    List<Object[]> countByCategory();

    @Query("select r.assignedTo.id, r.status, count(r) from Request r "
            + "where r.assignedTo is not null group by r.assignedTo.id, r.status")
    List<Object[]> countByTechnicianAndStatus();

    @Query("select r from Request r "
            + "where r.category.id = :categoryId "
            + "and lower(trim(r.location)) = :location "
            + "and r.status in :statuses "
            + "order by r.createdAt desc, r.id desc")
    List<Request> findSimilarActive(@Param("categoryId") Long categoryId,
                                    @Param("location") String location,
                                    @Param("statuses") Collection<RequestStatus> statuses,
                                    Pageable pageable);

    @Query("select r.category.id, r.category.name, r.category.department.name, r.location, count(r) "
            + "from Request r group by r.category.id, r.category.name, r.category.department.name, r.location "
            + "having count(r) >= :minCount order by count(r) desc, r.category.name asc, r.location asc")
    List<Object[]> findRecurringIssues(@Param("minCount") long minCount);

    /**
     * Assigns the readable request number without touching updated_at or
     * triggering the entity's @PreUpdate callback. Used by the demo data
     * seeder so seeded requests keep their historical updated timestamps.
     */
    @Modifying
    @Query(value = "update requests set request_no = :requestNo where id = :id", nativeQuery = true)
    int updateRequestNo(@Param("id") Long id, @Param("requestNo") String requestNo);
}
