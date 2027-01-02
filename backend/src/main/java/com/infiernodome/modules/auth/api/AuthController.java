package com.infiernodome.modules.auth.api;

import com.infiernodome.modules.auth.domain.Role;
import com.infiernodome.modules.auth.domain.User;
import com.infiernodome.modules.auth.persistence.UserRepository;
import com.infiernodome.modules.auth.security.JwtService;
import com.infiernodome.shared.exception.ApiException;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;

import java.util.Set;
import java.util.UUID;

@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
public class AuthController {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;

    public record RegisterRequest(
        @NotBlank String fullName,
        @NotBlank @Email String email,
        String phoneWhatsapp,
        @NotBlank @Size(min = 6) String password
    ) {}

    public record LoginRequest(
        @NotBlank @Email String email,
        @NotBlank String password
    ) {}

    public record UserProfileDTO(
        UUID id,
        String fullName,
        String email,
        String phoneWhatsapp,
        String qrMemberCode,
        boolean trialClassUsed,
        Set<Role> roles
    ) {
        public static UserProfileDTO from(User u) {
            return new UserProfileDTO(
                u.getId(), u.getFullName(), u.getEmail(),
                u.getPhoneWhatsapp(), u.getQrMemberCode(),
                u.isTrialClassUsed(), u.getRoles()
            );
        }
    }

    public record AuthResponse(String token, UserProfileDTO user) {}

    @PostMapping("/register")
    public ResponseEntity<AuthResponse> register(@Valid @RequestBody RegisterRequest req) {
        if (userRepository.existsByEmailIgnoreCase(req.email())) {
            throw new ApiException(HttpStatus.CONFLICT, "Ya existe una cuenta registrada con ese correo.");
        }

        User user = User.builder()
            .fullName(req.fullName().trim())
            .email(req.email().trim().toLowerCase())
            .phoneWhatsapp(req.phoneWhatsapp())
            .passwordHash(passwordEncoder.encode(req.password()))
            .roles(Set.of(Role.MEMBER))
            .active(true)
            .build();

        user = userRepository.save(user);
        return ResponseEntity.status(HttpStatus.CREATED)
            .body(new AuthResponse(jwtService.generateToken(user), UserProfileDTO.from(user)));
    }

    @PostMapping("/login")
    public ResponseEntity<AuthResponse> login(@Valid @RequestBody LoginRequest req) {
        User user = userRepository.findByEmailIgnoreCase(req.email().trim())
            .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "Correo o contraseña incorrectos."));

        if (!user.isActive() || !passwordEncoder.matches(req.password(), user.getPasswordHash())) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "Correo o contraseña incorrectos.");
        }

        return ResponseEntity.ok(new AuthResponse(jwtService.generateToken(user), UserProfileDTO.from(user)));
    }

    @GetMapping("/me")
    public ResponseEntity<UserProfileDTO> me(Authentication authentication) {
        if (authentication == null || !(authentication.getPrincipal() instanceof UUID userId)) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "Sesión no válida.");
        }
        User user = userRepository.findById(userId)
            .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Usuario no encontrado."));
        return ResponseEntity.ok(UserProfileDTO.from(user));
    }
}
