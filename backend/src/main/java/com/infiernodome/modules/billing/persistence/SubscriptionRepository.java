package com.infiernodome.modules.billing.persistence;

import com.infiernodome.modules.billing.domain.Subscription;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface SubscriptionRepository extends JpaRepository<Subscription, UUID> {
    List<Subscription> findByUserIdOrderByCurrentPeriodEndDesc(UUID userId);
    List<Subscription> findByUserIdAndStatus(UUID userId, String status);
    Optional<Subscription> findByStripeSubscriptionId(String stripeSubscriptionId);
    List<Subscription> findByStatusAndCurrentPeriodEndIn(String status, List<LocalDate> dates);
}
