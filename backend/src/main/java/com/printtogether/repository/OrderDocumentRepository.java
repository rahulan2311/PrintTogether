package com.printtogether.repository;

import com.printtogether.entity.OrderDocument;
import com.printtogether.entity.OrderStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.Instant;
import java.util.Collection;
import java.util.List;

public interface OrderDocumentRepository extends JpaRepository<OrderDocument, Long> {
    List<OrderDocument> findByOrderIdOrderByIdAsc(Long orderId);

    @Query("""
            SELECT d FROM OrderDocument d
            JOIN FETCH d.order o
            WHERE d.deletedAt IS NULL
              AND o.orderStatus IN :statuses
              AND o.updatedAt < :cutoff
            """)
    List<OrderDocument> findEligibleForRetention(
            @Param("statuses") Collection<OrderStatus> statuses,
            @Param("cutoff") Instant cutoff
    );

    boolean existsByStorageKeyAndDeletedAtIsNull(String storageKey);

    @Query("SELECT d.storageKey FROM OrderDocument d WHERE d.deletedAt IS NULL")
    List<String> findAllActiveStorageKeys();
}
