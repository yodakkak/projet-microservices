package com.hospital.medicalrecord.controller;

import com.hospital.medicalrecord.client.PatientClient;
import com.hospital.medicalrecord.dto.PatientDTO;
import com.hospital.medicalrecord.model.MedicalRecord;
import com.hospital.medicalrecord.repository.MedicalRecordRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/medical-records")
public class MedicalRecordController {

    @Autowired
    private MedicalRecordRepository medicalRecordRepository;

    @Autowired
    private PatientClient patientClient;

    @PostMapping
    public Map<String, Object> createMedicalRecord(@RequestBody MedicalRecord record) {
        // Verifier que le patient existe (appel resilient avec fallback)
        PatientDTO patient = patientClient.getPatientById(record.getPatientId());

        MedicalRecord saved = medicalRecordRepository.save(record);

        Map<String, Object> response = new HashMap<>();
        response.put("medicalRecord", saved);
        response.put("patient", patient);
        return response;
    }

    @GetMapping
    public List<MedicalRecord> getAllMedicalRecords() {
        return medicalRecordRepository.findAll();
    }

    @GetMapping("/{id}")
    public ResponseEntity<MedicalRecord> getMedicalRecord(@PathVariable Long id) {
        return medicalRecordRepository.findById(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @GetMapping("/patient/{patientId}")
    public Map<String, Object> getMedicalHistory(@PathVariable Long patientId) {
        PatientDTO patient = patientClient.getPatientById(patientId);
        List<MedicalRecord> records = medicalRecordRepository.findByPatientId(patientId);

        Map<String, Object> response = new HashMap<>();
        response.put("patient", patient);
        response.put("records", records);
        return response;
    }
}
