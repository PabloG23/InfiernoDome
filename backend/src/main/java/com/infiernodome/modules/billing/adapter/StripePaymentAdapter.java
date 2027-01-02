package com.infiernodome.modules.billing.adapter;

import com.infiernodome.modules.billing.port.PaymentGatewayPort;
import com.infiernodome.shared.exception.ApiException;
import com.stripe.Stripe;
import com.stripe.model.Customer;
import com.stripe.model.Event;
import com.stripe.model.checkout.Session;
import com.stripe.net.Webhook;
import com.stripe.param.CustomerCreateParams;
import com.stripe.param.checkout.SessionCreateParams;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.util.Map;
import java.util.Optional;

/**
 * Adaptador oficial de Stripe México (Suscripción Tarjeta + Pago Único SPEI/Tarjeta).
 * Ninguna clase fuera de este adaptador importa com.stripe.*.
 */
@Slf4j
@Component
public class StripePaymentAdapter implements PaymentGatewayPort {

    @Value("${app.stripe.secret-key:}")
    private String stripeSecretKey;

    @Value("${app.stripe.webhook-secret:}")
    private String stripeWebhookSecret;

    @Override
    public CheckoutResult createCheckoutSession(CheckoutCommand cmd) {
        if (stripeSecretKey == null || stripeSecretKey.isBlank()) {
            throw new ApiException(
                HttpStatus.SERVICE_UNAVAILABLE,
                "Los pagos en línea estarán disponibles muy pronto. Por ahora puedes activar tu mensualidad directamente en recepción."
            );
        }

        try {
            Stripe.apiKey = stripeSecretKey;
            String customerId = cmd.existingCustomerId();
            if (customerId == null || customerId.isBlank()) {
                Customer customer = Customer.create(CustomerCreateParams.builder()
                    .setEmail(cmd.customerEmail())
                    .setName(cmd.customerName())
                    .build());
                customerId = customer.getId();
            }

            long unitAmountCents = cmd.amountMxn().multiply(BigDecimal.valueOf(100)).longValueExact();

            SessionCreateParams.Builder builder = SessionCreateParams.builder()
                .setCustomer(customerId)
                .setSuccessUrl(cmd.successUrl())
                .setCancelUrl(cmd.cancelUrl())
                .putAllMetadata(cmd.metadata());

            if (cmd.recurringCard()) {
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
                                .setName(cmd.productName())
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
                                .setName(cmd.productName())
                                .build())
                            .build())
                        .build());
            }

            Session session = Session.create(builder.build());
            return new CheckoutResult(session.getUrl(), customerId);
        } catch (ApiException ex) {
            throw ex;
        } catch (Exception ex) {
            log.error("Error creando Stripe Checkout Session", ex);
            throw new ApiException(HttpStatus.BAD_GATEWAY, "No pudimos iniciar el pago en este momento. Intenta de nuevo en unos segundos.");
        }
    }

    @Override
    public Optional<VerifiedWebhookEvent> verifyAndParseWebhook(String payload, String signatureHeader) {
        if (stripeWebhookSecret == null || stripeWebhookSecret.isBlank()) {
            throw new ApiException(HttpStatus.SERVICE_UNAVAILABLE, "El servicio de confirmación de pagos no está activo todavía.");
        }

        Event event;
        try {
            event = Webhook.constructEvent(payload, signatureHeader, stripeWebhookSecret);
        } catch (Exception e) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "No se pudo validar la confirmación del pago.");
        }

        if ("checkout.session.completed".equals(event.getType())) {
            Session session = (Session) event.getDataObjectDeserializer().getObject().orElse(null);
            if (session == null) return Optional.empty();
            String method = session.getPaymentMethodTypes() != null
                && session.getPaymentMethodTypes().contains("customer_balance")
                ? "STRIPE_SPEI"
                : "STRIPE_CARD";
            return Optional.of(new VerifiedWebhookEvent(
                event.getType(),
                session.getPaymentStatus(),
                session.getCustomer(),
                session.getSubscription(),
                session.getPaymentIntent(),
                method,
                session.getMetadata() != null ? session.getMetadata() : Map.of()
            ));
        }

        return Optional.of(new VerifiedWebhookEvent(event.getType(), null, null, null, null, null, Map.of()));
    }
}
