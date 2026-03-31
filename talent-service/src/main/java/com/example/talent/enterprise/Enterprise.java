package com.example.talent.enterprise;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

import java.time.LocalDateTime;

@Entity
@Table(name = "enterprise")
@Getter
@Setter
public class Enterprise {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(unique = true, length = 32, nullable = false)
    private String code; // ENT001

    @Column(nullable = false, length = 100)
    private String name;

    @Column(length = 32)
    private String industry;

    @Column(length = 32)
    private String city;

    @Column(length = 8)
    private String level;

    private Integer internJobCount;
    private Integer fullTimeJobCount;

    @Column(length = 16)
    private String cooperationStatus;

    @Column(length = 8)
    private String enableStatus;

    @Column(length = 64)
    private String owner;

    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}

