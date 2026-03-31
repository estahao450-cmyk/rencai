package com.example.talent.job;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface JobRepository extends JpaRepository<Job, Long> {
    Optional<Job> findByCode(String code);
    List<Job> findByEnterprise_Code(String enterpriseCode);
    void deleteByCode(String code);
}

