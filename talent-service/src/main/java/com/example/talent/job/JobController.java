package com.example.talent.job;

import com.example.talent.enterprise.Enterprise;
import com.example.talent.enterprise.EnterpriseRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.List;

@RestController
@RequestMapping("/api/jobs")
@RequiredArgsConstructor
public class JobController {

    private final JobRepository jobRepo;
    private final EnterpriseRepository entRepo;

    @GetMapping
    public List<Job> list(@RequestParam(required = false) String enterpriseCode) {
        if (enterpriseCode != null && !enterpriseCode.isBlank()) {
            return jobRepo.findByEnterprise_Code(enterpriseCode);
        }
        return jobRepo.findAll();
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Job create(@RequestBody JobPayload payload) {
        Enterprise ent = entRepo.findByCode(payload.getEnterpriseCode()).orElseThrow();
        Job job = payload.toEntity(ent);
        job.setCode(generateCode());
        job.setCreatedAt(LocalDateTime.now());
        job.setUpdatedAt(LocalDateTime.now());
        return jobRepo.save(job);
    }

    @PutMapping("/{code}")
    public Job update(@PathVariable String code, @RequestBody JobPayload payload) {
        Job job = jobRepo.findByCode(code).orElseThrow();
        payload.apply(job, entRepo);
        job.setUpdatedAt(LocalDateTime.now());
        return jobRepo.save(job);
    }

    @DeleteMapping("/{code}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable String code) {
        jobRepo.deleteByCode(code);
    }

    private String generateCode() {
        long count = jobRepo.count() + 1;
        return "JOB" + String.format("%03d", count);
    }
}

