package com.infiernodome.modules.billing.service;

import com.infiernodome.modules.auth.domain.Role;
import com.infiernodome.modules.auth.domain.User;
import com.infiernodome.modules.auth.persistence.UserRepository;
import com.infiernodome.modules.billing.domain.PaymentInvoice;
import com.infiernodome.modules.billing.domain.Plan;
import com.infiernodome.modules.billing.domain.Subscription;
import com.infiernodome.modules.billing.persistence.PaymentInvoiceRepository;
import com.infiernodome.modules.billing.persistence.PlanRepository;
import com.infiernodome.modules.billing.persistence.SubscriptionRepository;
import com.infiernodome.modules.billing.port.PaymentGatewayPort;
import com.infiernodome.shared.exception.ApiException;
import com.infiernodome.shared.notification.NotificationPort;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
public class BillingService {

    private static final ZoneId MX_ZONE = ZoneId.of("America/Mexico_City");

    private final PlanRepository planRepo;
    private final SubscriptionRepository subscriptionRepo;
    private final PaymentInvoiceRepository invoiceRepo;
    private final UserRepository userRepo;
    private final PasswordEncoder passwordEncoder;
    private final PaymentGatewayPort paymentGatewayPort;
    private final NotificationPort notificationPort;

    @Value("${app.frontend-url:http://localhost:3000}")
    private String frontendUrl;

    public record PlanDTO(
        UUID id,
        String vertical,
        UUID disciplineId,
        String name,
        String description,
        String billingType,
        BigDecimal priceMxn,
        Integer includedCredits
    ) {
        public static PlanDTO from(Plan p) {
            return new PlanDTO(
                p.getId(), p.getVertical(), p.getDisciplineId(), p.getName(),
                p.getDescription(), p.getBillingType(), p.getPriceMxn(), p.getIncludedCredits()
            );
        }
    }

    public record SubscriptionDTO(
        UUID id,
        UUID planId,
        String planName,
        UUID disciplineId,
        String status,
        short billingAnchorDay,
        boolean autoRenew,
        LocalDate currentPeriodStart,
        LocalDate currentPeriodEnd
    ) {
        public static SubscriptionDTO from(Subscription s) {
            return new SubscriptionDTO(
                s.getId(), s.getPlan().getId(), s.getPlan().getName(),
                s.getPlan().getDisciplineId(), s.getStatus(), s.getBillingAnchorDay(),
                s.isAutoRenew(), s.getCurrentPeriodStart(), s.getCurrentPeriodEnd()
            );
        }
    }

    public record InvoiceDTO(
        UUID id,
        UUID userId,
        String userFullName,
        String userEmail,
        String concept,
        BigDecimal amountMxn,
        LocalDate dueDate,
        String status,
        String paymentMethod,
        Instant paidAt
    ) {}

    public record ExpiringSubscriptionDTO(
        UUID subscriptionId,
        UUID userId,
        String fullName,
        String email,
        String phoneWhatsapp,
        String planName,
        BigDecimal priceMxn,
        short billingAnchorDay,
        LocalDate currentPeriodEnd,
        long daysUntilDue,
        boolean autoRenew
    ) {}

    public record CheckoutResponse(
        String checkoutUrl,
        UUID invoiceId,
        String mode
    ) {}

    @Transactional(readOnly = true)
    public List<PlanDTO> listActivePlans(String vertical) {
        List<Plan> plans = (vertical == null || vertical.isBlank())
            ? planRepo.findByActiveTrueOrderByPriceMxnAsc()
            : planRepo.findByVerticalAndActiveTrueOrderByPriceMxnAsc(vertical.toUpperCase());
        return plans.stream().map(PlanDTO::from).toList();
    }

    @Transactional(readOnly = true)
    public boolean hasActiveAccessForDiscipline(UUID userId, UUID disciplineId) {
        LocalDate today = LocalDate.now(MX_ZONE);
        return subscriptionRepo.findByUserIdAndStatus(userId, "ACTIVE").stream()
            .filter(s -> s.isCurrentlyActive(today))
            .anyMatch(s -> s.getPlan().getDisciplineId() == null
                || s.getPlan().getDisciplineId().equals(disciplineId));
    }

