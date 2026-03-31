package com.example.talent.enterprise;

import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.List;

@RestController
@RequestMapping("/api/enterprises")
@RequiredArgsConstructor
public class EnterpriseController {

    private final EnterpriseRepository repo;

    @GetMapping
    public List<EnterpriseDto> list() {
        return repo.findAll().stream().map(EnterpriseDto::from).toList();
    }

    @GetMapping("/{code}")
    public EnterpriseDto get(@PathVariable String code) {
        Enterprise ent = repo.findByCode(code).orElseThrow();
        return EnterpriseDto.from(ent);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public EnterpriseDto create(@RequestBody EnterpriseDto dto) {
        Enterprise ent = dto.toEntity();
        ent.setCode(generateCode());
        ent.setCreatedAt(LocalDateTime.now());
        ent.setUpdatedAt(LocalDateTime.now());
        Enterprise saved = repo.save(ent);
        return EnterpriseDto.from(saved);
    }

    @PutMapping("/{code}")
    public EnterpriseDto update(@PathVariable String code, @RequestBody EnterpriseDto dto) {
        Enterprise ent = repo.findByCode(code).orElseThrow();
        ent.setName(dto.getName());
        ent.setIndustry(dto.getIndustry());
        ent.setCity(dto.getCity());
        ent.setLevel(dto.getLevel());
        ent.setInternJobCount(dto.getInternJobCount());
        ent.setFullTimeJobCount(dto.getFullTimeJobCount());
        ent.setCooperationStatus(dto.getCooperationStatus());
        ent.setEnableStatus(dto.getEnableStatus());
        ent.setOwner(dto.getOwner());
        ent.setUpdatedAt(LocalDateTime.now());
        return EnterpriseDto.from(repo.save(ent));
    }

    @DeleteMapping("/{code}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable String code) {
        repo.deleteByCode(code);
    }

    private String generateCode() {
        long count = repo.count() + 1;
        return "ENT" + String.format("%03d", count);
    }
}

