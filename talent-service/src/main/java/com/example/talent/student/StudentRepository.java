package com.example.talent.student;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface StudentRepository extends JpaRepository<Student, Long> {
    Optional<Student> findByCode(String code);
    List<Student> findByStatus(String status);
    void deleteByCode(String code);
}

