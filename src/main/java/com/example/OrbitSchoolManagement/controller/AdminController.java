package com.example.OrbitSchoolManagement.controller;

import java.io.IOException;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.util.MultiValueMap;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.ModelAttribute;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestParam;

import com.example.OrbitSchoolManagement.filter.BatchFilter;
import com.example.OrbitSchoolManagement.filter.CatalogFilterService;
import com.example.OrbitSchoolManagement.filter.CourseFilter;
import com.example.OrbitSchoolManagement.filter.FilterParams;
import com.example.OrbitSchoolManagement.filter.FilterUrls;
import com.example.OrbitSchoolManagement.filter.PageQuery;
import com.example.OrbitSchoolManagement.filter.PageResponse;
import com.example.OrbitSchoolManagement.filter.StudentFilter;
import com.example.OrbitSchoolManagement.filter.TeacherFilter;
import com.example.OrbitSchoolManagement.model.Batch;
import com.example.OrbitSchoolManagement.model.Course;
import com.example.OrbitSchoolManagement.model.Student;
import com.example.OrbitSchoolManagement.model.Teacher;
import com.example.OrbitSchoolManagement.model.UserAccount;

import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;

@Controller
public class AdminController extends OrbitControllerSupport {

    private final CatalogFilterService catalog;

    public AdminController(CatalogFilterService catalog) {
        this.catalog = catalog;
    }

    private String adminPage(HttpSession session, String view) {
        String denied = guard(session, "ADMIN");
        return denied != null ? denied : view;
    }

    @GetMapping({"/admin", "/admin/"})
    public String dashboard(HttpSession session, Model model) {
        String denied = guard(session, "ADMIN");
        if (denied != null) return denied;
        List<Teacher> teacherList = store.getTeachers();
        List<Student> studentList = store.getStudents();
        List<Course> courseList = store.getCourses();
        List<Batch> batchList = store.getBatches();
        UserAccount user = sessionUser(session);
        model.addAttribute("greeting", greeting());
        model.addAttribute("greetingName", user != null && user.getName() != null ? user.getName() : "Administrator");
        model.addAttribute("longDate", LocalDate.now().format(DateTimeFormatter.ofPattern("MMMM d, yyyy", Locale.ENGLISH)));
        model.addAttribute("totalTeachers", teacherList.size());
        model.addAttribute("activeTeachers", teacherList.stream().filter(t -> "ACTIVE".equals(t.getStatus())).count());
        model.addAttribute("partTimeTeachers", teacherList.stream().filter(t -> "PART_TIME".equals(t.getEmploymentType())).count());
        model.addAttribute("totalStudents", studentList.size());
        model.addAttribute("activeStudents", studentList.stream().filter(s -> "ACTIVE".equals(s.getStatus())).count());
        model.addAttribute("totalCourses", courseList.size());
        model.addAttribute("activeCourses", courseList.stream().filter(c -> "ACTIVE".equals(c.getStatus())).count());
        model.addAttribute("totalBatches", batchList.size());
        model.addAttribute("courses", courseList);
        return "admin/index";
    }

    @GetMapping("/admin/profile")
    public String profile(HttpSession session) {
        String denied = guard(session, "ADMIN");
        return denied != null ? denied : "redirect:/admin/";
    }

    /* ------------------------------------------------------------
       Teachers
       ------------------------------------------------------------ */
    @GetMapping("/admin/teachers")
    public String teachers(@RequestParam(name = "edit", required = false) Integer edit,
                           @RequestParam(name = "add", required = false) Boolean add,
                           @RequestParam MultiValueMap<String, String> params,
                           HttpSession session, Model model) {
        String denied = guard(session, "ADMIN");
        if (denied != null) return denied;

        FilterParams fp = FilterParams.of(params);
        TeacherFilter filter = TeacherFilter.from(fp);
        PageQuery pageQuery = PageQuery.of(fp.integer("page"), fp.integer("size"));
        PageResponse<Teacher> page = catalog.teacherPage(filter, pageQuery, fp.rawList("sort"));
        String sortParam = page.getSort().isEmpty() ? "id,asc" : page.getSort().get(0);

        Teacher form = edit == null ? null : store.findTeacher(edit);
        if (form == null) form = new Teacher();
        model.addAttribute("openTeacherModal", Boolean.TRUE.equals(add));
        addTeachersModel(model, form, page, filter, sortParam);
        return "admin/teachers";
    }

