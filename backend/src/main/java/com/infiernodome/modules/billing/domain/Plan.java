package com.infiernodome.modules.billing.domain;

import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "plans")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Plan {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(nullable = false, length = 24)
    private String vertical; // CLASSES | ACADEMY

    @Column(name = "discipline_id")
    private UUID disciplineId; // NULL = pase general, UUID = precio específico por disciplina

    @Column(nullable = false, length = 140)
    private String name;

    @Column(columnDefinition = "TEXT")
    private String description;

    @Column(name = "billing_type", nullable = false, length = 24)
    @Builder.Default
    private String billingType = "MONTHLY"; // MONTHLY | CLASS_PACK | DROP_IN | ONE_TIME

    @Column(name = "price_mxn", nullable = false, precision = 10, scale = 2)
    private BigDecimal priceMxn;

    @Column(name = "included_credits")
    private Integer includedCredits;

    @Column(name = "stripe_price_id", length = 120)
    private String stripePriceId;

    @Column(nullable = false)
    @Builder.Default
    private boolean active = true;

    @Column(name = "created_at", nullable = false, updatable = false)
    @Builder.Default
    private Instant createdAt = Instant.now();
}
