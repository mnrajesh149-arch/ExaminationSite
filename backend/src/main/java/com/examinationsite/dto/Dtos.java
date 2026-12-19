package com.examinationsite.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;

import java.time.LocalDateTime;
import java.util.List;

/** All request / response shapes of the REST API in one place. */
public final class Dtos {
    private Dtos() {}

    // ---------- auth ----------
    public record RegisterRequest(
            @NotBlank String fullName,
            @NotBlank @Size(min = 3, max = 40) String username,
            @NotBlank @Email String email,
            @NotBlank @Size(min = 6, message = "Password must be at least 6 characters") String password,
            String role, String adminCode, String rollNo, String phone, String department) {}

    public record LoginRequest(@NotBlank String username, @NotBlank String password) {}

    public record UserInfo(Long id, String username, String fullName, String email, String role) {}

    public record AuthResponse(String token, UserInfo user) {}

    // ---------- students (admin) ----------
    public record StudentRequest(
            @NotBlank String fullName,
            @NotBlank @Size(min = 3, max = 40) String username,
            @NotBlank @Email String email,
            String password, String rollNo, String phone, String department, Boolean active) {}

    public record StudentDto(Long id, String fullName, String username, String email, String rollNo,
                             String phone, String department, boolean active, int attempts, double avgPercent) {}

    // ---------- subjects ----------
    public record SubjectRequest(@NotBlank @Size(max = 80) String name, @Size(max = 300) String description) {}

    public record SubjectDto(Long id, String name, String description, long examCount) {}

    // ---------- exams & questions ----------
    public record ExamRequest(
            @NotBlank @Size(max = 150) String title, String description,
            @NotNull Long subjectId, String topic,
            @Min(1) @Max(300) int durationMinutes, @Min(1) @Max(1000) int maxMarks) {}

    public record ExamDto(Long id, String title, String description, Long subjectId, String subjectName,
                          String topic, int durationMinutes, int maxMarks, boolean published,
                          int questionCount, int myAttempts, Double lastPercent) {}

    public record OptionRequest(@NotBlank String text, boolean correct) {}

    public record QuestionRequest(
            @NotBlank @Size(max = 1000) String text, @Min(1) int marks,
            @Valid @Size(min = 2, max = 6, message = "A question needs 2 to 6 options") List<OptionRequest> options) {}

    public record OptionDto(Long id, String text, boolean correct) {}

    public record QuestionDto(Long id, String text, int marks, List<OptionDto> options) {}

    public record ExamDetailDto(ExamDto exam, List<QuestionDto> questions) {}

    // ---------- taking an exam (student) ----------
    public record OptionView(Long id, String text) {}

    public record QuestionView(Long id, String text, int marks, List<OptionView> options) {}

    public record StartResponse(Long attemptId, String title, String subjectName, int durationSeconds,
                                long endsAtMillis, long serverNowMillis, List<QuestionView> questions) {}

    public record AnswerItem(@NotNull Long questionId, Long optionId) {}

    public record SubmitRequest(List<AnswerItem> answers) {}

    // ---------- results & analysis ----------
    public record ResultDto(Long attemptId, Long examId, String examTitle, String subjectName,
                            Long studentId, String studentName, double score, double maxScore,
                            double percentage, int correctCount, int totalQuestions,
                            LocalDateTime submittedAt) {}

    public record ReviewOption(Long id, String text, boolean correct) {}

    public record ReviewQuestion(Long id, String text, int marks, List<ReviewOption> options,
                                 Long selectedOptionId, boolean correct) {}

    public record ReviewDto(ResultDto result, List<ReviewQuestion> questions) {}

    public record StatBlock(int attempts, double avg, double min, double max, double totalScore) {}

    public record SubjectStat(Long subjectId, String subjectName, int attempts, double avg, double min, double max) {}

    public record ExamStat(Long examId, String title, String subjectName, int attempts, double avg, double min, double max) {}

    public record StudentStat(Long studentId, String name, String rollNo, String department,
                              int attempts, double avg, double min, double max, double totalScore) {}

    public record PerformanceDto(StatBlock overall, List<SubjectStat> subjects, List<ResultDto> history,
                                 List<String> strengths, List<String> improvements) {}

    public record AdminOverview(int totalStudents, int activeStudents, int totalExams, int publishedExams,
                                StatBlock overall, List<SubjectStat> subjects, List<ExamStat> exams,
                                List<ResultDto> recent) {}
}
