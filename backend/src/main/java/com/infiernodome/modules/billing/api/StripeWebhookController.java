package com.infiernodome.modules.billing.api;

import com.infiernodome.modules.billing.service.BillingService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/webhooks")
@RequiredArgsConstructor
public class StripeWebhookController {

    private final BillingService billingService;

    @PostMapping("/stripe")
    public ResponseEntity<String> handleStripe(
            @RequestBody String payload,
            @RequestHeader(value = "Stripe-Signature", required = false) String sigHeader) {
        billingService.handleStripeWebhook(payload, sigHeader);
        return ResponseEntity.ok("received");
    }
}
