package com.hospital.medicalrecord.client;

import com.hospital.medicalrecord.dto.PatientDTO;
import org.springframework.stereotype.Component;

@Component
public class PatientClientFallback implements PatientClient {

    @Override
    public PatientDTO getPatientById(Long id) {
        PatientDTO fallback = new PatientDTO();
        fallback.setId(id);
        fallback.setNom("Patient indisponible");
        fallback.setPrenom("Service down");
        return fallback;
    }
}