    @PostMapping("/admin/teachers")
    public String addTeacher(@ModelAttribute("teacherForm") Teacher form, HttpSession session) {
        String denied = guard(session, "ADMIN");
        if (denied != null) return denied;
        form.setId(0);
        store.addTeacher(form);
        return "redirect:/admin/teachers";
    }

    @PostMapping("/admin/teachers/{id}")
    public String updateTeacher(@PathVariable int id, @ModelAttribute("teacherForm") Teacher form, HttpSession session) {
        String denied = guard(session, "ADMIN");
        if (denied != null) return denied;
        store.updateTeacher(id, form);
        return "redirect:/admin/teachers";
    }

    @PostMapping("/admin/teachers/{id}/delete")
    public String deleteTeacher(@PathVariable int id, HttpSession session) {
        String denied = guard(session, "ADMIN");
        if (denied != null) return denied;
        store.deleteTeacher(id);
        return "redirect:/admin/teachers";
    }

    @GetMapping("/admin/teachers/export")
    public void exportTeachers(@RequestParam MultiValueMap<String, String> params,
                               HttpSession session, HttpServletResponse response) throws IOException {
        UserAccount user = sessionUser(session);
        if (user == null || !"ADMIN".equals(user.getRole())) {
            response.sendRedirect("/");
            return;
        }
        FilterParams fp = FilterParams.of(params);
        List<Teacher> matching = catalog.teacherList(TeacherFilter.from(fp), fp.rawList("sort"));
        StringBuilder csv = new StringBuilder("Name,Code,Email,Phone,Address,Department,Position,Specialisation,Employment Type,Status,Start Date,End Date\n");
        for (Teacher t : matching) {
            csvLine(csv, t.getName(), t.getCode(), t.getEmail(), t.getPhone(), t.getAddress(),
                    t.getDepartment(), t.getPosition(), t.getSpecialisation(), t.getEmploymentType(), t.getStatus(),
                    t.getStartDate() == null ? "" : t.getStartDate().toString(),
                    t.getEndDate() == null ? "" : t.getEndDate().toString());
        }
        writeCsv(response, "teachers.csv", csv.toString());
    }

    private void addTeachersModel(Model model, Teacher form, PageResponse<Teacher> page,
                                  TeacherFilter filter, String sortParam) {
        List<Teacher> allTeachers = store.getTeachers();
        model.addAttribute("teachers", page.getContent());
        model.addAttribute("teacherForm", form);
        model.addAttribute("teacherPage", page);
        model.addAttribute("teacherFilter", filter);
        model.addAttribute("sortParam", sortParam);
        model.addAttribute("totalTeachers", allTeachers.size());
        model.addAttribute("activeTeachers", allTeachers.stream().filter(t -> "ACTIVE".equals(t.getStatus())).count());
        model.addAttribute("partTimeTeachers", allTeachers.stream().filter(t -> "PART_TIME".equals(t.getEmploymentType())).count());
        model.addAttribute("onLeaveTeachers", allTeachers.stream().filter(t -> "ON_LEAVE".equals(t.getStatus())).count());
        model.addAttribute("departments", distinct(allTeachers.stream().map(Teacher::getDepartment).toList()));
        model.addAttribute("positions", distinct(allTeachers.stream().map(Teacher::getPosition).toList()));
        model.addAttribute("specialisations", distinct(allTeachers.stream().map(Teacher::getSpecialisation).toList()));

        Map<String, Object> base = teacherParams(filter, page, sortParam, null);
        model.addAttribute("prevPageUrl", page.isFirst() ? null
                : FilterUrls.withParams("/admin/teachers", withPage(base, page.getPage() - 1)));
        model.addAttribute("nextPageUrl", page.isLast() ? null
                : FilterUrls.withParams("/admin/teachers", withPage(base, page.getPage() + 1)));
        model.addAttribute("exportUrl", FilterUrls.withParams("/admin/teachers/export", base));
    }

