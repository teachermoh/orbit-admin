package com.example.OrbitSchoolManagement.controller;

import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Locale;
import java.util.Objects;

import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.GetMapping;

import com.example.OrbitSchoolManagement.model.Batch;
import com.example.OrbitSchoolManagement.model.Course;
import com.example.OrbitSchoolManagement.model.Student;
import com.example.OrbitSchoolManagement.model.UserAccount;

import jakarta.servlet.http.HttpSession;

@Controller
public class StudentController extends OrbitControllerSupport {

    private void addStudentPageModel(HttpSession session, Model model) {
        UserAccount user = sessionUser(session);
        Student student = null;
        if (user != null && user.getStudentId() != null) {
            student = store.findStudent(user.getStudentId());
        }
        String displayName = student != null ? student.getName() : (user != null && user.getName() != null ? user.getName() : "Student");
        Course course = student == null ? null : student.getCourse();
        Batch batch = student == null ? null : student.getBatch();
        if (course != null && course.getId() == null) course = null;
        if (batch != null && batch.getId() == null) batch = null;

        List<Student> allStudents = store.getStudents();
        long coursemates = 0;
        if (course != null) {
            final Integer courseId = course.getId();
            final int selfId = student == null ? -1 : student.getId();
            coursemates = allStudents.stream()
                    .filter(s -> s.getId() != selfId && s.getCourse() != null && Objects.equals(s.getCourse().getId(), courseId))
                    .count();
        }

        model.addAttribute("student", student);
        model.addAttribute("studentName", displayName);
        model.addAttribute("studentInitials", initialsOf(displayName));
        model.addAttribute("studentEmail", user != null && user.getEmail() != null && !user.getEmail().isBlank()
                ? user.getEmail() : (student != null ? student.getCode().toLowerCase(Locale.ROOT) + "@orbit.edu" : ""));
        model.addAttribute("studentCourse", course);
        model.addAttribute("studentBatch", batch);
        model.addAttribute("coursemateCount", coursemates);
        model.addAttribute("greeting", greeting());
        model.addAttribute("firstName", firstName(displayName));
        model.addAttribute("longDate", LocalDate.now().format(DateTimeFormatter.ofPattern("MMMM d, yyyy", Locale.ENGLISH)));
        model.addAttribute("dayName", LocalDate.now().format(DateTimeFormatter.ofPattern("EEEE", Locale.ENGLISH)));
    }

    private String studentPage(HttpSession session, String view, Model model) {
        String denied = guard(session, "STUDENT");
        if (denied != null) return denied;
        addStudentPageModel(session, model);
        return view;
    }

    @GetMapping({"/student", "/student/"})
    public String dashboard(HttpSession session, Model model) {
        return studentPage(session, "student/index", model);
    }

    @GetMapping("/student/profile")
    public String profile(HttpSession session, Model model) {
        return studentPage(session, "student/profile", model);
    }

    @GetMapping("/student/today")
    public String today(HttpSession session, Model model) {
        return studentPage(session, "student/today", model);
    }

    @GetMapping("/student/attendance")
    public String attendance(HttpSession session, Model model) {
        return studentPage(session, "student/attendance", model);
    }

    @GetMapping("/student/timetable")
    public String timetable(HttpSession session, Model model) {
        return studentPage(session, "student/timetable", model);
    }

    @GetMapping("/student/leave")
    public String leave(HttpSession session, Model model) {
        return studentPage(session, "student/leave", model);
    }

    @GetMapping("/student/notifications")
    public String notifications(HttpSession session, Model model) {
        return studentPage(session, "student/notifications", model);
    }
}
