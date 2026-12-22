package com.example.OrbitSchoolManagement.controller;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Controller;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.ModelAttribute;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestParam;

import com.example.OrbitSchoolManagement.model.Batch;
import com.example.OrbitSchoolManagement.model.Course;
import com.example.OrbitSchoolManagement.repository.BatchRepository;
import com.example.OrbitSchoolManagement.repository.CourseRepository;




@Controller
public class BatchAndCourseController {
    @Autowired
    private BatchRepository batchRepository;

    @Autowired
    private CourseRepository courseRepository;

    
    @GetMapping("/admin/batchandcourses")
    public String viewBatches(Model model) {
        model.addAttribute("batches", batchRepository.findAll());
        model.addAttribute("courses", courseRepository.findAll());

        //Count courses with Active status
        long activeCourses = courseRepository.countByStatus("ACTIVE");
        model.addAttribute("activeCourses",activeCourses);

        // Sum Capacity of Active Courses
        Long totalCapacity = courseRepository.sumCapacityByStatus("ACTIVE");
        model.addAttribute("totalCapacity",totalCapacity);

        return "/admin/batchandcourses";
    }

    //add batch and course forms and edit batch and course forms
    @GetMapping("/add/batch")
    public String addBatchForm(@RequestParam (required = false) Integer id, Model model) {
        Batch existingBatch = id!=null && id!=0 ? batchRepository.findById(id).orElse(null) : null;
       
       if(existingBatch != null) {
            model.addAttribute("batch", existingBatch);
            
        } else {
            model.addAttribute("batch", new Batch());
        }
        return "/admin/add-batch";
    }

    @GetMapping("/add/course")
    public String addCourseForm(@RequestParam(required = false)Integer id, Model model) {
        Course existingCourse = id!=null && id!=0 ? courseRepository.findById(id).orElse(null):null;
        if(existingCourse !=null){
            model.addAttribute("course",existingCourse);
        }else{
             model.addAttribute("course", new Course());
        }
       
        return "/admin/add-course";
    }

    // edit and save batch form submission
    @PostMapping("/save/batch")
    @Transactional
    // get the form data from the request and save it to the database
    public String saveBatch(@ModelAttribute Batch batch) {
        // System.out.println(batch.getId());
        Batch existingBatch = batch.getId() != null ? batchRepository.findById(batch.getId()).orElse(null) : null;
        // System.out.println(existingBatch);
        if (existingBatch ==null) {
            batch.setId(null);
          batchRepository.save(batch);
        }else{
            
            existingBatch.setName(batch.getName());
            existingBatch.setAcademicYear(batch.getAcademicYear());
            existingBatch.setDescription(batch.getDescription());
            existingBatch.setStartDate(batch.getStartDate());
            existingBatch.setEndDate(batch.getEndDate());
            existingBatch.setStatus(batch.getStatus());

            batchRepository.save(existingBatch);
        }
        return "redirect:/admin/batchandcourses";
    }

    // edit and save course form submission
    @PostMapping("/save/course")
    // get the form data from the request and save it to the database
    public String saveCourse(@ModelAttribute Course course) {
        Course existingCourse=course.getId() !=null ? courseRepository.findById(course.getId()).orElse(null):null;
        if (existingCourse==null) {
            course.setId(null);
             courseRepository.save(course);
        }else{
            existingCourse.setName(course.getName());
            existingCourse.setRoom(course.getRoom());
            existingCourse.setCapacity(course.getCapacity());
            existingCourse.setStatus(course.getStatus());

            courseRepository.save(existingCourse);
        }
        
       
        return "redirect:/admin/batchandcourses";
    }

    //delete course
    @GetMapping("/admin/courses/{id}/delete")
    public String deleteCourse(@PathVariable Integer id){
        courseRepository.deleteById(id);
        return "redirect:/admin/batchandcourses";
    }

    // delete batch
    @GetMapping("/admin/batches/{id}/delete")
    public String deleteBatch(@PathVariable Integer id) {
        batchRepository.deleteById(id);
        return "redirect:/admin/batchandcourses";
    }   
}
