package com.infiernodome.modules.classes.persistence;

import com.infiernodome.modules.classes.domain.ClassDiscipline;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface ClassDisciplineRepository extends JpaRepository<ClassDiscipline, UUID> {
    List<ClassDiscipline> findByActiveTrueOrderByNameAsc();
    Optional<ClassDiscipline> findBySlug(String slug);
}