    @Transactional(readOnly = true)
    public List<SubscriptionDTO> listMySubscriptions(UUID userId) {
        return subscriptionRepo.findByUserIdOrderByCurrentPeriodEndDesc(userId).stream()
            .map(SubscriptionDTO::from)
            .toList();
    }

    @Transactional(readOnly = true)
    public List<InvoiceDTO> listMyInvoices(UUID userId) {
        User u = userRepo.findById(userId).orElse(null);
        return invoiceRepo.findByUserIdOrderByCreatedAtDesc(userId).stream()
            .map(i -> toInvoiceDTO(i, u))
            .toList();
    }

    @Transactional(readOnly = true)
    public List<InvoiceDTO> listAllRecentInvoices() {
        List<PaymentInvoice> list = invoiceRepo.findTop50ByOrderByCreatedAtDesc();
        List<UUID> uids = list.stream().map(PaymentInvoice::getUserId).distinct().toList();
        Map<UUID, User> users = userRepo.findAllById(uids).stream()
            .collect(Collectors.toMap(User::getId, u -> u));
        return list.stream().map(i -> toInvoiceDTO(i, users.get(i.getUserId()))).toList();
    }

    @Transactional(readOnly = true)
    public List<ExpiringSubscriptionDTO> listExpiringOrOverdue(int withinDays) {
        LocalDate today = LocalDate.now(MX_ZONE);
        LocalDate limit = today.plusDays(Math.max(withinDays, 1));
        List<Subscription> allActive = subscriptionRepo.findAll().stream()
            .filter(s -> "ACTIVE".equals(s.getStatus()) || "PAST_DUE".equals(s.getStatus()))
            .filter(s -> !s.getCurrentPeriodEnd().isAfter(limit))
            .sorted((a, b) -> a.getCurrentPeriodEnd().compareTo(b.getCurrentPeriodEnd()))
            .toList();

        List<UUID> uids = allActive.stream().map(Subscription::getUserId).distinct().toList();
        Map<UUID, User> users = userRepo.findAllById(uids).stream()
            .collect(Collectors.toMap(User::getId, u -> u));

        return allActive.stream().map(s -> {
            User u = users.get(s.getUserId());
            long daysLeft = ChronoUnit.DAYS.between(today, s.getCurrentPeriodEnd());
            return new ExpiringSubscriptionDTO(
                s.getId(), s.getUserId(),
                u != null ? u.getFullName() : "Socio",
                u != null ? u.getEmail() : "",
                u != null ? u.getPhoneWhatsapp() : null,
                s.getPlan().getName(), s.getPlan().getPriceMxn(),
                s.getBillingAnchorDay(), s.getCurrentPeriodEnd(),
                daysLeft, s.isAutoRenew()
            );
        }).toList();
    }

    @Transactional
    public PlanDTO createPlan(String vertical, UUID disciplineId, String name, String description, BigDecimal priceMxn) {
        Plan saved = planRepo.save(Plan.builder()
            .vertical(vertical == null || vertical.isBlank() ? "CLASSES" : vertical.toUpperCase())
            .disciplineId(disciplineId)
            .name(name.trim())
            .description(description)
            .billingType("MONTHLY")
            .priceMxn(priceMxn)
            .active(true)
            .build());
        return PlanDTO.from(saved);
    }

    @Transactional
    public User quickCreateMember(String fullName, String email, String phoneWhatsapp, String rawPassword) {
        if (userRepo.existsByEmailIgnoreCase(email.trim())) {
            throw new ApiException(HttpStatus.CONFLICT, "Ya existe un socio registrado con ese correo.");
        }
        return userRepo.save(User.builder()
            .fullName(fullName.trim())
            .email(email.trim().toLowerCase())
            .phoneWhatsapp(phoneWhatsapp)
            .passwordHash(passwordEncoder.encode(rawPassword))
            .roles(Set.of(Role.MEMBER))
            .active(true)
            .build());
    }

