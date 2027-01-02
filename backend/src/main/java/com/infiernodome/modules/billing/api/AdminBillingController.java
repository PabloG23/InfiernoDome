package com.infiernodome.modules.billing.api;

import com.infiernodome.modules.auth.api.AuthController;
import com.infiernodome.modules.auth.domain.User;
import com.infiernodome.modules.billing.service.BillingService;
import com.infiernodome.shared.exception.ApiException;
import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/admin/billing")
@PreAuthorize("hasRole('ADMIN')")
@RequiredArgsConstructor
public class AdminBillingController {

    private final BillingService billingService;

    public record ReceptionPaymentRequest(
        @NotBlank @Email String memberEmail,
        @NotNull UUID planId,
        String paymentMethod,
        String notes
    ) {}

    public record CreatePlanRequest(
        String vertical,
        UUID disciplineId,
        @NotBlank String name,
        String description,
        @NotNull @DecimalMin("1.00") BigDecimal priceMxn
    ) {}

    public record QuickMemberRequest(
        @NotBlank String fullName,
        @NotBlank @Email String email,
        String phoneWhatsapp,
        @NotBlank @Size(min = 6) String password
    ) {}

    @GetMapping("/invoices")
    public ResponseEntity<List<BillingService.InvoiceDTO>> recentInvoices() {
        return ResponseEntity.ok(billingService.listAllRecentInvoices());
    }

    @GetMapping("/expiring")
    public ResponseEntity<List<BillingService.ExpiringSubscriptionDTO>> expiring(
            @RequestParam(defaultValue = "5") int withinDays) {
        return ResponseEntity.ok(billingService.listExpiringOrOverdue(withinDays));
    }

    @PostMapping("/plans")
    public ResponseEntity<BillingService.PlanDTO> createPlan(@Valid @RequestBody CreatePlanRequest req) {
        return ResponseEntity.status(HttpStatus.CREATED).body(
            billingService.createPlan(req.vertical(), req.disciplineId(), req.name(), req.description(), req.priceMxn())
        );
    }

    @PostMapping("/quick-member")
    public ResponseEntity<AuthController.UserProfileDTO> quickCreateMember(
            @Valid @RequestBody QuickMemberRequest req) {
        User created = billingService.quickCreateMember(
            req.fullName(), req.email(), req.phoneWhatsapp(), req.password()
        );
        return ResponseEntity.status(HttpStatus.CREATED).body(AuthController.UserProfileDTO.from(created));
    }

    @PostMapping("/record-payment")
    public ResponseEntity<BillingService.SubscriptionDTO> recordPayment(
            @Valid @RequestBody ReceptionPaymentRequest req,
            Authentication auth) {
        if (auth == null || !(auth.getPrincipal() instanceof UUID adminId)) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "Sesión no válida.");
        }
        return ResponseEntity.status(HttpStatus.CREATED).body(
            billingService.recordReceptionPayment(
                adminId, req.memberEmail(), req.planId(), req.paymentMethod(), req.notes()
            )
        );
    }
}
