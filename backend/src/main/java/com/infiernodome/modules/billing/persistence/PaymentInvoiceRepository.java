package com.infiernodome.modules.billing.persistence;

import com.infiernodome.modules.billing.domain.PaymentInvoice;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface PaymentInvoiceRepository extends JpaRepository<PaymentInvoice, UUID> {
    List<PaymentInvoice> findByUserIdOrderByCreatedAtDesc(UUID userId);
    List<PaymentInvoice> findTop50ByOrderByCreatedAtDesc();
    Optional<PaymentInvoice> findByStripePaymentIntentId(String paymentIntentId);
}
