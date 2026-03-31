package com.example.talent.enterprise;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface EnterpriseRepository extends JpaRepository<Enterprise, Long> {
    Optional<Enterprise> findByCode(String code);
    void deleteByCode(String code);
}