    private static Map<String, Object> teacherParams(TeacherFilter f, PageResponse<Teacher> page,
                                                     String sortParam, Integer pageOverride) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("q", f.getQ());
        m.put("status", f.getStatus());
        m.put("department", f.getDepartment());
        m.put("position", f.getPosition());
        m.put("specialisation", f.getSpecialisation());
        m.put("employmentType", f.getEmploymentType());
        m.put("startFrom", f.getStartFrom());
        m.put("startTo", f.getStartTo());
        m.put("endFrom", f.getEndFrom());
        m.put("endTo", f.getEndTo());
        m.put("activeOn", f.getActiveOn());
        m.put("sort", sortParam);
        m.put("size", page.getSize());
        if (pageOverride != null) m.put("page", pageOverride);
        return m;
    }

    /* ------------------------------------------------------------
       Students
       ------------------------------------------------------------ */
    @GetMapping("/admin/students")
    public String students(@RequestParam(name = "edit", required = false) Integer edit,
                           @RequestParam(name = "add", required = false) Boolean add,
                           @RequestParam MultiValueMap<String, String> params,
                           HttpSession session, Model model) {
        String denied = guard(session, "ADMIN");
        if (denied != null) return denied;

        FilterParams fp = FilterParams.of(params);
        StudentFilter filter = StudentFilter.from(fp);
        PageQuery pageQuery = PageQuery.of(fp.integer("page"), fp.integer("size"));
        PageResponse<Student> page = catalog.studentPage(filter, pageQuery, fp.rawList("sort"));
        String sortParam = page.getSort().isEmpty() ? "id,asc" : page.getSort().get(0);

        Student form = edit == null ? null : store.findStudent(edit);
        if (form == null) form = newStudentForm();
        model.addAttribute("openStudentModal", Boolean.TRUE.equals(add));
        addStudentsModel(model, form, page, filter, sortParam);
        return "admin/students";
    }

    @PostMapping("/admin/students")
    public String addStudent(@ModelAttribute("studentForm") Student form, HttpSession session) {
        String denied = guard(session, "ADMIN");
        if (denied != null) return denied;
        form.setId(0);
        store.addStudent(form);
        return "redirect:/admin/students";
    }

    @PostMapping("/admin/students/{id}")
    public String updateStudent(@PathVariable int id, @ModelAttribute("studentForm") Student form, HttpSession session) {
        String denied = guard(session, "ADMIN");
        if (denied != null) return denied;
        store.updateStudent(id, form);
        return "redirect:/admin/students";
    }

    @PostMapping("/admin/students/{id}/delete")
    public String deleteStudent(@PathVariable int id, HttpSession session) {
        String denied = guard(session, "ADMIN");
        if (denied != null) return denied;
        store.deleteStudent(id);
        return "redirect:/admin/students";
    }

    @GetMapping("/admin/students/export")
    public void exportStudents(@RequestParam MultiValueMap<String, String> params,
                               HttpSession session, HttpServletResponse response) throws IOException {
        UserAccount user = sessionUser(session);
        if (user == null || !"ADMIN".equals(user.getRole())) {
            response.sendRedirect("/");
            return;
        }
        FilterParams fp = FilterParams.of(params);
        List<Student> matching = catalog.studentList(StudentFilter.from(fp), fp.rawList("sort"));
        StringBuilder csv = new StringBuilder("Name,Code,Phone,Address,Guardian,Admission Date,Course,Batch,Status\n");
        for (Student s : matching) {
            csvLine(csv, s.getName(), s.getCode(), s.getPhone(), s.getAddress(), s.getGuardian(),
                    s.getAdmissionDate() == null ? "" : s.getAdmissionDate().toString(),
                    s.getCourse() == null ? "" : s.getCourse().getName(),
                    s.getBatch() == null ? "" : s.getBatch().getName(),
                    s.getStatus());
        }
        writeCsv(response, "students.csv", csv.toString());
    }

    private void addStudentsModel(Model model, Student form, PageResponse<Student> page,
                                  StudentFilter filter, String sortParam) {
        List<Student> allStudents = store.getStudents();
        List<Course> courses = store.getCourses();
        List<Batch> batches = store.getBatches();
        model.addAttribute("students", page.getContent());
        model.addAttribute("studentForm", form);
        model.addAttribute("studentPage", page);
        model.addAttribute("studentFilter", filter);
        model.addAttribute("sortParam", sortParam);
        model.addAttribute("courses", courses);
        model.addAttribute("batches", batches);
        model.addAttribute("totalStudents", allStudents.size());
        model.addAttribute("activeStudents", allStudents.stream().filter(s -> "ACTIVE".equals(s.getStatus())).count());
        model.addAttribute("courseCount", courses.size());
        model.addAttribute("batchCount", batches.size());

        Map<String, Object> base = studentParams(filter, page, sortParam, null);
        model.addAttribute("prevPageUrl", page.isFirst() ? null
                : FilterUrls.withParams("/admin/students", withPage(base, page.getPage() - 1)));
        model.addAttribute("nextPageUrl", page.isLast() ? null
                : FilterUrls.withParams("/admin/students", withPage(base, page.getPage() + 1)));
        model.addAttribute("exportUrl", FilterUrls.withParams("/admin/students/export", base));
    }

    private static Map<String, Object> studentParams(StudentFilter f, PageResponse<Student> page,
                                                     String sortParam, Integer pageOverride) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("q", f.getQ());
        m.put("status", f.getStatus());
        m.put("courseId", f.getCourseId());
        m.put("batchId", f.getBatchId());
        m.put("admissionFrom", f.getAdmissionFrom());
        m.put("admissionTo", f.getAdmissionTo());
        m.put("sort", sortParam);
        m.put("size", page.getSize());
        if (pageOverride != null) m.put("page", pageOverride);
        return m;
    }

    /* ------------------------------------------------------------
       Batches & courses
       ------------------------------------------------------------ */
    @GetMapping("/admin/batchandcourses")
    public String batchAndCourses(@RequestParam(name = "editBatch", required = false) Integer editBatch,
                                  @RequestParam(name = "editCourse", required = false) Integer editCourse,
                                  @RequestParam(name = "addBatch", required = false) Boolean addBatch,
                                  @RequestParam(name = "addCourse", required = false) Boolean addCourse,
                                  @RequestParam MultiValueMap<String, String> params,
                                  HttpSession session, Model model) {
        String denied = guard(session, "ADMIN");
        if (denied != null) return denied;

        FilterParams fp = FilterParams.of(params);
        BatchFilter batchFilter = BatchFilter.from(fp, "batch");
        CourseFilter courseFilter = CourseFilter.from(fp, "course");
        PageQuery batchQuery = PageQuery.of(fp.integer("batch", "page"), fp.integer("batch", "size"));
        PageQuery courseQuery = PageQuery.of(fp.integer("course", "page"), fp.integer("course", "size"));
        PageResponse<Batch> batchPage = catalog.batchPage(batchFilter, batchQuery, fp.rawList("batch", "sort"));
        PageResponse<Course> coursePage = catalog.coursePage(courseFilter, courseQuery, fp.rawList("course", "sort"));
        String batchSortParam = batchPage.getSort().isEmpty() ? "id,asc" : batchPage.getSort().get(0);
        String courseSortParam = coursePage.getSort().isEmpty() ? "id,asc" : coursePage.getSort().get(0);

        Batch batchForm = editBatch == null ? null : store.findBatch(editBatch);
        if (batchForm == null) batchForm = new Batch();
        Course courseForm = editCourse == null ? null : store.findCourse(editCourse);
        if (courseForm == null) courseForm = newCourseForm();
        model.addAttribute("openBatchModal", Boolean.TRUE.equals(addBatch));
        model.addAttribute("openCourseModal", Boolean.TRUE.equals(addCourse));
        model.addAttribute("batchFilter", batchFilter);
        model.addAttribute("courseFilter", courseFilter);
        model.addAttribute("batchSortParam", batchSortParam);
        model.addAttribute("courseSortParam", courseSortParam);
        addBatchCourseModel(model, batchForm, courseForm, batchPage, coursePage,
                batchFilter, courseFilter, batchSortParam, courseSortParam);
        return "admin/batchandcourses";
    }

    @PostMapping("/admin/batches")
    public String addBatch(@ModelAttribute("batchForm") Batch form, HttpSession session) {
        String denied = guard(session, "ADMIN");
        if (denied != null) return denied;
        form.setId(null);
        store.addBatch(form);
        return "redirect:/admin/batchandcourses";
    }

    @PostMapping("/admin/batches/{id}")
    public String updateBatch(@PathVariable int id, @ModelAttribute("batchForm") Batch form, HttpSession session) {
        String denied = guard(session, "ADMIN");
        if (denied != null) return denied;
        store.updateBatch(id, form);
        return "redirect:/admin/batchandcourses";
    }

    @PostMapping("/admin/batches/{id}/delete")
    public String deleteBatch(@PathVariable int id, HttpSession session) {
        String denied = guard(session, "ADMIN");
        if (denied != null) return denied;
        store.deleteBatch(id);
        return "redirect:/admin/batchandcourses";
    }

    @PostMapping("/admin/courses")
    public String addCourse(@ModelAttribute("courseForm") Course form, HttpSession session) {
        String denied = guard(session, "ADMIN");
        if (denied != null) return denied;
        form.setId(null);
        store.addCourse(form);
        return "redirect:/admin/batchandcourses";
    }

    @PostMapping("/admin/courses/{id}")
    public String updateCourse(@PathVariable int id, @ModelAttribute("courseForm") Course form, HttpSession session) {
        String denied = guard(session, "ADMIN");
        if (denied != null) return denied;
        store.updateCourse(id, form);
        return "redirect:/admin/batchandcourses";
    }

    @PostMapping("/admin/courses/{id}/delete")
    public String deleteCourse(@PathVariable int id, HttpSession session) {
        String denied = guard(session, "ADMIN");
        if (denied != null) return denied;
        store.deleteCourse(id);
        return "redirect:/admin/batchandcourses";
    }

    private void addBatchCourseModel(Model model, Batch batchForm, Course courseForm,
                                     PageResponse<Batch> batchPage, PageResponse<Course> coursePage,
                                     BatchFilter batchFilter, CourseFilter courseFilter,
                                     String batchSortParam, String courseSortParam) {
        List<Course> allCourses = store.getCourses();
        List<Batch> allBatches = store.getBatches();
        int totalCapacity = 0;
        for (Course c : allCourses) {
            if (c.getCapacity() != null) totalCapacity += c.getCapacity();
        }
        model.addAttribute("batches", batchPage.getContent());
        model.addAttribute("courses", coursePage.getContent());
        model.addAttribute("batchPage", batchPage);
        model.addAttribute("coursePage", coursePage);
        model.addAttribute("batchForm", batchForm);
        model.addAttribute("courseForm", courseForm);
        model.addAttribute("totalCourses", allCourses.size());
        model.addAttribute("activeCourses", allCourses.stream().filter(c -> "ACTIVE".equals(c.getStatus())).count());
        model.addAttribute("totalBatches", allBatches.size());
        model.addAttribute("totalCapacity", totalCapacity);
        model.addAttribute("academicYears", distinct(allBatches.stream().map(Batch::getAcademicYear).toList()));
        model.addAttribute("rooms", distinct(allCourses.stream().map(Course::getRoom).toList()));

        Map<String, Object> batchBase = batchCourseParams(batchFilter, batchPage, batchSortParam,
                courseFilter, coursePage, courseSortParam, null, null);
        model.addAttribute("batchPrevPageUrl", batchPage.isFirst() ? null
                : FilterUrls.withParams("/admin/batchandcourses", withPage(batchBase, "batchPage", batchPage.getPage() - 1)));
        model.addAttribute("batchNextPageUrl", batchPage.isLast() ? null
                : FilterUrls.withParams("/admin/batchandcourses", withPage(batchBase, "batchPage", batchPage.getPage() + 1)));

        Map<String, Object> courseBase = batchCourseParams(batchFilter, batchPage, batchSortParam,
                courseFilter, coursePage, courseSortParam, null, null);
        model.addAttribute("coursePrevPageUrl", coursePage.isFirst() ? null
                : FilterUrls.withParams("/admin/batchandcourses", withPage(courseBase, "coursePage", coursePage.getPage() - 1)));
        model.addAttribute("courseNextPageUrl", coursePage.isLast() ? null
                : FilterUrls.withParams("/admin/batchandcourses", withPage(courseBase, "coursePage", coursePage.getPage() + 1)));
    }

    private static Map<String, Object> batchCourseParams(BatchFilter bf, PageResponse<Batch> bp, String bSort,
                                                         CourseFilter cf, PageResponse<Course> cp, String cSort,
                                                         String overridePageKey, Integer overridePage) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("batchQ", bf.getQ());
        m.put("batchStatus", bf.getStatus());
        m.put("batchAcademicYear", bf.getAcademicYear());
        m.put("batchStartFrom", bf.getStartFrom());
        m.put("batchStartTo", bf.getStartTo());
        m.put("batchEndFrom", bf.getEndFrom());
        m.put("batchEndTo", bf.getEndTo());
        m.put("batchActiveOn", bf.getActiveOn());
        m.put("batchSort", bSort);
        m.put("batchSize", bp.getSize());
        m.put("batchPage", bp.getPage());
        m.put("courseQ", cf.getQ());
        m.put("courseStatus", cf.getStatus());
        m.put("courseRoom", cf.getRoom());
        m.put("courseCapacityMin", cf.getCapacityMin());
        m.put("courseCapacityMax", cf.getCapacityMax());
        m.put("courseSort", cSort);
        m.put("courseSize", cp.getSize());
        m.put("coursePage", cp.getPage());
        if (overridePageKey != null && overridePage != null) m.put(overridePageKey, overridePage);
        return m;
    }

    private static Map<String, Object> withPage(Map<String, Object> base, int page) {
        Map<String, Object> copy = new LinkedHashMap<>(base);
        copy.put("page", page);
        return copy;
    }

    private static Map<String, Object> withPage(Map<String, Object> base, String pageKey, int page) {
        Map<String, Object> copy = new LinkedHashMap<>(base);
        copy.put(pageKey, page);
        return copy;
    }

    private static List<String> distinct(List<String> values) {
        return values.stream()
                .filter(v -> v != null && !v.isBlank())
                .map(String::trim)
                .distinct()
                .sorted(String.CASE_INSENSITIVE_ORDER)
                .toList();
    }

    /* ------------------------------------------------------------
       Static admin pages
       ------------------------------------------------------------ */
    @GetMapping("/admin/timetable")
    public String timetable(HttpSession session) {
        return adminPage(session, "admin/timetable");
    }

    @GetMapping("/admin/attendance")
    public String attendance(HttpSession session) {
        return adminPage(session, "admin/attendance");
    }

    @GetMapping("/admin/attendance-summary")
    public String attendanceSummary(HttpSession session) {
        return adminPage(session, "admin/attendance-summary");
    }

    @GetMapping("/admin/leave")
    public String leave(HttpSession session) {
        return adminPage(session, "admin/leave");
    }

    @GetMapping("/admin/notifications")
    public String notifications(HttpSession session) {
        return adminPage(session, "admin/notifications");
    }

    @GetMapping("/admin/reports")
    public String reports(HttpSession session, Model model) {
        String denied = guard(session, "ADMIN");
        if (denied != null) return denied;
        List<Teacher> teacherList = store.getTeachers();
        List<Student> studentList = store.getStudents();
        List<Course> courseList = store.getCourses();
        List<Batch> batchList = store.getBatches();
        model.addAttribute("totalTeachers", teacherList.size());
        model.addAttribute("totalStudents", studentList.size());
        model.addAttribute("totalCourses", courseList.size());
        model.addAttribute("totalBatches", batchList.size());
        model.addAttribute("activeTeachers", teacherList.stream().filter(t -> "ACTIVE".equals(t.getStatus())).count());
        model.addAttribute("activeStudents", studentList.stream().filter(s -> "ACTIVE".equals(s.getStatus())).count());
        return "admin/reports";
    }
}
