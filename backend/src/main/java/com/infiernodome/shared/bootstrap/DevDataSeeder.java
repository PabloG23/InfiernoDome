package com.infiernodome.shared.bootstrap;

import com.infiernodome.modules.auth.domain.Role;
import com.infiernodome.modules.auth.domain.User;
import com.infiernodome.modules.auth.persistence.UserRepository;
import com.infiernodome.modules.billing.domain.Plan;
import com.infiernodome.modules.billing.persistence.PlanRepository;
import com.infiernodome.modules.classes.domain.ClassDiscipline;
import com.infiernodome.modules.classes.domain.ClassSession;
import com.infiernodome.modules.classes.domain.SessionStatus;
import com.infiernodome.modules.classes.persistence.ClassDisciplineRepository;
import com.infiernodome.modules.classes.persistence.ClassSessionRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.ZoneId;
import java.util.Set;

@Slf4j
@Component
@Profile("!prod")
@RequiredArgsConstructor
public class DevDataSeeder implements CommandLineRunner {

    private final UserRepository userRepo;
    private final PasswordEncoder passwordEncoder;
    private final ClassDisciplineRepository disciplineRepo;
    private final ClassSessionRepository sessionRepo;
    private final PlanRepository planRepo;

    @Override
    public void run(String... args) {
        User admin = ensureUser("admin@infiernodome.com", "Admin Infierno", "5510000001", "Infierno2026!", Set.of(Role.ADMIN, Role.COACH));
        User coach = ensureUser("coach@infiernodome.com", "Coach Diego V.", "5510000002", "Infierno2026!", Set.of(Role.COACH));
        ensureUser("socio@infiernodome.com", "Carlos Mendoza", "5510000003", "Infierno2026!", Set.of(Role.MEMBER, Role.PARENT));

        if (disciplineRepo.count() == 0) {
            ClassDiscipline hiit = disciplineRepo.save(ClassDiscipline.builder()
                .slug("cross-infierno-hiit")
                .name("CROSS-INFIERNO HIIT")
                .description("Circuitos metabólicos de alta intensidad en turf sintético.")
                .intensityLevel("ALTA")
                .build());
            ClassDiscipline box = disciplineRepo.save(ClassDiscipline.builder()
                .slug("engine-box")
                .name("ENGINE & BOX")
                .description("Acondicionamiento de boxeo y resistencia cardiovascular.")
                .intensityLevel("TODOS")
                .build());
            ClassDiscipline hyrox = disciplineRepo.save(ClassDiscipline.builder()
                .slug("hyrox-conditioning")
                .name("HYROX CONDITIONING")
                .description("Trineos, remo, carrera y fuerza funcional de competencia.")
                .intensityLevel("BRUTAL")
                .build());
            ClassDiscipline strength = disciplineRepo.save(ClassDiscipline.builder()
                .slug("fuerza-potencia")
                .name("FUERZA & POTENCIA")
                .description("Entrenamiento de fuerza estructurada con barras y kettlebells.")
                .intensityLevel("INTERMEDIO")
                .build());

            ZoneId mx = ZoneId.of("America/Mexico_City");
            LocalDate today = LocalDate.now(mx);
            for (int d = 0; d < 3; d++) {
                LocalDate date = today.plusDays(d);
                seedSession(box, coach, date, LocalTime.of(7, 0), "Ring / Turf A", 16, d == 0 ? 12 : 6, mx);
                seedSession(hyrox, coach, date, LocalTime.of(18, 0), "Turf B", 16, d == 0 ? 16 : 9, mx);
                seedSession(hiit, coach, date, LocalTime.of(19, 0), "Turf B", 16, d == 0 ? 14 : 7, mx);
                seedSession(strength, admin, date, LocalTime.of(20, 0), "Zona Rack", 16, d == 0 ? 11 : 4, mx);
            }
            log.info("DevDataSeeder: seeded default users, 4 disciplines, and 12 class sessions.");
        }

        if (planRepo.count() == 0) {
            disciplineRepo.findBySlug("cross-infierno-hiit").ifPresent(d ->
                planRepo.save(Plan.builder()
                    .vertical("CLASSES").disciplineId(d.getId())
                    .name("Mensualidad Cross-Infierno HIIT")
                    .description("Acceso mensual ilimitado a todas las sesiones de Cross-Infierno HIIT. Fecha de corte individual.")
                    .billingType("MONTHLY").priceMxn(new BigDecimal("1200.00")).build()));
            disciplineRepo.findBySlug("engine-box").ifPresent(d ->
                planRepo.save(Plan.builder()
                    .vertical("CLASSES").disciplineId(d.getId())
                    .name("Mensualidad Engine & Box")
                    .description("Acceso mensual ilimitado a Engine & Box. Fecha de corte individual.")
                    .billingType("MONTHLY").priceMxn(new BigDecimal("1100.00")).build()));
            disciplineRepo.findBySlug("hyrox-conditioning").ifPresent(d ->
                planRepo.save(Plan.builder()
                    .vertical("CLASSES").disciplineId(d.getId())
                    .name("Mensualidad HYROX Conditioning")
                    .description("Acceso mensual ilimitado a HYROX Conditioning. Fecha de corte individual.")
                    .billingType("MONTHLY").priceMxn(new BigDecimal("1350.00")).build()));
            disciplineRepo.findBySlug("fuerza-potencia").ifPresent(d ->
                planRepo.save(Plan.builder()
                    .vertical("CLASSES").disciplineId(d.getId())
                    .name("Mensualidad Fuerza & Potencia")
                    .description("Acceso mensual ilimitado a Fuerza & Potencia. Fecha de corte individual.")
                    .billingType("MONTHLY").priceMxn(new BigDecimal("1050.00")).build()));
            log.info("DevDataSeeder: seeded 4 per-discipline monthly plans.");
        }
    }

    private User ensureUser(String email, String fullName, String phone, String rawPassword, Set<Role> roles) {
        return userRepo.findByEmailIgnoreCase(email).orElseGet(() ->
            userRepo.save(User.builder()
                .email(email)
                .fullName(fullName)
                .phoneWhatsapp(phone)
                .passwordHash(passwordEncoder.encode(rawPassword))
                .roles(roles)
                .active(true)
                .build())
        );
    }

    private void seedSession(
            ClassDiscipline discipline, User coach, LocalDate date, LocalTime time,
            String zone, int maxCap, int booked, ZoneId tz) {
        sessionRepo.save(ClassSession.builder()
            .discipline(discipline)
            .coachUserId(coach.getId())
            .sessionDate(date)
            .startAt(date.atTime(time).atZone(tz).toInstant())
            .durationMinutes(50)
            .zone(zone)
            .maxCapacity(maxCap)
            .bookedCount(booked)
            .status(SessionStatus.SCHEDULED)
            .build());
    }
}
