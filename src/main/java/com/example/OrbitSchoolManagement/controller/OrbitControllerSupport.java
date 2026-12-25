package com.example.OrbitSchoolManagement.controller;

import java.io.IOException;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.format.DateTimeFormatter;
import java.util.Locale;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.ModelAttribute;

import com.example.OrbitSchoolManagement.filter.InvalidFilterException;
import com.example.OrbitSchoolManagement.model.Course;
import com.example.OrbitSchoolManagement.model.Student;
import com.example.OrbitSchoolManagement.model.UserAccount;
import com.example.OrbitSchoolManagement.service.OrbitStore;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;

abstract class OrbitControllerSupport {

    protected static final String SESSION_USER = "userId";

    @Autowired
    protected OrbitStore store;

    protected UserAccount sessionUser(HttpSession session) {
        if (session == null) return null;
        Object raw = session.getAttribute(SESSION_USER);
        if (raw instanceof Integer id) return store.findUserById(id);
        return null;
    }

    @ModelAttribute
    public void chrome(HttpSession session, Model model) {
        UserAccount user = sessionUser(session);
        model.addAttribute("currentUser", user);
        String name = user != null && user.getName() != null ? user.getName().trim() : "";
        String initials = "U";
        if (!name.isEmpty()) {
            String[] parts = name.split("\\s+");
            initials = parts[0].substring(0, 1).toUpperCase(Locale.ROOT);
            if (parts.length > 1) {
                initials += parts[parts.length - 1].substring(0, 1).toUpperCase(Locale.ROOT);
            }
        }
        model.addAttribute("initials", initials);
        String tone = "indigo";
        if (user != null) {
            if ("TEACHER".equals(user.getRole())) tone = "teal";
            else if ("STUDENT".equals(user.getRole())) tone = "amber";
        }
        model.addAttribute("avatarTone", tone);
        model.addAttribute("unreadCount", 0);
        model.addAttribute("pendingCount", 0);
        model.addAttribute("today", LocalDate.now().format(DateTimeFormatter.ofPattern("EEE, dd MMM yyyy", Locale.ENGLISH)));
    }

    /** Invalid filters on HTML pages bounce back to the clean listing with a message. */
    @ExceptionHandler(InvalidFilterException.class)
    public String handleInvalidFilter(InvalidFilterException ex, HttpServletRequest request) {
        String message = ex.getMessage() == null ? "Invalid filter value." : ex.getMessage();
        String encoded = URLEncoder.encode(message, StandardCharsets.UTF_8);
        String uri = request.getRequestURI() == null ? "/" : request.getRequestURI();
        return "redirect:" + uri + "?filterError=" + encoded;
    }

    protected static String greeting() {
        int hour = LocalTime.now().getHour();
        if (hour < 12) return "Good morning";
        if (hour < 17) return "Good afternoon";
        return "Good evening";
    }

    protected static String firstName(String name) {
        if (name == null) return "";
        String trimmed = name.trim();
        if (trimmed.isEmpty()) return "";
        return trimmed.split("\\s+")[0];
    }

    protected static String initialsOf(String name) {
        if (name == null || name.trim().isEmpty()) return "U";
        String[] parts = name.trim().split("\\s+");
        String initials = parts[0].substring(0, 1).toUpperCase(Locale.ROOT);
        if (parts.length > 1) initials += parts[parts.length - 1].substring(0, 1).toUpperCase(Locale.ROOT);
        return initials;
    }

    protected static String labelCase(String value) {
        if (value == null || value.isBlank()) return "Not set";
        String[] words = value.trim().toLowerCase(Locale.ROOT).split("_");
        StringBuilder out = new StringBuilder();
        for (String word : words) {
            if (word.isEmpty()) continue;
            if (out.length() > 0) out.append(' ');
            out.append(Character.toUpperCase(word.charAt(0))).append(word.substring(1));
        }
        return out.length() == 0 ? "Not set" : out.toString();
    }

    protected String homeFor(String role) {
        if ("ADMIN".equals(role)) return "redirect:/admin/";
        if ("TEACHER".equals(role)) return "redirect:/teacher/";
        return "redirect:/student/";
    }

    protected String guard(HttpSession session, String requiredRole) {
        UserAccount user = sessionUser(session);
        if (user == null) return "redirect:/";
        if (!requiredRole.equals(user.getRole())) return homeFor(user.getRole());
        return null;
    }

    protected Student newStudentForm() {
        Student s = new Student();
        s.setStatus("ACTIVE");
        s.setAdmissionDate(java.sql.Date.valueOf(LocalDate.now()));
        return s;
    }

    protected Course newCourseForm() {
        return new Course();
    }

    protected static void csvLine(StringBuilder out, String... cells) {
        for (int i = 0; i < cells.length; i++) {
            if (i > 0) out.append(',');
            String value = cells[i] == null ? "" : cells[i];
            if (value.contains(",") || value.contains("\"") || value.contains("\n") || value.contains("\r")) {
                out.append('"').append(value.replace("\"", "\"\"")).append('"');
            } else {
                out.append(value);
            }
        }
        out.append('\n');
    }

    protected static void writeCsv(HttpServletResponse response, String filename, String content) throws IOException {
        response.setContentType("text/csv;charset=UTF-8");
        response.setHeader("Content-Disposition", "attachment; filename=\"" + filename + "\"");
        response.getWriter().write(content);
    }
}
