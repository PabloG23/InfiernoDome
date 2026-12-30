package com.infiernodome.modules.classes.api;

import com.infiernodome.modules.classes.service.ClassesService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/admin/classes")
@PreAuthorize("hasAnyRole('ADMIN', 'COACH')")
@RequiredArgsConstructor
public class AdminClassesController {

    private final ClassesService classesService;

    public record CreateDisciplineRequest(
        @NotBlank String slug,
        @NotBlank String name,
        String description,
        String intensityLevel
    ) {}

    public record CreateSessionRequest(
        @NotNull UUID disciplineId,
        UUID coachUserId,
        @NotNull LocalDate sessionDate,
        @NotNull Instant startAt,
        @Min(15) int durationMinutes,
        @NotBlank String zone,
        @Min(1) int maxCapacity
    ) {}

    public record CheckInRequest(
        String qrMemberCode,
        UUID bookingId
    ) {}

    @PostMapping("/disciplines")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ClassesService.DisciplineDTO> createDiscipline(
            @Valid @RequestBody CreateDisciplineRequest req) {
        return ResponseEntity.status(HttpStatus.CREATED)
            .body(classesService.createDiscipline(req.slug(), req.name(), req.description(), req.intensityLevel()));
    }

    @PostMapping("/sessions")
    public ResponseEntity<ClassesService.SessionDTO> createSession(
            @Valid @RequestBody CreateSessionRequest req) {
        return ResponseEntity.status(HttpStatus.CREATED)
            .body(classesService.createSession(
                req.disciplineId(), req.coachUserId(), req.sessionDate(),
                req.startAt(), req.durationMinutes(), req.zone(), req.maxCapacity()
            ));
    }

    @GetMapping("/sessions/{sessionId}/roster")
    public ResponseEntity<List<ClassesService.RosterItemDTO>> getRoster(@PathVariable UUID sessionId) {
        return ResponseEntity.ok(classesService.getSessionRoster(sessionId));
    }

    @PostMapping("/sessions/{sessionId}/check-in")
    public ResponseEntity<ClassesService.RosterItemDTO> checkIn(
            @PathVariable UUID sessionId,
            @RequestBody CheckInRequest req) {
        return ResponseEntity.ok(classesService.checkInByQrOrBooking(sessionId, req.qrMemberCode(), req.bookingId()));
    }
}
