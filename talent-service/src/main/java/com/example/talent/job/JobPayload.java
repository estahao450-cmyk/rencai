package com.example.talent.job;

import com.example.talent.enterprise.Enterprise;
import com.example.talent.enterprise.EnterpriseRepository;
import lombok.Data;

import java.time.LocalDate;

@Data
public class JobPayload {

    private String enterpriseCode;
    private String city;
    private String name;
    private String type;
    private Integer count;
    private String publisher;
    private LocalDate publishDate;
    private String status;
    private String professionalRequirements;
    private String skillRequirements;
    private LocalDate internStart;
    private LocalDate internEnd;
    private Boolean canConvert;
    private String owner;
    private String source;
    private String recommender;

    public Job toEntity(Enterprise enterprise) {
        Job j = new Job();
        j.setEnterprise(enterprise);
        applyTo(j);
        return j;
    }

    public void apply(Job j, EnterpriseRepository entRepo) {
        if (enterpriseCode != null && !enterpriseCode.isBlank()) {
            Enterprise ent = entRepo.findByCode(enterpriseCode).orElseThrow();
            j.setEnterprise(ent);
        }
        applyTo(j);
    }

    private void applyTo(Job j) {
        j.setCity(city);
        j.setName(name);
        j.setType(type);
        j.setCount(count);
        j.setPublisher(publisher);
        j.setPublishDate(publishDate);
        j.setStatus(status);
        j.setProfessionalRequirements(professionalRequirements);
        j.setSkillRequirements(skillRequirements);
        j.setInternStart(internStart);
        j.setInternEnd(internEnd);
        j.setCanConvert(canConvert);
        j.setOwner(owner);
        j.setSource(source);
        j.setRecommender(recommender);
    }
}