    @Transactional
    public CheckoutResponse createStripeCheckout(UUID userId, UUID planId, String paymentOption) {
        User user = userRepo.findById(userId)
            .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Usuario no encontrado."));
        Plan plan = planRepo.findById(planId)
            .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Plan no encontrado."));

        LocalDate today = LocalDate.now(MX_ZONE);
        boolean autoRenew = "AUTO_CARD".equalsIgnoreCase(paymentOption);

        PaymentInvoice invoice = invoiceRepo.save(PaymentInvoice.builder()
            .userId(userId)
            .concept(plan.getName() + (autoRenew ? " (Tarjeta Domiciliada)" : " (SPEI / Tarjeta Mensual)"))
            .amountMxn(plan.getPriceMxn())
            .dueDate(today)
            .status("PENDING")
            .build());

        String existingCustomerId = subscriptionRepo.findByUserIdOrderByCurrentPeriodEndDesc(userId).stream()
            .map(Subscription::getStripeCustomerId)
            .filter(id -> id != null && !id.isBlank())
            .findFirst()
            .orElse(null);

        PaymentGatewayPort.CheckoutResult result = paymentGatewayPort.createCheckoutSession(
            new PaymentGatewayPort.CheckoutCommand(
                existingCustomerId,
                user.getEmail(),
                user.getFullName(),
                plan.getName(),
                plan.getPriceMxn(),
                autoRenew,
                frontendUrl + "/app?pago=ok",
                frontendUrl + "/planes?pago=cancelado",
                Map.of(
                    "userId", userId.toString(),
                    "planId", planId.toString(),
                    "invoiceId", invoice.getId().toString(),
                    "autoRenew", String.valueOf(autoRenew)
                )
            )
        );

        invoice.setStripePaymentLinkUrl(result.checkoutUrl());
        invoiceRepo.save(invoice);

        return new CheckoutResponse(result.checkoutUrl(), invoice.getId(), autoRenew ? "SUBSCRIPTION" : "PAYMENT");
    }

    @Transactional
    public void handleStripeWebhook(String payload, String sigHeader) {
        var eventOpt = paymentGatewayPort.verifyAndParseWebhook(payload, sigHeader);
        if (eventOpt.isEmpty()) return;

        var ev = eventOpt.get();
        switch (ev.eventType()) {
            case "checkout.session.completed" -> {
                if (!"paid".equalsIgnoreCase(ev.paymentStatus())) return;
                Map<String, String> meta = ev.metadata();
                UUID userId = UUID.fromString(meta.get("userId"));
                UUID planId = UUID.fromString(meta.get("planId"));
                UUID invoiceId = UUID.fromString(meta.get("invoiceId"));
                boolean autoRenew = Boolean.parseBoolean(meta.getOrDefault("autoRenew", "false"));

                fulfillPaidInvoice(
                    invoiceId, userId, planId, ev.paymentMethodCode(),
                    ev.customerId(), ev.subscriptionId(), ev.paymentIntentId(),
                    autoRenew, null, "Confirmado vía PaymentGateway Webhook"
                );
            }
            case "invoice.paid" -> log.info("Webhook invoice.paid recibido para renovación recurrente.");
            case "invoice.payment_failed" -> log.warn("Webhook invoice.payment_failed recibido: revisar suscripción PAST_DUE.");
            default -> log.debug("Evento webhook ignorado: {}", ev.eventType());
        }
    }

