package com.infiernodome.modules.billing.persistence;

import com.infiernodome.modules.billing.domain.Plan;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface PlanRepository extends JpaRepository<Plan, UUID> {
    List<Plan> findByActiveTrueOrderByPriceMxnAsc();
    List<Plan> findByVerticalAndActiveTrueOrderByPriceMxnAsc(String vertical);
}
