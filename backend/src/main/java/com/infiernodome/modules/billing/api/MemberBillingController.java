package com.infiernodome.modules.billing.api;

import com.infiernodome.modules.billing.service.BillingService;
import com.infiernodome.shared.exception.ApiException;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/billing")
@RequiredArgsConstructor
public class MemberBillingController {

    private final BillingService billingService;

    public record CheckoutRequest(
        @NotNull UUID planId,
        String paymentOption // AUTO_CARD | MANUAL_SPEI_OR_CARD
    ) {}

    @GetMapping("/my-subscriptions")
    public ResponseEntity<List<BillingService.SubscriptionDTO>> mySubscriptions(Authentication auth) {
        return ResponseEntity.ok(billingService.listMySubscriptions(requireUserId(auth)));
    }

    @GetMapping("/my-invoices")
    public ResponseEntity<List<BillingService.InvoiceDTO>> myInvoices(Authentication auth) {
        return ResponseEntity.ok(billingService.listMyInvoices(requireUserId(auth)));
    }

    @PostMapping("/checkout")
    public ResponseEntity<BillingService.CheckoutResponse> checkout(
            @Valid @RequestBody CheckoutRequest req,
            Authentication auth) {
        return ResponseEntity.ok(billingService.createStripeCheckout(
            requireUserId(auth), req.planId(), req.paymentOption()
        ));
    }

    private UUID requireUserId(Authentication auth) {
        if (auth == null || !(auth.getPrincipal() instanceof UUID userId)) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "Debes iniciar sesión.");
        }
        return userId;
    }
}
