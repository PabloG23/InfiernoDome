package com.infiernodome.modules.classes.api;

import com.infiernodome.modules.classes.service.ClassesService;
import com.infiernodome.shared.exception.ApiException;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/classes")
@RequiredArgsConstructor
public class MemberClassesController {

    private final ClassesService classesService;

    @PostMapping("/sessions/{sessionId}/book")
    public ResponseEntity<ClassesService.BookingDTO> bookSession(
            @PathVariable UUID sessionId,
            Authentication auth) {
        UUID userId = requireUserId(auth);
        return ResponseEntity.status(HttpStatus.CREATED)
            .body(classesService.bookSession(sessionId, userId));
    }

    @DeleteMapping("/bookings/{bookingId}")
    public ResponseEntity<Void> cancelBooking(
            @PathVariable UUID bookingId,
            Authentication auth) {
        UUID userId = requireUserId(auth);
        classesService.cancelBooking(bookingId, userId);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/my-bookings")
    public ResponseEntity<List<ClassesService.BookingDTO>> myBookings(Authentication auth) {
        UUID userId = requireUserId(auth);
        return ResponseEntity.ok(classesService.listMyBookings(userId));
    }

    private UUID requireUserId(Authentication auth) {
        if (auth == null || !(auth.getPrincipal() instanceof UUID userId)) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "Debes iniciar sesión para continuar.");
        }
        return userId;
    }
}
