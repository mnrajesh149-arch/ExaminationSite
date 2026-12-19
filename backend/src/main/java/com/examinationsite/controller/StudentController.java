package com.examinationsite.controller;

import com.examinationsite.dto.Dtos.*;
import com.examinationsite.service.ExamService;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/student")
public class StudentController {
    private final ExamService exams;

    public StudentController(ExamService exams) { this.exams = exams; }

    @GetMapping("/subjects") public List<SubjectDto> subjects() { return exams.subjects(); }

    @GetMapping("/exams")
    public List<ExamDto> exams(Authentication a, @RequestParam(required = false) Long subjectId) {
        return exams.availableExams(a.getName(), subjectId);
    }

    @PostMapping("/exams/{id}/start")
    public StartResponse start(Authentication a, @PathVariable Long id) { return exams.start(a.getName(), id); }

    @PostMapping("/attempts/{id}/submit")
    public ResultDto submit(Authentication a, @PathVariable Long id, @RequestBody SubmitRequest r) {
        return exams.submit(a.getName(), id, r);
    }

    @GetMapping("/results") public List<ResultDto> results(Authentication a) { return exams.myResults(a.getName()); }

    @GetMapping("/results/{attemptId}")
    public ReviewDto review(Authentication a, @PathVariable Long attemptId) { return exams.review(a.getName(), attemptId); }

    @GetMapping("/performance") public PerformanceDto performance(Authentication a) { return exams.performance(a.getName()); }
}
