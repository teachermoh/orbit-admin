package com.example.OrbitSchoolManagement.controller;

import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;

@Controller
public class TeacherController {
    @GetMapping("/admin/teachers")
    public String viewTeachers() {
        return "/admin/teachers";
    }

    @GetMapping("/add/teacher")
    public String addTeacherForm() {
        return "/admin/add-teacher";   
    }
}
