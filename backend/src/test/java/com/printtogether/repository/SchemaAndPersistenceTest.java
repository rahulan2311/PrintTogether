package com.printtogether.repository;

import com.printtogether.entity.BusinessSettings;
import com.printtogether.entity.ColorMode;
import com.printtogether.entity.OrderDocument;
import com.printtogether.entity.OrderStatus;
import com.printtogether.entity.OrderStatusHistory;
import com.printtogether.entity.PageSelection;
import com.printtogether.entity.Payment;
import com.printtogether.entity.PaymentStatus;
import com.printtogether.entity.PrintOrder;
import com.printtogether.entity.PrintSides;
import com.printtogether.entity.User;
import com.printtogether.entity.UserRole;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

@SpringBootTest
@ActiveProfiles("test")
@Transactional
class SchemaAndPersistenceTest {

    @Autowired
    private BusinessSettingsRepository settingsRepository;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private PrintOrderRepository orderRepository;

    @Autowired
    private OrderDocumentRepository documentRepository;

    @Autowired
    private PaymentRepository paymentRepository;

    @Autowired
    private OrderStatusHistoryRepository historyRepository;

    @Test
    void seededBusinessSettingsExistWithExpectedDefaults() {
        BusinessSettings settings = settingsRepository.findById(BusinessSettings.SINGLETON_ID)
                .orElseThrow();

        assertEquals("PrintTogether", settings.getBusinessName());
        assertEquals("Home pickup available in Tambaram West.", settings.getPublicPickupArea());
        assertEquals(0, new BigDecimal("3.00").compareTo(settings.getBwRatePerSide()));
        assertEquals(0, new BigDecimal("10.00").compareTo(settings.getColorRatePerSide()));
        assertEquals(0, new BigDecimal("10.00").compareTo(settings.getMinimumOrderAmount()));
        assertTrue(settings.isAcceptingOrders());
    }

    @Test
    void persistsFullOrderGraphAndEnforcesPickupPrivacyGuard() {
        User customer = new User();
        customer.setRole(UserRole.CUSTOMER);
        customer.setFullName("Test Customer");
        customer.setMobile("+919845000001");
        customer = userRepository.save(customer);
        assertNotNull(customer.getId());

        PrintOrder order = new PrintOrder();
        order.setOrderCode("PT-TEST-0001");
        order.setCustomer(customer);
        order.setOrderStatus(OrderStatus.AWAITING_PAYMENT);
        order.setPaymentStatus(PaymentStatus.PENDING);
        order.setColorMode(ColorMode.BW);
        order.setPageSelection(PageSelection.ALL);
        order.setCopies(2);
        order.setPrintSides(PrintSides.DOUBLE);
        order.setDocumentCount(1);
        order.setTotalSourcePages(5);
        order.setSelectedPagesTotal(5);
        order.setPrintedSides(10);
        order.setEstimatedSheets(6);
        order.setRatePerSide(new BigDecimal("3.00"));
        order.setSubtotal(new BigDecimal("30.00"));
        order.setMinimumOrderAdjustment(BigDecimal.ZERO);
        order.setFinalTotal(new BigDecimal("30.00"));
        order = orderRepository.save(order);

        assertFalse(order.canRevealPickupDetails());

        OrderDocument doc = new OrderDocument();
        doc.setOrder(order);
        doc.setOriginalFilename("notes.pdf");
        doc.setStorageKey("orders/PT-TEST-0001/notes.pdf");
        doc.setContentType("application/pdf");
        doc.setSizeBytes(120_000L);
        doc.setPageCount(5);
        documentRepository.save(doc);

        Payment payment = new Payment();
        payment.setOrder(order);
        payment.setProvider("RAZORPAY");
        payment.setStatus(PaymentStatus.VERIFIED);
        payment.setPaymentMethod("UPI");
        payment.setAmount(new BigDecimal("30.00"));
        paymentRepository.save(payment);

        OrderStatusHistory history = new OrderStatusHistory();
        history.setOrder(order);
        history.setFromStatus(OrderStatus.AWAITING_PAYMENT);
        history.setToStatus(OrderStatus.PAID);
        history.setNote("Payment verified in test");
        history.setActorRole("SYSTEM");
        history.setActorUser(customer);
        historyRepository.save(history);

        order.setPaymentStatus(PaymentStatus.VERIFIED);
        order.setOrderStatus(OrderStatus.PAID);
        order = orderRepository.save(order);

        assertTrue(order.canRevealPickupDetails());
        assertEquals(1, documentRepository.findByOrderIdOrderByIdAsc(order.getId()).size());
        assertEquals(1, paymentRepository.findByOrderIdOrderByCreatedAtDesc(order.getId()).size());
        assertEquals(1, historyRepository.findByOrderIdOrderByCreatedAtAsc(order.getId()).size());

        order.setOrderStatus(OrderStatus.CANCELLED);
        assertFalse(order.canRevealPickupDetails());
    }
}
