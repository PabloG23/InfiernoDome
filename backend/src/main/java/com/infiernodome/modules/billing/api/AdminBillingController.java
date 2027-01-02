package com.infiernodome.modules.billing.api;

import com.infiernodome.modules.billing.service.BillingService;
import com.infiernodome.shared.exception.ApiException;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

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
        String paymentMethod, // CASH_RECEPTION | TRANSFER_MANUAL | CARD_TERMINAL
        String notes
    ) {}

    @GetMapping("/invoices")
    public ResponseEntity<List<BillingService.InvoiceDTO>> recentInvoices() {
        return ResponseEntity.ok(billingService.listAllRecentInvoices());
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
