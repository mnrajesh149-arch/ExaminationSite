package com.examinationsite.service;

import com.examinationsite.dto.Dtos.*;
import com.examinationsite.model.*;

import java.util.List;

/** Entity to DTO conversions. */
public final class Mapper {
    private Mapper() {}

    public static ExamDto exam(Exam e) {
        return exam(e, 0, null);
    }

    public static ExamDto exam(Exam e, int myAttempts, Double lastPercent) {
        return new ExamDto(e.getId(), e.getTitle(), e.getDescription(), e.getSubject().getId(),
                e.getSubject().getName(), e.getTopic(), e.getDurationMinutes(), e.getMaxMarks(),
                e.isPublished(), e.getQuestions().size(), myAttempts, lastPercent);
    }

    public static QuestionDto question(Question q) {
        List<OptionDto> opts = q.getOptions().stream()
                .map(o -> new OptionDto(o.getId(), o.getText(), o.isCorrect())).toList();
        return new QuestionDto(q.getId(), q.getText(), q.getMarks(), opts);
    }

    public static ResultDto result(Result r) {
        return new ResultDto(r.getAttempt().getId(), r.getExam().getId(), r.getExam().getTitle(),
                r.getExam().getSubject().getName(), r.getStudent().getId(),
                r.getStudent().getUser().getFullName(), r.getScore(), r.getMaxScore(), r.getPercentage(),
                r.getCorrectCount(), r.getTotalQuestions(), r.getSubmittedAt());
    }

    public static UserInfo user(User u) {
        return new UserInfo(u.getId(), u.getUsername(), u.getFullName(), u.getEmail(), u.getRole().name());
    }
}
