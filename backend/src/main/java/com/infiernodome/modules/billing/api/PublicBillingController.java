package com.infiernodome.modules.billing.api;

import com.infiernodome.modules.billing.service.BillingService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/public/billing")
@RequiredArgsConstructor
public class PublicBillingController {

    private final BillingService billingService;

    @GetMapping("/plans")
    public ResponseEntity<List<BillingService.PlanDTO>> listPlans(
            @RequestParam(required = false) String vertical) {
        return ResponseEntity.ok(billingService.listActivePlans(vertical));
    }
}
