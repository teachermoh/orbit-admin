package com.example.OrbitSchoolManagement.controller;

import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;

@Controller
public class BatchAndCourseController {
    @GetMapping("/admin/batchandcourses") 
    public String viewBatches() {
        return "/admin/batchandcourses";
    }

    @GetMapping("/add/batch")
    public String addBatchForm() {
        return "/admin/add-batch";
    }

    @GetMapping("/add/course")
    public String addCourseForm() {
        return "/admin/add-course";
    }
}
