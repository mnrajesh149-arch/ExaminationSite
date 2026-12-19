package com.examinationsite.controller;

import com.examinationsite.dto.Dtos.*;
import com.examinationsite.service.AdminService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/admin")
public class AdminController {
    private final AdminService admin;

    public AdminController(AdminService admin) { this.admin = admin; }

    // overview & reports
    @GetMapping("/overview") public AdminOverview overview() { return admin.overview(); }
    @GetMapping("/reports/students") public List<StudentStat> studentReport() { return admin.studentReport(); }
    @GetMapping("/reports/subjects") public List<SubjectStat> subjectReport() { return admin.subjectReport(); }
    @GetMapping("/reports/exams") public List<ExamStat> examReport() { return admin.examReport(); }
    @GetMapping("/results")
    public List<ResultDto> results(@RequestParam(required = false) Long examId,
                                   @RequestParam(required = false) Long studentId) {
        return admin.allResults(examId, studentId);
    }

    // students
    @GetMapping("/students") public List<StudentDto> students() { return admin.listStudents(); }
    @PostMapping("/students") public StudentDto addStudent(@Valid @RequestBody StudentRequest r) { return admin.createStudent(r); }
    @PutMapping("/students/{id}")
    public StudentDto updateStudent(@PathVariable Long id, @Valid @RequestBody StudentRequest r) { return admin.updateStudent(id, r); }
    @PatchMapping("/students/{id}/active")
    public StudentDto activate(@PathVariable Long id, @RequestParam boolean value) { return admin.setStudentActive(id, value); }
    @DeleteMapping("/students/{id}")
    public ResponseEntity<Void> deleteStudent(@PathVariable Long id) { admin.deleteStudent(id); return ResponseEntity.noContent().build(); }

    // subjects
    @GetMapping("/subjects") public List<SubjectDto> subjects() { return admin.listSubjects(); }
    @PostMapping("/subjects") public SubjectDto addSubject(@Valid @RequestBody SubjectRequest r) { return admin.createSubject(r); }
    @DeleteMapping("/subjects/{id}")
    public ResponseEntity<Void> deleteSubject(@PathVariable Long id) { admin.deleteSubject(id); return ResponseEntity.noContent().build(); }

    // exams
    @GetMapping("/exams") public List<ExamDto> exams() { return admin.listExams(); }
    @PostMapping("/exams") public ExamDto addExam(@Valid @RequestBody ExamRequest r) { return admin.createExam(r); }
    @GetMapping("/exams/{id}") public ExamDetailDto exam(@PathVariable Long id) { return admin.examDetail(id); }
    @PutMapping("/exams/{id}")
    public ExamDto updateExam(@PathVariable Long id, @Valid @RequestBody ExamRequest r) { return admin.updateExam(id, r); }
    @PatchMapping("/exams/{id}/publish")
    public ExamDto publish(@PathVariable Long id, @RequestParam boolean value) { return admin.setPublished(id, value); }
    @DeleteMapping("/exams/{id}")
    public ResponseEntity<Void> deleteExam(@PathVariable Long id) { admin.deleteExam(id); return ResponseEntity.noContent().build(); }

    // questions
    @PostMapping("/exams/{id}/questions")
    public QuestionDto addQuestion(@PathVariable Long id, @Valid @RequestBody QuestionRequest r) { return admin.addQuestion(id, r); }
    @PutMapping("/questions/{id}")
    public QuestionDto updateQuestion(@PathVariable Long id, @Valid @RequestBody QuestionRequest r) { return admin.updateQuestion(id, r); }
    @DeleteMapping("/questions/{id}")
    public ResponseEntity<Void> deleteQuestion(@PathVariable Long id) { admin.deleteQuestion(id); return ResponseEntity.noContent().build(); }
}
