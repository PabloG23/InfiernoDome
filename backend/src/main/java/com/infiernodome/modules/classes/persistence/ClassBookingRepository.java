package com.infiernodome.modules.classes.persistence;

import com.infiernodome.modules.classes.domain.BookingStatus;
import com.infiernodome.modules.classes.domain.ClassBooking;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface ClassBookingRepository extends JpaRepository<ClassBooking, UUID> {
    Optional<ClassBooking> findBySessionIdAndUserId(UUID sessionId, UUID userId);
    List<ClassBooking> findByUserIdAndStatusInOrderBySessionStartAtAsc(UUID userId, List<BookingStatus> statuses);
    List<ClassBooking> findBySessionIdOrderByCreatedAtAsc(UUID sessionId);
    List<ClassBooking> findBySessionIdAndStatusOrderByWaitlistPositionAsc(UUID sessionId, BookingStatus status);
    long countBySessionIdAndStatus(UUID sessionId, BookingStatus status);
}
