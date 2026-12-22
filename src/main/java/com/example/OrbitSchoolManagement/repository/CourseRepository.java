package com.example.OrbitSchoolManagement.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.example.OrbitSchoolManagement.model.Course;

public interface CourseRepository extends JpaRepository<Course, Integer> {
    long countByStatus(String status);

    @Query("SELECT COALESCE(SUM(c.capacity), 0) FROM Course c WHERE c.status = :status")

    Long sumCapacityByStatus(@Param("status") String status);

}