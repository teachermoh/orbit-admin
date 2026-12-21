package com.example.OrbitSchoolManagement.repository;

import org.springframework.data.jpa.repository.JpaRepository;

import com.example.OrbitSchoolManagement.model.Course;

public interface CourseRepository extends JpaRepository<Course, Integer> {
    
}
