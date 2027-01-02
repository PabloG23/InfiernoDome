package com.infiernodome.modules.classes.api;

import com.infiernodome.modules.classes.service.ClassesService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;
import java.util.Map;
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
        String description
    ) {}

    public record CreateTemplateRequest(
        @NotNull UUID disciplineId,
        @Min(1) @Max(7) short dayOfWeek,
        @NotNull LocalTime startTime,
        @Min(15) int durationMinutes,
        @NotBlank String zone,
        @Min(1) int defaultCapacity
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

    public record CreateSessionSeriesRequest(
        @NotNull UUID disciplineId,
        @NotNull LocalDate sessionDate,
        @NotNull LocalTime startTime,
        @Min(15) int durationMinutes,
        @NotBlank String zone,
        @Min(1) int maxCapacity,
        @Min(1) @Max(16) int repeatWeeks
    ) {}

    public record UpdateSessionRequest(
        UUID disciplineId,
        LocalDate sessionDate,
        LocalTime startTime,
        String zone,
        @Min(1) Integer maxCapacity,
        String scope // SINGLE | FOLLOWING
    ) {}

    public record CloneWeekRequest(
        @NotNull LocalDate sourceWeekStart,
        @Min(1) @Max(12) int weeksAhead
    ) {}

    public record CheckInRequest(
        String qrMemberCode,
        UUID bookingId
    ) {}

    @GetMapping("/disciplines")
    public ResponseEntity<List<ClassesService.DisciplineDTO>> listAllDisciplines() {
        return ResponseEntity.ok(classesService.listAllDisciplines());
    }

    @PostMapping("/disciplines")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ClassesService.DisciplineDTO> createDiscipline(
            @Valid @RequestBody CreateDisciplineRequest req) {
        return ResponseEntity.status(HttpStatus.CREATED)
            .body(classesService.createDiscipline(req.slug(), req.name(), req.description()));
    }

    @PatchMapping("/disciplines/{disciplineId}/toggle")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ClassesService.DisciplineDTO> toggleDiscipline(@PathVariable UUID disciplineId) {
        return ResponseEntity.ok(classesService.toggleDiscipline(disciplineId));
    }

    @GetMapping("/templates")
    public ResponseEntity<List<ClassesService.TemplateDTO>> listTemplates() {
        return ResponseEntity.ok(classesService.listActiveTemplates());
    }

    @PostMapping("/templates")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ClassesService.TemplateDTO> createTemplate(
            @Valid @RequestBody CreateTemplateRequest req,
            Authentication auth) {
        UUID coachId = (auth != null && auth.getPrincipal() instanceof UUID id) ? id : null;
        return ResponseEntity.status(HttpStatus.CREATED).body(classesService.createTemplate(
            req.disciplineId(), coachId, req.dayOfWeek(), req.startTime(),
            req.durationMinutes(), req.zone(), req.defaultCapacity()
        ));
    }

    @DeleteMapping("/templates/{templateId}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Void> deactivateTemplate(@PathVariable UUID templateId) {
        classesService.deactivateTemplate(templateId);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/templates/generate")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Map<String, Integer>> generateSessions(
            @RequestParam(defaultValue = "14") int days) {
        int created = classesService.generateSessionsFromTemplates(days);
        return ResponseEntity.ok(Map.of("created", created));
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

    @PostMapping("/sessions/batch")
    public ResponseEntity<List<ClassesService.SessionDTO>> createSessionSeries(
            @Valid @RequestBody CreateSessionSeriesRequest req,
            Authentication auth) {
        UUID coachId = (auth != null && auth.getPrincipal() instanceof UUID id) ? id : null;
        return ResponseEntity.status(HttpStatus.CREATED)
            .body(classesService.createSessionSeries(
                req.disciplineId(), coachId, req.sessionDate(), req.startTime(),
                req.durationMinutes(), req.zone(), req.maxCapacity(), req.repeatWeeks()
            ));
    }

    @PatchMapping("/sessions/{sessionId}")
    public ResponseEntity<ClassesService.SessionDTO> updateSession(
            @PathVariable UUID sessionId,
            @Valid @RequestBody UpdateSessionRequest req) {
        return ResponseEntity.ok(classesService.updateSession(
            sessionId, req.disciplineId(), req.sessionDate(), req.startTime(),
            req.zone(), req.maxCapacity(), req.scope()
        ));
    }

    @PostMapping("/sessions/clone-week")
    public ResponseEntity<Map<String, Integer>> cloneWeek(@Valid @RequestBody CloneWeekRequest req) {
        int created = classesService.cloneWeek(req.sourceWeekStart(), req.weeksAhead());
        return ResponseEntity.ok(Map.of("created", created));
    }

    @PatchMapping("/sessions/{sessionId}/cancel")
    public ResponseEntity<Void> cancelSession(
            @PathVariable UUID sessionId,
            @RequestParam(defaultValue = "SINGLE") String scope) {
        classesService.cancelSession(sessionId, scope);
        return ResponseEntity.noContent().build();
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