    @Transactional
    public SubscriptionDTO recordReceptionPayment(
            UUID adminUserId, String memberEmail, UUID planId, String paymentMethod, String notes) {
        User member = userRepo.findByEmailIgnoreCase(memberEmail.trim())
            .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "No existe ningún socio con correo: " + memberEmail));
        Plan plan = planRepo.findById(planId)
            .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Plan no encontrado."));

        LocalDate today = LocalDate.now(MX_ZONE);
        PaymentInvoice invoice = invoiceRepo.save(PaymentInvoice.builder()
            .userId(member.getId())
            .concept(plan.getName() + " (Cobro en Recepción)")
            .amountMxn(plan.getPriceMxn())
            .dueDate(today)
            .status("PENDING")
            .build());

        Subscription sub = fulfillPaidInvoice(
            invoice.getId(), member.getId(), plan.getId(),
            paymentMethod == null || paymentMethod.isBlank() ? "CASH_RECEPTION" : paymentMethod,
            null, null, null, false, adminUserId, notes
        );
        return SubscriptionDTO.from(sub);
    }

    private Subscription fulfillPaidInvoice(
            UUID invoiceId, UUID userId, UUID planId, String paymentMethod,
            String stripeCustomerId, String stripeSubscriptionId, String stripePaymentIntentId,
            boolean autoRenew, UUID recordedByUserId, String notes) {

        PaymentInvoice invoice = invoiceRepo.findById(invoiceId)
            .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Factura no encontrada."));

        Plan plan = planRepo.findById(planId)
            .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Plan no encontrado."));

        LocalDate today = LocalDate.now(MX_ZONE);

        Subscription sub = subscriptionRepo.findByUserIdOrderByCurrentPeriodEndDesc(userId).stream()
            .filter(s -> s.getPlan().getId().equals(planId))
            .findFirst()
            .orElseGet(() -> Subscription.builder()
                .userId(userId)
                .plan(plan)
                .billingAnchorDay((short) today.getDayOfMonth())
                .currentPeriodStart(today)
                .currentPeriodEnd(today)
                .build());

        LocalDate baseStart = sub.getCurrentPeriodEnd() != null && sub.getCurrentPeriodEnd().isAfter(today)
            ? sub.getCurrentPeriodEnd()
            : today;
        LocalDate nextEnd = baseStart.plusMonths(1);

        sub.setStatus("ACTIVE");
        sub.setAutoRenew(autoRenew);
        sub.setCurrentPeriodStart(baseStart);
        sub.setCurrentPeriodEnd(nextEnd);
        if (sub.getId() == null) {
            sub.setBillingAnchorDay((short) today.getDayOfMonth());
        }
        if (stripeCustomerId != null) sub.setStripeCustomerId(stripeCustomerId);
        if (stripeSubscriptionId != null) sub.setStripeSubscriptionId(stripeSubscriptionId);
        sub = subscriptionRepo.save(sub);

        if (!"PAID".equals(invoice.getStatus())) {
            invoice.setSubscriptionId(sub.getId());
            invoice.setStatus("PAID");
            invoice.setPaymentMethod(paymentMethod);
            invoice.setStripePaymentIntentId(stripePaymentIntentId);
            invoice.setPaidAt(Instant.now());
            invoice.setRecordedByUserId(recordedByUserId);
            invoice.setNotes(notes);
            invoiceRepo.save(invoice);
        }

        return sub;
    }

    /**
     * Job diario (9:00 AM CDMX): envía aviso vía NotificationPort 3 días antes y el día de corte.
     */
    @Scheduled(cron = "0 0 9 * * *", zone = "America/Mexico_City")
    @Transactional(readOnly = true)
    public void scanUpcomingRenewals() {
        LocalDate today = LocalDate.now(MX_ZONE);
        LocalDate inThreeDays = today.plusDays(3);
        List<Subscription> dueSoon = subscriptionRepo.findByStatusAndCurrentPeriodEndIn(
            "ACTIVE", List.of(today, inThreeDays)
        );
        for (Subscription sub : dueSoon) {
            if (sub.isAutoRenew()) continue;
            userRepo.findById(sub.getUserId()).ifPresent(u -> {
                if (u.getPhoneWhatsapp() != null && !u.getPhoneWhatsapp().isBlank()) {
                    String when = sub.getCurrentPeriodEnd().equals(today) ? "HOY" : "en 3 días (" + sub.getCurrentPeriodEnd() + ")";
                    notificationPort.sendWhatsAppMessage(
                        u.getPhoneWhatsapp(),
                        "Hola " + u.getFullName() + ", tu " + sub.getPlan().getName()
                            + " en Infierno Dome vence " + when + ". Renueva por SPEI/tarjeta en "
                            + frontendUrl + "/planes o en recepción."
                    );
                }
            });
        }
    }

    private InvoiceDTO toInvoiceDTO(PaymentInvoice i, User u) {
        return new InvoiceDTO(
            i.getId(), i.getUserId(),
            u != null ? u.getFullName() : "Socio",
            u != null ? u.getEmail() : "",
            i.getConcept(), i.getAmountMxn(), i.getDueDate(),
            i.getStatus(), i.getPaymentMethod(), i.getPaidAt()
        );
    }
}
