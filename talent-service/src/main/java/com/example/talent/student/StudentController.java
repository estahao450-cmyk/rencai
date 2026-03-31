package com.example.talent.student;

import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.List;

@RestController
@RequestMapping("/api/students")
@RequiredArgsConstructor
public class StudentController {

    private final StudentRepository repo;

    @GetMapping
    public List<Student> list(@RequestParam(required = false) String status) {
        if (status != null && !status.isBlank()) {
            return repo.findByStatus(status);
        }
        return repo.findAll();
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Student create(@RequestBody Student student) {
        student.setCode(generateCode());
        student.setUpdatedAt(LocalDateTime.now());
        return repo.save(student);
    }

    @PutMapping("/{code}")
    public Student update(@PathVariable String code, @RequestBody Student payload) {
        Student s = repo.findByCode(code).orElseThrow();
        s.setName(payload.getName());
        s.setPhone(payload.getPhone());
        s.setSchool(payload.getSchool());
        s.setMajor(payload.getMajor());
        s.setGrade(payload.getGrade());
        s.setLevel(payload.getLevel());
        s.setIntentionCity(payload.getIntentionCity());
        s.setIntentionJobType(payload.getIntentionJobType());
        s.setIntentionJob(payload.getIntentionJob());
        s.setAcceptContact(payload.getAcceptContact());
        s.setEntryTime(payload.getEntryTime());
        s.setLanguageAbility(payload.getLanguageAbility());
        s.setSkillAttachments(payload.getSkillAttachments());
        s.setInternshipHistory(payload.getInternshipHistory());
        s.setCampusPractice(payload.getCampusPractice());
        s.setCareerCognition(payload.getCareerCognition());
        s.setSkills(payload.getSkills());
        s.setInterests(payload.getInterests());
        s.setStatus(payload.getStatus());
        s.setCreator(payload.getCreator());
        s.setUpdatedAt(LocalDateTime.now());
        return repo.save(s);
    }

    @DeleteMapping("/{code}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable String code) {
        repo.deleteByCode(code);
    }

    private String generateCode() {
        long count = repo.count() + 1;
        return "STU" + String.format("%03d", count);
    }
}

