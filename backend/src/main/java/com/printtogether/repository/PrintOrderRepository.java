package com.printtogether.repository;

import com.printtogether.entity.OrderStatus;
import com.printtogether.entity.PaymentStatus;
import com.printtogether.entity.PrintOrder;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

import java.util.List;
import java.util.Optional;

public interface PrintOrderRepository extends JpaRepository<PrintOrder, Long>, JpaSpecificationExecutor<PrintOrder> {
    Optional<PrintOrder> findByOrderCode(String orderCode);
    Optional<PrintOrder> findByOrderCodeAndCustomerId(String orderCode, Long customerId);
    List<PrintOrder> findByCustomerIdOrderByCreatedAtDesc(Long customerId);
    List<PrintOrder> findByOrderStatusOrderByCreatedAtDesc(OrderStatus orderStatus);
    List<PrintOrder> findByPaymentStatusOrderByCreatedAtDesc(PaymentStatus paymentStatus);
    List<PrintOrder> findAllByOrderByCreatedAtDesc();
    long countByOrderStatus(OrderStatus orderStatus);

    @Override
    @EntityGraph(attributePaths = "customer")
    Page<PrintOrder> findAll(Specification<PrintOrder> spec, Pageable pageable);
}
