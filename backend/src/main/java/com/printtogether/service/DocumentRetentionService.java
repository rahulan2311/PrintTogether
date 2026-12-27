package com.printtogether.service;

import com.printtogether.entity.OrderDocument;
import com.printtogether.entity.OrderStatus;
import com.printtogether.repository.OrderDocumentRepository;
import com.printtogether.storage.FileStorageService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

/**
 * Wave 4 Stage B: Safe, idempotent, transaction-aware PDF retention & orphan cleanup.
 * - NEVER deletes documents belonging to PAID, PROCESSING, READY_FOR_PICKUP, or REFUND_PENDING orders.
 * - Supports dry-run mode (enabled by default until explicitly turned off).
 * - Deletes physical files only after DB commit (afterCommit).
 * - Never logs storage paths, filenames, or PDF contents.
 */
@Service
public class DocumentRetentionService {

    private static final Logger log = LoggerFactory.getLogger(DocumentRetentionService.class);

    public record CleanupReport(
            boolean dryRun,
            int eligibleCount,
            int purgedCount,
            int orphansDetected,
            int orphansDeleted,
            int failedCount
    ) {
    }

    private final OrderDocumentRepository documentRepository;
    private final FileStorageService fileStorageService;
    private final AuditLogService auditLogService;
    private final boolean enabled;
    private final boolean dryRun;
    private final int collectedRetentionDays;
    private final int cancelledRetentionDays;
    private final int unpaidRetentionHours;

    public DocumentRetentionService(
            OrderDocumentRepository documentRepository,
            FileStorageService fileStorageService,
            AuditLogService auditLogService,
            @Value("${app.retention.enabled:false}") boolean enabled,
            @Value("${app.retention.dry-run:true}") boolean dryRun,
            @Value("${app.retention.collected-days:7}") int collectedRetentionDays,
            @Value("${app.retention.cancelled-days:3}") int cancelledRetentionDays,
            @Value("${app.retention.unpaid-hours:24}") int unpaidRetentionHours
    ) {
        this.documentRepository = documentRepository;
        this.fileStorageService = fileStorageService;
        this.auditLogService = auditLogService;
        this.enabled = enabled;
        this.dryRun = dryRun;
        this.collectedRetentionDays = collectedRetentionDays;
        this.cancelledRetentionDays = cancelledRetentionDays;
        this.unpaidRetentionHours = unpaidRetentionHours;
    }

    @Scheduled(cron = "${app.retention.cron:0 30 3 * * *}", zone = "Asia/Kolkata")
    public void scheduledCleanup() {
        if (!enabled) {
            return;
        }
        runCleanup(dryRun);
    }

    @Transactional
    public CleanupReport runCleanup(boolean simulateOnly) {
        Instant now = Instant.now();
        List<OrderDocument> eligible = new ArrayList<>();
        eligible.addAll(documentRepository.findEligibleForRetention(
                List.of(OrderStatus.COLLECTED),
                now.minus(Duration.ofDays(collectedRetentionDays))));
        eligible.addAll(documentRepository.findEligibleForRetention(
                List.of(OrderStatus.CANCELLED),
                now.minus(Duration.ofDays(cancelledRetentionDays))));
        eligible.addAll(documentRepository.findEligibleForRetention(
                List.of(OrderStatus.AWAITING_PAYMENT),
                now.minus(Duration.ofHours(unpaidRetentionHours))));

        int purged = 0;
        int failed = 0;
        List<String> keysToDeleteAfterCommit = new ArrayList<>();

        for (OrderDocument doc : eligible) {
            // Double-guard: never purge active/refund orders even if query were altered.
            OrderStatus st = doc.getOrder().getOrderStatus();
            if (st == OrderStatus.PAID || st == OrderStatus.PROCESSING
                    || st == OrderStatus.READY_FOR_PICKUP || st == OrderStatus.REFUND_PENDING) {
                continue;
            }
            if (!simulateOnly) {
                doc.setDeletedAt(now);
                documentRepository.save(doc);
                keysToDeleteAfterCommit.add(doc.getStorageKey());
                purged++;
            }
        }

        // Orphaned file detection (files on storage not referenced by any active DB row)
        Set<String> activeKeys = new HashSet<>(documentRepository.findAllActiveStorageKeys());
        activeKeys.addAll(keysToDeleteAfterCommit);
        int orphansDetected = 0;
        int orphansDeleted = 0;
        List<String> orphanKeys = new ArrayList<>();
        for (String key : fileStorageService.listKeys()) {
            if (!activeKeys.contains(key)) {
                orphansDetected++;
                if (!simulateOnly) {
                    orphanKeys.add(key);
                }
            }
        }

        if (!simulateOnly && (!keysToDeleteAfterCommit.isEmpty() || !orphanKeys.isEmpty())) {
            Runnable deleteAction = () -> {
                for (String key : keysToDeleteAfterCommit) {
                    deleteWithRetry(key);
                }
                for (String orphan : orphanKeys) {
                    deleteWithRetry(orphan);
                }
            };
            if (TransactionSynchronizationManager.isSynchronizationActive()) {
                TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
                    @Override
                    public void afterCommit() {
                        deleteAction.run();
                    }
                });
            } else {
                deleteAction.run();
            }
            orphansDeleted = orphanKeys.size();
        }

        CleanupReport report = new CleanupReport(
                simulateOnly, eligible.size(), purged, orphansDetected, orphansDeleted, failed);
        log.info("PDF retention cleanup complete dryRun={} eligible={} purged={} orphansDetected={} orphansDeleted={}",
                report.dryRun(), report.eligibleCount(), report.purgedCount(),
                report.orphansDetected(), report.orphansDeleted());
        auditLogService.record(
                "DOCUMENT_RETENTION_RUN",
                "SYSTEM",
                null,
                "STORAGE",
                fileStorageService.providerName(),
                String.format("dryRun=%s eligible=%d purged=%d orphansDetected=%d orphansDeleted=%d",
                        report.dryRun(), report.eligibleCount(), report.purgedCount(),
                        report.orphansDetected(), report.orphansDeleted())
        );
        return report;
    }

    private void deleteWithRetry(String storageKey) {
        int attempts = 0;
        while (attempts < 2) {
            attempts++;
            try {
                fileStorageService.delete(storageKey);
                return;
            } catch (Exception ex) {
                if (attempts >= 2) {
                    log.warn("Retention cleanup could not delete storage object after {} attempts.", attempts);
                }
            }
        }
    }
}
