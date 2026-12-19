package com.examinationsite.service;

import com.examinationsite.config.ApiException;
import com.examinationsite.dto.Dtos.*;
import com.examinationsite.model.*;
import com.examinationsite.repository.*;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.*;
import java.util.stream.Collectors;

/** Everything a student does: browse exams, take them, and read their own performance. */
@Service
@Transactional
public class ExamService {
    private static final int GRACE_SECONDS = 30;

    private final StudentRepository students;
    private final ExamRepository exams;
    private final ExamAttemptRepository attempts;
    private final StudentAnswerRepository answers;
    private final ResultRepository results;

    public ExamService(StudentRepository students, ExamRepository exams, ExamAttemptRepository attempts,
                       StudentAnswerRepository answers, ResultRepository results) {
        this.students = students;
        this.exams = exams;
        this.attempts = attempts;
        this.answers = answers;
        this.results = results;
    }

    // ------------------------------------------------------------------ browsing
    @Transactional(readOnly = true)
    public List<SubjectDto> subjects() {
        Map<Long, List<Exam>> grouped = exams.findByPublishedTrueOrderByIdDesc().stream()
                .collect(Collectors.groupingBy(e -> e.getSubject().getId()));
        List<SubjectDto> out = new ArrayList<>();
        grouped.forEach((id, list) -> {
            Subject s = list.get(0).getSubject();
            out.add(new SubjectDto(s.getId(), s.getName(), s.getDescription(), list.size()));
        });
        out.sort(Comparator.comparing(s -> s.name().toLowerCase()));
        return out;
    }

    @Transactional(readOnly = true)
    public List<ExamDto> availableExams(String username, Long subjectId) {
        Student st = student(username);
        Map<Long, List<Result>> mine = results.findByStudentIdOrderBySubmittedAtDesc(st.getId()).stream()
                .collect(Collectors.groupingBy(r -> r.getExam().getId()));
        return exams.findByPublishedTrueOrderByIdDesc().stream()
                .filter(e -> subjectId == null || e.getSubject().getId().equals(subjectId))
                .map(e -> {
                    List<Result> rs = mine.getOrDefault(e.getId(), List.of());
                    return Mapper.exam(e, rs.size(), rs.isEmpty() ? null : rs.get(0).getPercentage());
                }).toList();
    }

    // ------------------------------------------------------------------ taking an exam
    public StartResponse start(String username, Long examId) {
        Student st = student(username);
        Exam e = exams.findById(examId).filter(Exam::isPublished)
                .orElseThrow(() -> ApiException.notFound("Exam"));
        if (e.getQuestions().isEmpty()) throw ApiException.bad("This exam has no questions yet");

        LocalDateTime now = LocalDateTime.now();
        Optional<ExamAttempt> open = attempts.findFirstByStudentIdAndExamIdAndStatus(
                st.getId(), e.getId(), AttemptStatus.IN_PROGRESS);
        ExamAttempt a;
        if (open.isPresent() && open.get().getEndsAt().isAfter(now)) {
            a = open.get(); // resume an attempt that is still running
        } else {
            open.ifPresent(old -> finish(old, List.of())); // abandoned and expired: close it with no answers
            a = new ExamAttempt();
            a.setStudent(st);
            a.setExam(e);
            a.setStartedAt(now);
            a.setEndsAt(now.plusMinutes(e.getDurationMinutes()));
            attempts.save(a);
        }

        List<QuestionView> qs = e.getQuestions().stream()
                .map(q -> new QuestionView(q.getId(), q.getText(), q.getMarks(),
                        q.getOptions().stream().map(o -> new OptionView(o.getId(), o.getText())).toList()))
                .toList();
        long endsAt = a.getEndsAt().atZone(ZoneId.systemDefault()).toInstant().toEpochMilli();
        return new StartResponse(a.getId(), e.getTitle(), e.getSubject().getName(),
                e.getDurationMinutes() * 60, endsAt, System.currentTimeMillis(), qs);
    }

    public ResultDto submit(String username, Long attemptId, SubmitRequest req) {
        Student st = student(username);
        ExamAttempt a = attempts.findById(attemptId).orElseThrow(() -> ApiException.notFound("Attempt"));
        if (!a.getStudent().getId().equals(st.getId())) throw new ApiException(HttpStatus.FORBIDDEN, "Not your attempt");
        if (a.getStatus() == AttemptStatus.SUBMITTED) {
            return Mapper.result(results.findByAttemptId(a.getId()).orElseThrow());
        }
        boolean tooLate = LocalDateTime.now().isAfter(a.getEndsAt().plusSeconds(GRACE_SECONDS));
        List<AnswerItem> items = tooLate || req == null || req.answers() == null ? List.of() : req.answers();
        return Mapper.result(finish(a, items));
    }

