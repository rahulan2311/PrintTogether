package com.printtogether.service;

import com.printtogether.entity.AuditLog;
import com.printtogether.repository.AuditLogRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

/**
 * Records non-sensitive operational and security audit events.
 */
@Service
public class AuditLogService {

    private static final Logger log = LoggerFactory.getLogger(AuditLogService.class);

    private final AuditLogRepository auditLogRepository;

    public AuditLogService(AuditLogRepository auditLogRepository) {
        this.auditLogRepository = auditLogRepository;
    }

    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void record(
            String eventType,
            String actorRole,
            Long actorUserId,
            String targetType,
            String targetId,
            String detail
    ) {
        try {
            AuditLog entry = new AuditLog();
            entry.setEventType(eventType);
            entry.setActorRole(actorRole);
            entry.setActorUserId(actorUserId);
            entry.setTargetType(targetType);
            entry.setTargetId(targetId);
            entry.setDetail(detail);
            auditLogRepository.save(entry);
        } catch (Exception ex) {
            log.warn("Failed to persist audit log eventType={} targetType={}", eventType, targetType);
        }
    }
}
