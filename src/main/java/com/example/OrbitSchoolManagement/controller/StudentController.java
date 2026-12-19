package com.example.OrbitSchoolManagement.controller;

import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;

@Controller
public class StudentController {
    @GetMapping("/admin/students")
    public String viewStudents() {
        return "/admin/students";
    }
}
