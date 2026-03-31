package com.example.talent.job;

import com.example.talent.enterprise.Enterprise;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "job")
@Getter
@Setter
public class Job {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(unique = true, length = 32, nullable = false)
    private String code; // JOB001

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "enterprise_id", nullable = false)
    private Enterprise enterprise;

    @Column(length = 32)
    private String city;

    @Column(length = 100)
    private String name;

    @Column(length = 16)
    private String type;  // 实习岗位 / 正式岗位

    private Integer count;

    @Column(length = 64)
    private String publisher;

    private LocalDate publishDate;

    @Column(length = 16)
    private String status;

    @Column(columnDefinition = "TEXT")
    private String professionalRequirements;

    @Column(columnDefinition = "TEXT")
    private String skillRequirements;

    private LocalDate internStart;
    private LocalDate internEnd;
    private Boolean canConvert;
    private String owner;
    private String source;
    private String recommender;

    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}