    /** Grades an attempt and stores the answers and the result. */
    private Result finish(ExamAttempt a, List<AnswerItem> items) {
        Exam e = a.getExam();
        Map<Long, Long> chosen = new HashMap<>();
        for (AnswerItem i : items) if (i.optionId() != null) chosen.put(i.questionId(), i.optionId());

        double earned = 0, weight = 0;
        int correct = 0;
        List<StudentAnswer> toSave = new ArrayList<>();
        for (Question q : e.getQuestions()) {
            weight += q.getMarks();
            Long optId = chosen.get(q.getId());
            AnswerOption sel = optId == null ? null
                    : q.getOptions().stream().filter(o -> o.getId().equals(optId)).findFirst().orElse(null);
            StudentAnswer sa = new StudentAnswer();
            sa.setAttempt(a);
            sa.setQuestion(q);
            sa.setSelectedOption(sel);
            toSave.add(sa);
            if (sel != null && sel.isCorrect()) {
                earned += q.getMarks();
                correct++;
            }
        }
        answers.saveAll(toSave);

        LocalDateTime now = LocalDateTime.now();
        a.setStatus(AttemptStatus.SUBMITTED);
        a.setSubmittedAt(now);
        attempts.save(a);

        Result r = new Result();
        r.setAttempt(a);
        r.setStudent(a.getStudent());
        r.setExam(e);
        r.setTotalQuestions(e.getQuestions().size());
        r.setCorrectCount(correct);
        r.setMaxScore(e.getMaxMarks());
        r.setScore(weight == 0 ? 0 : Stats.round(earned / weight * e.getMaxMarks()));
        r.setPercentage(weight == 0 ? 0 : Stats.round(earned / weight * 100));
        r.setSubmittedAt(now);
        return results.save(r);
    }

    // ------------------------------------------------------------------ results & performance
    @Transactional(readOnly = true)
    public List<ResultDto> myResults(String username) {
        return results.findByStudentIdOrderBySubmittedAtDesc(student(username).getId())
                .stream().map(Mapper::result).toList();
    }

    @Transactional(readOnly = true)
    public ReviewDto review(String username, Long attemptId) {
        Student st = student(username);
        Result r = results.findByAttemptId(attemptId).orElseThrow(() -> ApiException.notFound("Result"));
        if (!r.getStudent().getId().equals(st.getId())) throw new ApiException(HttpStatus.FORBIDDEN, "Not your result");

        Map<Long, Long> selected = new HashMap<>();
        for (StudentAnswer sa : answers.findByAttemptId(attemptId)) {
            if (sa.getSelectedOption() != null) selected.put(sa.getQuestion().getId(), sa.getSelectedOption().getId());
        }
        List<ReviewQuestion> qs = new ArrayList<>();
        for (Question q : r.getExam().getQuestions()) {
            Long sel = selected.get(q.getId());
            boolean ok = q.getOptions().stream().anyMatch(o -> o.isCorrect() && o.getId().equals(sel));
            qs.add(new ReviewQuestion(q.getId(), q.getText(), q.getMarks(),
                    q.getOptions().stream().map(o -> new ReviewOption(o.getId(), o.getText(), o.isCorrect())).toList(),
                    sel, ok));
        }
        return new ReviewDto(Mapper.result(r), qs);
    }

    @Transactional(readOnly = true)
    public PerformanceDto performance(String username) {
        List<Result> rs = results.findByStudentIdOrderBySubmittedAtDesc(student(username).getId());
        List<SubjectStat> subjects = Stats.bySubject(rs);
        List<String> strengths = subjects.stream().filter(s -> s.avg() >= 70)
                .map(s -> String.format("%s: %.0f%% average", s.subjectName(), s.avg())).toList();
        List<String> improve = subjects.stream().filter(s -> s.avg() < 60)
                .map(s -> String.format("%s: %.0f%% average", s.subjectName(), s.avg())).toList();
        return new PerformanceDto(Stats.block(rs), subjects, rs.stream().map(Mapper::result).toList(), strengths, improve);
    }

    private Student student(String username) {
        return students.findByUserUsername(username).orElseThrow(() -> ApiException.notFound("Student profile"));
    }
}
