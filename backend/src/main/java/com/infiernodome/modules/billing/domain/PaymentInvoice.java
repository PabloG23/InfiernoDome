package com.infiernodome.modules.billing.domain;

import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;

@Entity
@Table(name = "payment_invoices")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class PaymentInvoice {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(name = "subscription_id")
    private UUID subscriptionId;

    @Column(name = "user_id", nullable = false)
    private UUID userId;

    @Column(nullable = false, length = 200)
    private String concept;

    @Column(name = "amount_mxn", nullable = false, precision = 10, scale = 2)
    private BigDecimal amountMxn;

    @Column(name = "due_date", nullable = false)
    private LocalDate dueDate;

    @Column(nullable = false, length = 24)
    @Builder.Default
    private String status = "PENDING"; // PENDING | PAID | OVERDUE | VOID

    @Column(name = "payment_method", length = 32)
    private String paymentMethod; // STRIPE_SPEI | STRIPE_CARD | CASH_RECEPTION | TRANSFER_MANUAL | CARD_TERMINAL

    @Column(name = "stripe_payment_intent_id", length = 120)
    private String stripePaymentIntentId;

    @Column(name = "stripe_payment_link_url", length = 500)
    private String stripePaymentLinkUrl;

    @Column(name = "paid_at")
    private Instant paidAt;

    @Column(name = "recorded_by_user_id")
    private UUID recordedByUserId;

    @Column(name = "last_reminder_sent_at")
    private Instant lastReminderSentAt;

    @Column(columnDefinition = "TEXT")
    private String notes;

    @Column(name = "created_at", nullable = false, updatable = false)
    @Builder.Default
    private Instant createdAt = Instant.now();
}
