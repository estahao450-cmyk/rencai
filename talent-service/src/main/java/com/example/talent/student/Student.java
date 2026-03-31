package com.example.talent.student;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "student")
@Getter
@Setter
public class Student {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(unique = true, length = 32, nullable = false)
    private String code; // STU001

    private String name;
    private String phone;
    private String school;
    private String major;
    private String grade;
    private String level;
    private String intentionCity;
    private String intentionJobType;
    private String intentionJob;
    private Boolean acceptContact;
    private LocalDate entryTime;

    private String languageAbility;
    @Column(columnDefinition = "TEXT")
    private String skillAttachments;   // JSON/分隔字符串
    @Column(columnDefinition = "TEXT")
    private String internshipHistory;
    @Column(columnDefinition = "TEXT")
    private String campusPractice;
    @Column(columnDefinition = "TEXT")
    private String careerCognition;

    @Column(columnDefinition = "TEXT")
    private String skills;     // JSON 数组
    @Column(columnDefinition = "TEXT")
    private String interests;  // JSON 数组

    private String status;
    private String creator;
    private LocalDateTime updatedAt;
}

