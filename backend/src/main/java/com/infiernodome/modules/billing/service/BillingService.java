package com.infiernodome.modules.billing.service;

import com.infiernodome.modules.auth.domain.User;
import com.infiernodome.modules.auth.persistence.UserRepository;
import com.infiernodome.modules.billing.domain.PaymentInvoice;
import com.infiernodome.modules.billing.domain.Plan;
import com.infiernodome.modules.billing.domain.Subscription;
import com.infiernodome.modules.billing.persistence.PaymentInvoiceRepository;
import com.infiernodome.modules.billing.persistence.PlanRepository;
import com.infiernodome.modules.billing.persistence.SubscriptionRepository;
import com.infiernodome.shared.exception.ApiException;
import com.stripe.Stripe;
import com.stripe.model.Customer;
import com.stripe.model.Event;
import com.stripe.model.checkout.Session;
import com.stripe.net.Webhook;
import com.stripe.param.CustomerCreateParams;
import com.stripe.param.checkout.SessionCreateParams;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Slf4j
@Service
@RequiredArgsConstructor
public class BillingService {

    private static final ZoneId MX_ZONE = ZoneId.of("America/Mexico_City");

    private final PlanRepository planRepo;
    private final SubscriptionRepository subscriptionRepo;
    private final PaymentInvoiceRepository invoiceRepo;
    private final UserRepository userRepo;
    private final org.springframework.security.crypto.password.PasswordEncoder passwordEncoder;

    @Value("${app.stripe.secret-key:}")
    private String stripeSecretKey;

    @Value("${app.stripe.webhook-secret:}")
    private String stripeWebhookSecret;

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
            .collect(java.util.stream.Collectors.toMap(User::getId, u -> u));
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
            .collect(java.util.stream.Collectors.toMap(User::getId, u -> u));

        return allActive.stream().map(s -> {
            User u = users.get(s.getUserId());
            long daysLeft = java.time.temporal.ChronoUnit.DAYS.between(today, s.getCurrentPeriodEnd());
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
            .roles(java.util.Set.of(com.infiernodome.modules.auth.domain.Role.MEMBER))
            .active(true)
            .build());
    }

    /**
     * Crea una Stripe Checkout Session en dos modalidades:
     * - AUTO_CARD: Cargo recurrente domiciliado en tarjeta (mode=SUBSCRIPTION)
     * - MANUAL_SPEI_OR_CARD: Pago único del mes actual con SPEI ($7 MXN + IVA) o Tarjeta sin domiciliar (mode=PAYMENT)
     */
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

        if (stripeSecretKey == null || stripeSecretKey.isBlank()) {
            throw new ApiException(
                HttpStatus.SERVICE_UNAVAILABLE,
                "Stripe aún no tiene STRIPE_SECRET_KEY configurado en este entorno. El staff puede activar tu plan desde Caja en Recepción (/admin/caja)."
            );
        }

