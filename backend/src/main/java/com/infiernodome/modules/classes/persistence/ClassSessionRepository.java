package com.infiernodome.modules.classes.persistence;

import com.infiernodome.modules.classes.domain.ClassSession;
import com.infiernodome.modules.classes.domain.SessionStatus;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

public interface ClassSessionRepository extends JpaRepository<ClassSession, UUID> {
    List<ClassSession> findBySessionDateBetweenAndStatusOrderByStartAtAsc(
        LocalDate from, LocalDate to, SessionStatus status
    );
    List<ClassSession> findBySessionDateOrderByStartAtAsc(LocalDate date);
    boolean existsByTemplateIdAndSessionDate(UUID templateId, LocalDate sessionDate);
    boolean existsByDisciplineIdAndStartAtAndStatus(UUID disciplineId, Instant startAt, SessionStatus status);
    List<ClassSession> findBySeriesIdAndSessionDateGreaterThanEqualAndStatusOrderBySessionDateAsc(
        UUID seriesId, LocalDate fromDate, SessionStatus status
    );
    List<ClassSession> findTop5ByStatusAndStartAtAfterOrderByStartAtAsc(SessionStatus status, Instant after);
}
