package com.infiernodome.modules.classes.service;

import com.infiernodome.modules.auth.domain.User;
import com.infiernodome.modules.auth.persistence.UserRepository;
import com.infiernodome.modules.billing.service.BillingService;
import com.infiernodome.modules.classes.domain.*;
import com.infiernodome.modules.classes.persistence.*;
import com.infiernodome.shared.exception.ApiException;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.ZoneId;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class ClassesService {

    private static final ZoneId MX_ZONE = ZoneId.of("America/Mexico_City");

    private final ClassDisciplineRepository disciplineRepo;
    private final ClassTemplateRepository templateRepo;
    private final ClassSessionRepository sessionRepo;
    private final ClassBookingRepository bookingRepo;
    private final UserRepository userRepo;
    private final BillingService billingService;

    public record DisciplineDTO(UUID id, String slug, String name, String description, boolean active) {
        public static DisciplineDTO from(ClassDiscipline d) {
            return new DisciplineDTO(d.getId(), d.getSlug(), d.getName(), d.getDescription(), d.isActive());
        }
    }

    public record TemplateDTO(
        UUID id,
        UUID disciplineId,
        String disciplineName,
        short dayOfWeek,
        LocalTime startTime,
        int durationMinutes,
        String zone,
        int defaultCapacity,
        boolean active
    ) {}

    public record SessionDTO(
        UUID id,
        UUID seriesId,
        UUID disciplineId,
        LocalDate sessionDate,
        Instant startAt,
        int durationMinutes,
        String zone,
        int maxCapacity,
        int bookedCount,
        int spotsLeft,
        SessionStatus status,
        String disciplineName,
        String disciplineSlug,
        String coachName
    ) {}

    public record BookingDTO(
        UUID id,
        UUID sessionId,
        BookingStatus status,
        Integer waitlistPosition,
        Instant checkedInAt,
        boolean trial,
        SessionDTO session
    ) {}

    public record RosterItemDTO(
        UUID bookingId,
        UUID userId,
        String fullName,
        String email,
        String qrMemberCode,
        BookingStatus status,
        Integer waitlistPosition,
        Instant checkedInAt
    ) {}

    @Transactional(readOnly = true)
    public List<DisciplineDTO> listActiveDisciplines() {
        return disciplineRepo.findByActiveTrueOrderByNameAsc().stream()
            .map(DisciplineDTO::from)
            .toList();
    }

    @Transactional(readOnly = true)
    public List<DisciplineDTO> listAllDisciplines() {
        return disciplineRepo.findAll().stream()
            .sorted((a, b) -> a.getName().compareToIgnoreCase(b.getName()))
            .map(DisciplineDTO::from)
            .toList();
    }

    @Transactional
    public DisciplineDTO toggleDiscipline(UUID disciplineId) {
        ClassDiscipline d = disciplineRepo.findById(disciplineId)
            .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Disciplina no encontrada."));
        d.setActive(!d.isActive());
        return DisciplineDTO.from(disciplineRepo.save(d));
    }

    @Transactional(readOnly = true)
    public List<SessionDTO> listNextUpcomingSessions() {
        List<ClassSession> upcoming = sessionRepo.findTop5ByStatusAndStartAtAfterOrderByStartAtAsc(
            SessionStatus.SCHEDULED, Instant.now()
        );
        Map<UUID, String> coachNames = resolveCoachNames(upcoming);
        return upcoming.stream().map(s -> toSessionDTO(s, coachNames)).toList();
    }

    @Transactional(readOnly = true)
    public List<TemplateDTO> listActiveTemplates() {
        return templateRepo.findByActiveTrueOrderByDayOfWeekAscStartTimeAsc().stream()
            .map(t -> new TemplateDTO(
                t.getId(), t.getDiscipline().getId(), t.getDiscipline().getName(),
                t.getDayOfWeek(), t.getStartTime(), t.getDurationMinutes(),
                t.getZone(), t.getDefaultCapacity(), t.isActive()
            ))
            .toList();
    }

    @Transactional
    public TemplateDTO createTemplate(
            UUID disciplineId, UUID coachUserId, short dayOfWeek, LocalTime startTime,
            int durationMinutes, String zone, int defaultCapacity) {
        ClassDiscipline discipline = disciplineRepo.findById(disciplineId)
            .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Disciplina no encontrada."));
        ClassTemplate saved = templateRepo.save(ClassTemplate.builder()
            .discipline(discipline)
            .coachUserId(coachUserId)
            .dayOfWeek(dayOfWeek)
            .startTime(startTime)
            .durationMinutes(durationMinutes)
            .zone(zone)
            .defaultCapacity(defaultCapacity)
            .active(true)
            .build());
        return new TemplateDTO(
            saved.getId(), discipline.getId(), discipline.getName(),
            saved.getDayOfWeek(), saved.getStartTime(), saved.getDurationMinutes(),
            saved.getZone(), saved.getDefaultCapacity(), saved.isActive()
        );
    }

    @Transactional
    public void deactivateTemplate(UUID templateId) {
        ClassTemplate t = templateRepo.findById(templateId)
            .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Horario fijo no encontrado."));
        t.setActive(false);
        templateRepo.save(t);
    }

    @Transactional
    public int generateSessionsFromTemplates(int daysAhead) {
        int safeDays = Math.min(Math.max(daysAhead, 1), 60);
        List<ClassTemplate> templates = templateRepo.findByActiveTrueOrderByDayOfWeekAscStartTimeAsc();
        LocalDate today = LocalDate.now(MX_ZONE);
        int created = 0;

        for (int i = 0; i < safeDays; i++) {
            LocalDate date = today.plusDays(i);
            short dow = (short) date.getDayOfWeek().getValue();
            for (ClassTemplate t : templates) {
                if (t.getDayOfWeek().equals(dow) && !sessionRepo.existsByTemplateIdAndSessionDate(t.getId(), date)) {
                    sessionRepo.save(ClassSession.builder()
                        .templateId(t.getId())
                        .discipline(t.getDiscipline())
                        .coachUserId(t.getCoachUserId())
                        .sessionDate(date)
                        .startAt(date.atTime(t.getStartTime()).atZone(MX_ZONE).toInstant())
                        .durationMinutes(t.getDurationMinutes())
                        .zone(t.getZone())
                        .maxCapacity(t.getDefaultCapacity())
                        .bookedCount(0)
                        .status(SessionStatus.SCHEDULED)
                        .build());
                    created++;
                }
            }
        }
        return created;
    }

    @Transactional
    public void cancelSession(UUID sessionId, String scope) {
        ClassSession session = sessionRepo.findById(sessionId)
            .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Sesión no encontrada."));

        List<ClassSession> targets = ("FOLLOWING".equalsIgnoreCase(scope) && session.getSeriesId() != null)
            ? sessionRepo.findBySeriesIdAndSessionDateGreaterThanEqualAndStatusOrderBySessionDateAsc(
                session.getSeriesId(), session.getSessionDate(), SessionStatus.SCHEDULED)
            : List.of(session);

        for (ClassSession target : targets) {
            target.setStatus(SessionStatus.CANCELLED);
            sessionRepo.save(target);

            List<ClassBooking> bookings = bookingRepo.findBySessionIdOrderByCreatedAtAsc(target.getId());
            for (ClassBooking b : bookings) {
                if (b.getStatus() != BookingStatus.CANCELLED) {
                    if (b.isTrial()) {
                        userRepo.findById(b.getUserId()).ifPresent(u -> {
                            u.setTrialClassUsed(false);
                            userRepo.save(u);
                        });
                    }
                    b.setStatus(BookingStatus.CANCELLED);
                    b.setWaitlistPosition(null);
                    bookingRepo.save(b);
                }
            }
        }
    }

    @Transactional
    public List<SessionDTO> createSessionSeries(
            UUID disciplineId, UUID coachUserId, LocalDate startDate, LocalTime startTime,
            int durationMinutes, String zone, int maxCapacity, int repeatWeeks) {
        ClassDiscipline discipline = disciplineRepo.findById(disciplineId)
            .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Disciplina no encontrada."));

        int weeks = Math.min(Math.max(repeatWeeks, 1), 16);
        UUID seriesId = weeks > 1 ? UUID.randomUUID() : null;
        java.util.ArrayList<ClassSession> created = new java.util.ArrayList<>();

        for (int w = 0; w < weeks; w++) {
            LocalDate date = startDate.plusWeeks(w);
            Instant startAt = date.atTime(startTime).atZone(MX_ZONE).toInstant();
            if (sessionRepo.existsByDisciplineIdAndStartAtAndStatus(disciplineId, startAt, SessionStatus.SCHEDULED)) {
                continue;
            }
            created.add(sessionRepo.save(ClassSession.builder()
                .seriesId(seriesId)
                .discipline(discipline)
                .coachUserId(coachUserId)
                .sessionDate(date)
                .startAt(startAt)
                .durationMinutes(durationMinutes)
                .zone(zone)
                .maxCapacity(maxCapacity)
                .bookedCount(0)
                .status(SessionStatus.SCHEDULED)
                .build()));
        }

        Map<UUID, String> coachNames = resolveCoachNames(created);
        return created.stream().map(s -> toSessionDTO(s, coachNames)).toList();
    }

    @Transactional
    public SessionDTO updateSession(
            UUID sessionId, UUID disciplineId, LocalDate newDate, LocalTime newTime,
            String zone, Integer maxCapacity, String scope) {
        ClassSession target = sessionRepo.findById(sessionId)
            .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Sesión no encontrada."));

        ClassDiscipline newDiscipline = disciplineId != null
            ? disciplineRepo.findById(disciplineId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Disciplina no encontrada."))
            : target.getDiscipline();

        long dayDelta = newDate != null ? ChronoUnit.DAYS.between(target.getSessionDate(), newDate) : 0;

        List<ClassSession> toUpdate = ("FOLLOWING".equalsIgnoreCase(scope) && target.getSeriesId() != null)
            ? sessionRepo.findBySeriesIdAndSessionDateGreaterThanEqualAndStatusOrderBySessionDateAsc(
                target.getSeriesId(), target.getSessionDate(), SessionStatus.SCHEDULED)
            : List.of(target);

        for (ClassSession s : toUpdate) {
            LocalDate updatedDate = s.getSessionDate().plusDays(dayDelta);
            LocalTime currentLocalTime = s.getStartAt().atZone(MX_ZONE).toLocalTime();
            LocalTime updatedTime = newTime != null ? newTime : currentLocalTime;
            s.setDiscipline(newDiscipline);
            s.setSessionDate(updatedDate);
            s.setStartAt(updatedDate.atTime(updatedTime).atZone(MX_ZONE).toInstant());
            if (zone != null && !zone.isBlank()) s.setZone(zone.trim());
            if (maxCapacity != null && maxCapacity >= s.getBookedCount()) {
                s.setMaxCapacity(maxCapacity);
            }
            sessionRepo.save(s);
        }

        Map<UUID, String> coachNames = resolveCoachNames(List.of(target));
        return toSessionDTO(target, coachNames);
    }

    @Transactional
    public int cloneWeek(LocalDate sourceWeekStart, int weeksAhead) {
        int safeWeeks = Math.min(Math.max(weeksAhead, 1), 12);
        LocalDate sourceEnd = sourceWeekStart.plusDays(6);
        List<ClassSession> sourceSessions = sessionRepo.findBySessionDateBetweenAndStatusOrderByStartAtAsc(
            sourceWeekStart, sourceEnd, SessionStatus.SCHEDULED
        );
        if (sourceSessions.isEmpty()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "No hay sesiones en la semana seleccionada para replicar.");
        }

        int created = 0;
        for (ClassSession src : sourceSessions) {
            UUID seriesId = src.getSeriesId();
            if (seriesId == null) {
                seriesId = UUID.randomUUID();
                src.setSeriesId(seriesId);
                sessionRepo.save(src);
            }
            LocalTime localTime = src.getStartAt().atZone(MX_ZONE).toLocalTime();
            for (int w = 1; w <= safeWeeks; w++) {
                LocalDate targetDate = src.getSessionDate().plusWeeks(w);
                Instant targetStart = targetDate.atTime(localTime).atZone(MX_ZONE).toInstant();
                if (!sessionRepo.existsByDisciplineIdAndStartAtAndStatus(
                        src.getDiscipline().getId(), targetStart, SessionStatus.SCHEDULED)) {
                    sessionRepo.save(ClassSession.builder()
                        .seriesId(seriesId)
                        .discipline(src.getDiscipline())
                        .coachUserId(src.getCoachUserId())
                        .sessionDate(targetDate)
                        .startAt(targetStart)
                        .durationMinutes(src.getDurationMinutes())
                        .zone(src.getZone())
                        .maxCapacity(src.getMaxCapacity())
                        .bookedCount(0)
                        .status(SessionStatus.SCHEDULED)
                        .build());
                    created++;
                }
            }
        }
        return created;
    }

    @Transactional(readOnly = true)
    public List<SessionDTO> listSessions(LocalDate from, LocalDate to) {
        List<ClassSession> sessions = sessionRepo.findBySessionDateBetweenAndStatusOrderByStartAtAsc(
            from, to, SessionStatus.SCHEDULED
        );
        Map<UUID, String> coachNames = resolveCoachNames(sessions);
        return sessions.stream().map(s -> toSessionDTO(s, coachNames)).toList();
    }

    @Transactional
    public BookingDTO bookSession(UUID sessionId, UUID userId) {
        ClassSession session = sessionRepo.findById(sessionId)
            .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Sesión no encontrada."));

        if (session.getStatus() != SessionStatus.SCHEDULED) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Esta sesión ya no acepta reservas.");
        }

        User user = userRepo.findById(userId)
            .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Usuario no encontrado."));

        // Regla de negocio: requiere membresía activa para esa disciplina o usar su 1 clase muestra gratis
        boolean hasPlan = billingService.hasActiveAccessForDiscipline(userId, session.getDiscipline().getId());
        boolean usingTrial = false;
        if (!hasPlan) {
            if (!user.isTrialClassUsed()) {
                usingTrial = true;
            } else {
                throw new ApiException(
                    HttpStatus.PAYMENT_REQUIRED,
                    "Necesitas una mensualidad activa de " + session.getDiscipline().getName()
                        + " para reservar (tu clase muestra gratis ya fue utilizada)."
                );
            }
        }

        var existingOpt = bookingRepo.findBySessionIdAndUserId(sessionId, userId);
        if (existingOpt.isPresent()) {
            ClassBooking existing = existingOpt.get();
            if (existing.getStatus() == BookingStatus.CONFIRMED || existing.getStatus() == BookingStatus.CHECKED_IN) {
                throw new ApiException(HttpStatus.CONFLICT, "Ya tienes un lugar confirmado en esta clase.");
            }
            if (existing.getStatus() == BookingStatus.WAITLIST) {
                throw new ApiException(HttpStatus.CONFLICT, "Ya estás en lista de espera (#" + existing.getWaitlistPosition() + ").");
            }
            existing.setTrial(usingTrial);
            if (usingTrial) {
                user.setTrialClassUsed(true);
                userRepo.save(user);
            }
            return applyBookingSlot(session, existing);
        }

        ClassBooking booking = ClassBooking.builder()
            .session(session)
            .userId(userId)
            .isTrial(usingTrial)
            .build();
        if (usingTrial) {
            user.setTrialClassUsed(true);
            userRepo.save(user);
        }
        return applyBookingSlot(session, booking);
    }

    private BookingDTO applyBookingSlot(ClassSession session, ClassBooking booking) {
        if (!session.isFull()) {
            session.setBookedCount(session.getBookedCount() + 1);
            sessionRepo.saveAndFlush(session); // Triggers @Version optimistic lock check in Postgres
            booking.setStatus(BookingStatus.CONFIRMED);
            booking.setWaitlistPosition(null);
        } else {
            int nextPos = (int) bookingRepo.countBySessionIdAndStatus(session.getId(), BookingStatus.WAITLIST) + 1;
            booking.setStatus(BookingStatus.WAITLIST);
            booking.setWaitlistPosition(nextPos);
        }

        ClassBooking saved = bookingRepo.save(booking);
        Map<UUID, String> coachNames = resolveCoachNames(List.of(session));
        return toBookingDTO(saved, coachNames);
    }

    @Transactional
    public void cancelBooking(UUID bookingId, UUID userId) {
        ClassBooking booking = bookingRepo.findById(bookingId)
            .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Reserva no encontrada."));

        if (!booking.getUserId().equals(userId)) {
            throw new ApiException(HttpStatus.FORBIDDEN, "No puedes cancelar la reserva de otro socio.");
        }

        BookingStatus previousStatus = booking.getStatus();
        if (previousStatus == BookingStatus.CANCELLED) {
            return;
        }

        // Regla confirmada: cancelar únicamente hasta 2 horas antes del inicio de la clase
        ClassSession session = booking.getSession();
        Instant cancelDeadline = session.getStartAt().minus(2, ChronoUnit.HOURS);
        if (Instant.now().isAfter(cancelDeadline)) {
            throw new ApiException(
                HttpStatus.BAD_REQUEST,
                "Solo puedes cancelar hasta 2 horas antes del inicio de la clase."
            );
        }

        // Si cancela a tiempo su clase muestra gratis, le devolvemos su derecho de clase muestra
        if (booking.isTrial()) {
            userRepo.findById(userId).ifPresent(u -> {
                u.setTrialClassUsed(false);
                userRepo.save(u);
            });
        }

        booking.setStatus(BookingStatus.CANCELLED);
        booking.setWaitlistPosition(null);
        bookingRepo.save(booking);

        if (previousStatus == BookingStatus.CONFIRMED) {
            // Auto-promote #1 in waitlist if anyone is waiting
            List<ClassBooking> waitlist = bookingRepo.findBySessionIdAndStatusOrderByWaitlistPositionAsc(
                session.getId(), BookingStatus.WAITLIST
            );
            if (!waitlist.isEmpty()) {
                ClassBooking promoted = waitlist.get(0);
                promoted.setStatus(BookingStatus.CONFIRMED);
                promoted.setWaitlistPosition(null);
                bookingRepo.save(promoted);

                // Re-index remaining waitlist positions
                for (int i = 1; i < waitlist.size(); i++) {
                    waitlist.get(i).setWaitlistPosition(i);
                    bookingRepo.save(waitlist.get(i));
                }
            } else if (session.getBookedCount() > 0) {
                session.setBookedCount(session.getBookedCount() - 1);
                sessionRepo.saveAndFlush(session);
            }
        }
    }

    @Transactional(readOnly = true)
    public List<BookingDTO> listMyBookings(UUID userId) {
        List<ClassBooking> bookings = bookingRepo.findByUserIdAndStatusInOrderBySessionStartAtAsc(
            userId, List.of(BookingStatus.CONFIRMED, BookingStatus.WAITLIST, BookingStatus.CHECKED_IN)
        );
        List<ClassSession> sessions = bookings.stream().map(ClassBooking::getSession).toList();
        Map<UUID, String> coachNames = resolveCoachNames(sessions);
        return bookings.stream().map(b -> toBookingDTO(b, coachNames)).toList();
    }

    @Transactional
    public DisciplineDTO createDiscipline(String slug, String name, String description) {
        if (disciplineRepo.findBySlug(slug).isPresent()) {
            throw new ApiException(HttpStatus.CONFLICT, "Ya existe una disciplina registrada con ese nombre.");
        }
        ClassDiscipline saved = disciplineRepo.save(ClassDiscipline.builder()
            .slug(slug.trim().toLowerCase())
            .name(name.trim())
            .description(description)
            .active(true)
            .build());
        return DisciplineDTO.from(saved);
    }

    @Transactional
    public SessionDTO createSession(
            UUID disciplineId, UUID coachUserId, LocalDate sessionDate,
            Instant startAt, int durationMinutes, String zone, int maxCapacity) {
        ClassDiscipline discipline = disciplineRepo.findById(disciplineId)
            .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Disciplina no encontrada."));

        ClassSession saved = sessionRepo.save(ClassSession.builder()
            .discipline(discipline)
            .coachUserId(coachUserId)
            .sessionDate(sessionDate)
            .startAt(startAt)
            .durationMinutes(durationMinutes)
            .zone(zone)
            .maxCapacity(maxCapacity)
            .bookedCount(0)
            .status(SessionStatus.SCHEDULED)
            .build());

        Map<UUID, String> coachNames = resolveCoachNames(List.of(saved));
        return toSessionDTO(saved, coachNames);
    }

    @Transactional(readOnly = true)
    public List<RosterItemDTO> getSessionRoster(UUID sessionId) {
        List<ClassBooking> bookings = bookingRepo.findBySessionIdOrderByCreatedAtAsc(sessionId);
        List<UUID> userIds = bookings.stream().map(ClassBooking::getUserId).distinct().toList();
        Map<UUID, User> users = userRepo.findAllById(userIds).stream()
            .collect(Collectors.toMap(User::getId, u -> u));

        return bookings.stream()
            .filter(b -> b.getStatus() != BookingStatus.CANCELLED)
            .map(b -> {
                User u = users.get(b.getUserId());
                return new RosterItemDTO(
                    b.getId(),
                    b.getUserId(),
                    u != null ? u.getFullName() : "Socio",
                    u != null ? u.getEmail() : "",
                    u != null ? u.getQrMemberCode() : "",
                    b.getStatus(),
                    b.getWaitlistPosition(),
                    b.getCheckedInAt()
                );
            })
            .toList();
    }

    @Transactional
    public RosterItemDTO checkInByQrOrBooking(UUID sessionId, String qrMemberCode, UUID bookingId) {
        ClassBooking booking;
        if (bookingId != null) {
            booking = bookingRepo.findById(bookingId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Reserva no encontrada."));
        } else if (qrMemberCode != null && !qrMemberCode.isBlank()) {
            User user = userRepo.findByQrMemberCode(qrMemberCode.trim())
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Código QR no corresponde a ningún socio."));
            booking = bookingRepo.findBySessionIdAndUserId(sessionId, user.getId())
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "El socio no tiene reserva en esta sesión."));
        } else {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Escanea el código QR del socio o selecciona un inscrito para registrar asistencia.");
        }

        if (!booking.getSession().getId().equals(sessionId)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "La reserva no pertenece a esta sesión.");
        }
        if (booking.getStatus() != BookingStatus.CONFIRMED && booking.getStatus() != BookingStatus.CHECKED_IN) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Solo los socios con lugar confirmado pueden registrar asistencia.");
        }

        booking.setStatus(BookingStatus.CHECKED_IN);
        booking.setCheckedInAt(Instant.now());
        bookingRepo.save(booking);

        User u = userRepo.findById(booking.getUserId()).orElse(null);
        return new RosterItemDTO(
            booking.getId(), booking.getUserId(),
            u != null ? u.getFullName() : "Socio",
            u != null ? u.getEmail() : "",
            u != null ? u.getQrMemberCode() : "",
            booking.getStatus(), booking.getWaitlistPosition(), booking.getCheckedInAt()
        );
    }

    private Map<UUID, String> resolveCoachNames(List<ClassSession> sessions) {
        List<UUID> ids = sessions.stream()
            .map(ClassSession::getCoachUserId)
            .filter(id -> id != null)
            .distinct()
            .toList();
        return userRepo.findAllById(ids).stream()
            .collect(Collectors.toMap(User::getId, User::getFullName));
    }

    private SessionDTO toSessionDTO(ClassSession s, Map<UUID, String> coachNames) {
        return new SessionDTO(
            s.getId(),
            s.getSeriesId(),
            s.getDiscipline().getId(),
            s.getSessionDate(),
            s.getStartAt(),
            s.getDurationMinutes(),
            s.getZone(),
            s.getMaxCapacity(),
            s.getBookedCount(),
            Math.max(0, s.getMaxCapacity() - s.getBookedCount()),
            s.getStatus(),
            s.getDiscipline().getName(),
            s.getDiscipline().getSlug(),
            s.getCoachUserId() != null ? coachNames.getOrDefault(s.getCoachUserId(), "Staff Infierno") : "Staff Infierno"
        );
    }

    private BookingDTO toBookingDTO(ClassBooking b, Map<UUID, String> coachNames) {
        return new BookingDTO(
            b.getId(),
            b.getSession().getId(),
            b.getStatus(),
            b.getWaitlistPosition(),
            b.getCheckedInAt(),
            b.isTrial(),
            toSessionDTO(b.getSession(), coachNames)
        );
    }
}
