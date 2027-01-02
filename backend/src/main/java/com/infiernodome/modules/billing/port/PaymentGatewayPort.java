package com.infiernodome.modules.billing.port;

import java.math.BigDecimal;
import java.util.Map;
import java.util.Optional;

/**
 * Puerto Hexagonal para pasarelas de pago (Stripe MX hoy; intercambiable por Mercado Pago / Openpay).
 */
public interface PaymentGatewayPort {

    record CheckoutCommand(
        String existingCustomerId,
        String customerEmail,
        String customerName,
        String productName,
        BigDecimal amountMxn,
        boolean recurringCard,
        String successUrl,
        String cancelUrl,
        Map<String, String> metadata
    ) {}

    record CheckoutResult(String checkoutUrl, String customerId) {}

    record VerifiedWebhookEvent(
        String eventType,
        String paymentStatus,
        String customerId,
        String subscriptionId,
        String paymentIntentId,
        String paymentMethodCode,
        Map<String, String> metadata
    ) {}

    CheckoutResult createCheckoutSession(CheckoutCommand command);

    Optional<VerifiedWebhookEvent> verifyAndParseWebhook(String payload, String signatureHeader);
}
