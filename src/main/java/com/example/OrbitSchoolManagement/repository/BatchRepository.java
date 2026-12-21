package com.example.OrbitSchoolManagement.repository;

import org.springframework.data.jpa.repository.JpaRepository;

import com.example.OrbitSchoolManagement.model.Batch;

public interface BatchRepository extends JpaRepository<Batch, Integer> {
    
}
