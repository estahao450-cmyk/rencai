package com.example.talent.enterprise;

import lombok.Data;

import java.time.LocalDateTime;

@Data
public class EnterpriseDto {

    private String code;
    private String name;
    private String industry;
    private String city;
    private String level;
    private Integer internJobCount;
    private Integer fullTimeJobCount;
    private String cooperationStatus;
    private String enableStatus;
    private String owner;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;

    public static EnterpriseDto from(Enterprise e) {
        EnterpriseDto dto = new EnterpriseDto();
        dto.setCode(e.getCode());
        dto.setName(e.getName());
        dto.setIndustry(e.getIndustry());
        dto.setCity(e.getCity());
        dto.setLevel(e.getLevel());
        dto.setInternJobCount(e.getInternJobCount());
        dto.setFullTimeJobCount(e.getFullTimeJobCount());
        dto.setCooperationStatus(e.getCooperationStatus());
        dto.setEnableStatus(e.getEnableStatus());
        dto.setOwner(e.getOwner());
        dto.setCreatedAt(e.getCreatedAt());
        dto.setUpdatedAt(e.getUpdatedAt());
        return dto;
    }

    public Enterprise toEntity() {
        Enterprise e = new Enterprise();
        e.setCode(this.code);
        e.setName(this.name);
        e.setIndustry(this.industry);
        e.setCity(this.city);
        e.setLevel(this.level);
        e.setInternJobCount(this.internJobCount);
        e.setFullTimeJobCount(this.fullTimeJobCount);
        e.setCooperationStatus(this.cooperationStatus);
        e.setEnableStatus(this.enableStatus);
        e.setOwner(this.owner);
        e.setCreatedAt(this.createdAt);
        e.setUpdatedAt(this.updatedAt);
        return e;
    }
}