        try {
            Stripe.apiKey = stripeSecretKey;
            String customerId = resolveOrCreateStripeCustomer(user);
            long unitAmountCents = plan.getPriceMxn().multiply(BigDecimal.valueOf(100)).longValueExact();

            SessionCreateParams.Builder builder = SessionCreateParams.builder()
                .setCustomer(customerId)
                .setSuccessUrl(frontendUrl + "/app?pago=ok")
                .setCancelUrl(frontendUrl + "/planes?pago=cancelado")
                .putMetadata("userId", userId.toString())
                .putMetadata("planId", planId.toString())
                .putMetadata("invoiceId", invoice.getId().toString())
                .putMetadata("autoRenew", String.valueOf(autoRenew));

            if (autoRenew) {
                builder.setMode(SessionCreateParams.Mode.SUBSCRIPTION)
                    .addPaymentMethodType(SessionCreateParams.PaymentMethodType.CARD)
                    .addLineItem(SessionCreateParams.LineItem.builder()
                        .setQuantity(1L)
                        .setPriceData(SessionCreateParams.LineItem.PriceData.builder()
                            .setCurrency("mxn")
                            .setUnitAmount(unitAmountCents)
                            .setRecurring(SessionCreateParams.LineItem.PriceData.Recurring.builder()
                                .setInterval(SessionCreateParams.LineItem.PriceData.Recurring.Interval.MONTH)
                                .build())
                            .setProductData(SessionCreateParams.LineItem.PriceData.ProductData.builder()
                                .setName(plan.getName())
                                .build())
                            .build())
                        .build());
            } else {
                builder.setMode(SessionCreateParams.Mode.PAYMENT)
                    .addPaymentMethodType(SessionCreateParams.PaymentMethodType.CARD)
                    .addPaymentMethodType(SessionCreateParams.PaymentMethodType.CUSTOMER_BALANCE)
                    .setPaymentMethodOptions(SessionCreateParams.PaymentMethodOptions.builder()
                        .setCustomerBalance(SessionCreateParams.PaymentMethodOptions.CustomerBalance.builder()
                            .setFundingType(SessionCreateParams.PaymentMethodOptions.CustomerBalance.FundingType.BANK_TRANSFER)
                            .setBankTransfer(SessionCreateParams.PaymentMethodOptions.CustomerBalance.BankTransfer.builder()
                                .setType(SessionCreateParams.PaymentMethodOptions.CustomerBalance.BankTransfer.Type.MX_BANK_TRANSFER)
                                .build())
                            .build())
                        .build())
                    .addLineItem(SessionCreateParams.LineItem.builder()
                        .setQuantity(1L)
                        .setPriceData(SessionCreateParams.LineItem.PriceData.builder()
                            .setCurrency("mxn")
                            .setUnitAmount(unitAmountCents)
                            .setProductData(SessionCreateParams.LineItem.PriceData.ProductData.builder()
                                .setName(plan.getName())
                                .build())
                            .build())
                        .build());
            }

            Session session = Session.create(builder.build());
            invoice.setStripePaymentLinkUrl(session.getUrl());
            invoiceRepo.save(invoice);

            return new CheckoutResponse(session.getUrl(), invoice.getId(), autoRenew ? "SUBSCRIPTION" : "PAYMENT");
        } catch (ApiException ex) {
            throw ex;
        } catch (Exception ex) {
            log.error("Error creando Stripe Checkout Session", ex);
            throw new ApiException(HttpStatus.BAD_GATEWAY, "Error al comunicarse con Stripe: " + ex.getMessage());
        }
    }

    @Transactional
    public void handleStripeWebhook(String payload, String sigHeader) {
        if (stripeWebhookSecret == null || stripeWebhookSecret.isBlank()) {
            throw new ApiException(HttpStatus.SERVICE_UNAVAILABLE, "STRIPE_WEBHOOK_SECRET no configurado.");
        }

        Event event;
        try {
            event = Webhook.constructEvent(payload, sigHeader, stripeWebhookSecret);
        } catch (Exception e) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Firma de Stripe Webhook inválida.");
        }

        switch (event.getType()) {
            case "checkout.session.completed" -> {
                Session session = (Session) event.getDataObjectDeserializer().getObject().orElse(null);
                if (session == null || !"paid".equalsIgnoreCase(session.getPaymentStatus())) {
                    return;
                }
                Map<String, String> meta = session.getMetadata();
                UUID userId = UUID.fromString(meta.get("userId"));
                UUID planId = UUID.fromString(meta.get("planId"));
                UUID invoiceId = UUID.fromString(meta.get("invoiceId"));
                boolean autoRenew = Boolean.parseBoolean(meta.getOrDefault("autoRenew", "false"));

                String method = session.getPaymentMethodTypes() != null && session.getPaymentMethodTypes().contains("customer_balance")
                    ? "STRIPE_SPEI"
                    : "STRIPE_CARD";

                fulfillPaidInvoice(
                    invoiceId, userId, planId, method,
                    session.getCustomer(), session.getSubscription(),
                    session.getPaymentIntent(), autoRenew, null, "Confirmado vía Stripe Webhook"
                );
            }
            case "invoice.paid" -> log.info("Stripe invoice.paid recibido para renovación recurrente.");
            case "invoice.payment_failed" -> log.warn("Stripe invoice.payment_failed recibido: marcar suscripción PAST_DUE y notificar WhatsApp.");
            default -> log.debug("Stripe evento ignorado: {}", event.getType());
        }
    }

    /**
     * Cobro manual en recepción (Efectivo, Transferencia directa o Terminal física).
     * Activa o renueva los 30 días respetando la fecha de corte aniversario.
     */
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

        // Buscar suscripción existente para el mismo plan (o crear nueva con fecha de corte aniversario = hoy)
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

    private String resolveOrCreateStripeCustomer(User user) throws Exception {
        String existing = subscriptionRepo.findByUserIdOrderByCurrentPeriodEndDesc(user.getId()).stream()
            .map(Subscription::getStripeCustomerId)
            .filter(id -> id != null && !id.isBlank())
            .findFirst()
            .orElse(null);
        if (existing != null) return existing;

        Customer customer = Customer.create(CustomerCreateParams.builder()
            .setEmail(user.getEmail())
            .setName(user.getFullName())
            .putMetadata("userId", user.getId().toString())
            .build());
        return customer.getId();
    }

    /**
     * Job diario (9:00 AM CDMX) para detectar vencimientos a 3 días y el día de corte (cadencia anti-spam).
     */
    @Scheduled(cron = "0 0 9 * * *", zone = "America/Mexico_City")
    @Transactional(readOnly = true)
    public void scanUpcomingRenewals() {
        LocalDate today = LocalDate.now(MX_ZONE);
        LocalDate inThreeDays = today.plusDays(3);
        List<Subscription> dueSoon = subscriptionRepo.findByStatusAndCurrentPeriodEndIn(
            "ACTIVE", List.of(today, inThreeDays)
        );
        if (!dueSoon.isEmpty()) {
            log.info("Billing Reminder Job: {} suscripciones por vencer hoy o en 3 días (listas para WhatsApp Cloud API).", dueSoon.size());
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
