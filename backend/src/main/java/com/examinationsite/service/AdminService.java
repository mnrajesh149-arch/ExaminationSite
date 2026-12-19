package com.examinationsite.service;

import com.examinationsite.config.ApiException;
import com.examinationsite.dto.Dtos.*;
import com.examinationsite.model.*;
import com.examinationsite.repository.*;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;
import java.util.stream.Collectors;

@Service
@Transactional
public class AdminService {
    private final UserRepository users;
    private final StudentRepository students;
    private final SubjectRepository subjects;
    private final ExamRepository exams;
    private final QuestionRepository questions;
    private final ResultRepository results;
    private final ExamAttemptRepository attempts;
    private final StudentAnswerRepository answers;
    private final PasswordEncoder encoder;
    private final AuthService auth;

    public AdminService(UserRepository users, StudentRepository students, SubjectRepository subjects,
                        ExamRepository exams, QuestionRepository questions, ResultRepository results,
                        ExamAttemptRepository attempts, StudentAnswerRepository answers,
                        PasswordEncoder encoder, AuthService auth) {
        this.users = users;
        this.students = students;
        this.subjects = subjects;
        this.exams = exams;
        this.questions = questions;
        this.results = results;
        this.attempts = attempts;
        this.answers = answers;
        this.encoder = encoder;
        this.auth = auth;
    }

    // ------------------------------------------------------------------ students
    @Transactional(readOnly = true)
    public List<StudentDto> listStudents() {
        Map<Long, List<Result>> byStudent = results.findAll().stream()
                .collect(Collectors.groupingBy(r -> r.getStudent().getId()));
        return students.findAll().stream()
                .sorted(Comparator.comparing(s -> s.getUser().getFullName().toLowerCase()))
                .map(s -> toDto(s, byStudent.getOrDefault(s.getId(), List.of()))).toList();
    }

    public StudentDto createStudent(StudentRequest r) {
        if (r.password() == null || r.password().length() < 6) {
            throw ApiException.bad("Password must be at least 6 characters");
        }
        Student s = auth.createStudent(r.fullName(), r.username(), r.email(), r.password(),
                r.rollNo(), r.phone(), r.department(), r.active() == null || r.active());
        return toDto(s, List.of());
    }

    public StudentDto updateStudent(Long id, StudentRequest r) {
        Student s = students.findById(id).orElseThrow(() -> ApiException.notFound("Student"));
        User u = s.getUser();
        if (!u.getUsername().equals(r.username().trim()) && users.existsByUsername(r.username().trim()))
            throw ApiException.conflict("Username is already taken");
        if (!u.getEmail().equals(r.email().trim()) && users.existsByEmail(r.email().trim()))
            throw ApiException.conflict("Email is already registered");
        u.setFullName(r.fullName().trim());
        u.setUsername(r.username().trim());
        u.setEmail(r.email().trim());
        if (r.password() != null && !r.password().isBlank()) {
            if (r.password().length() < 6) throw ApiException.bad("Password must be at least 6 characters");
            u.setPasswordHash(encoder.encode(r.password()));
        }
        if (r.active() != null) u.setActive(r.active());
        s.setRollNo(blank(r.rollNo()));
        s.setPhone(blank(r.phone()));
        s.setDepartment(blank(r.department()));
        students.save(s);
        return toDto(s, resultsOf(id));
    }

    public StudentDto setStudentActive(Long id, boolean active) {
        Student s = students.findById(id).orElseThrow(() -> ApiException.notFound("Student"));
        s.getUser().setActive(active);
        students.save(s);
        return toDto(s, resultsOf(id));
    }

    public void deleteStudent(Long id) {
        if (!students.existsById(id)) throw ApiException.notFound("Student");
        answers.deleteAllByStudent(id);
        results.deleteAllByStudent(id);
        attempts.deleteAllByStudent(id);
        students.deleteById(id);
    }

    private List<Result> resultsOf(Long studentId) {
        return results.findByStudentIdOrderBySubmittedAtDesc(studentId);
    }

    private StudentDto toDto(Student s, List<Result> rs) {
        User u = s.getUser();
        return new StudentDto(s.getId(), u.getFullName(), u.getUsername(), u.getEmail(), s.getRollNo(),
                s.getPhone(), s.getDepartment(), u.isActive(), rs.size(), Stats.block(rs).avg());
    }

    // ------------------------------------------------------------------ subjects
    @Transactional(readOnly = true)
    public List<SubjectDto> listSubjects() {
        return subjects.findAll().stream()
                .sorted(Comparator.comparing(s -> s.getName().toLowerCase()))
                .map(s -> new SubjectDto(s.getId(), s.getName(), s.getDescription(), exams.countBySubjectId(s.getId())))
                .toList();
    }

    public SubjectDto createSubject(SubjectRequest r) {
        if (subjects.existsByNameIgnoreCase(r.name().trim())) throw ApiException.conflict("Subject already exists");
        Subject s = new Subject();
        s.setName(r.name().trim());
        s.setDescription(blank(r.description()));
        subjects.save(s);
        return new SubjectDto(s.getId(), s.getName(), s.getDescription(), 0);
    }

    public void deleteSubject(Long id) {
        if (!subjects.existsById(id)) throw ApiException.notFound("Subject");
        if (exams.countBySubjectId(id) > 0) throw ApiException.conflict("Delete or move this subject's exams first");
        subjects.deleteById(id);
    }

    // ------------------------------------------------------------------ exams
    @Transactional(readOnly = true)
    public List<ExamDto> listExams() {
        return exams.findAllByOrderByIdDesc().stream().map(Mapper::exam).toList();
    }

    @Transactional(readOnly = true)
    public ExamDetailDto examDetail(Long id) {
        Exam e = exam(id);
        return new ExamDetailDto(Mapper.exam(e), e.getQuestions().stream().map(Mapper::question).toList());
    }

    public ExamDto createExam(ExamRequest r) {
        Exam e = new Exam();
        apply(e, r);
        exams.save(e);
        return Mapper.exam(e);
    }

    public ExamDto updateExam(Long id, ExamRequest r) {
        Exam e = exam(id);
        apply(e, r);
        exams.save(e);
        return Mapper.exam(e);
    }

    public ExamDto setPublished(Long id, boolean published) {
        Exam e = exam(id);
        if (published && e.getQuestions().isEmpty()) throw ApiException.bad("Add at least one question before publishing");
        e.setPublished(published);
        exams.save(e);
        return Mapper.exam(e);
    }

    public void deleteExam(Long id) {
        if (!exams.existsById(id)) throw ApiException.notFound("Exam");
        answers.deleteAllByExam(id);
        results.deleteAllByExam(id);
        attempts.deleteAllByExam(id);
        exams.deleteById(id);
    }

    private void apply(Exam e, ExamRequest r) {
        e.setTitle(r.title().trim());
        e.setDescription(blank(r.description()));
        e.setSubject(subjects.findById(r.subjectId()).orElseThrow(() -> ApiException.notFound("Subject")));
        e.setTopic(blank(r.topic()));
        e.setDurationMinutes(r.durationMinutes());
        e.setMaxMarks(r.maxMarks());
    }

    private Exam exam(Long id) {
        return exams.findById(id).orElseThrow(() -> ApiException.notFound("Exam"));
    }

    // ------------------------------------------------------------------ questions
    public QuestionDto addQuestion(Long examId, QuestionRequest r) {
        validate(r);
        Exam e = exam(examId);
        Question q = new Question();
        q.setExam(e);
        q.setText(r.text().trim());
        q.setMarks(r.marks());
        for (OptionRequest o : r.options()) q.getOptions().add(option(q, o));
        questions.save(q);
        return Mapper.question(q);
    }

    public QuestionDto updateQuestion(Long id, QuestionRequest r) {
        validate(r);
        Question current = questions.findById(id).orElseThrow(() -> ApiException.notFound("Question"));
        int keep = r.options().size();
        List<AnswerOption> old = current.getOptions();
        if (old.size() > keep) {
            // options that disappear: their recorded answers go with them
            answers.deleteAllBySelectedOptions(old.subList(keep, old.size()).stream().map(AnswerOption::getId).toList());
        }
        Question q = questions.findById(id).orElseThrow(() -> ApiException.notFound("Question"));
        q.setText(r.text().trim());
        q.setMarks(r.marks());
        List<AnswerOption> opts = q.getOptions();
        while (opts.size() > keep) opts.remove(opts.size() - 1);
        for (int i = 0; i < keep; i++) {
            OptionRequest in = r.options().get(i);
            if (i < opts.size()) {
                opts.get(i).setText(in.text().trim());
                opts.get(i).setCorrect(in.correct());
            } else {
                opts.add(option(q, in));
            }
        }
        questions.save(q);
        return Mapper.question(q);
    }

    public void deleteQuestion(Long id) {
        if (!questions.existsById(id)) throw ApiException.notFound("Question");
        answers.deleteAllByQuestion(id);
        questions.deleteById(id);
    }

    private AnswerOption option(Question q, OptionRequest o) {
        AnswerOption a = new AnswerOption();
        a.setQuestion(q);
        a.setText(o.text().trim());
        a.setCorrect(o.correct());
        return a;
    }

    private void validate(QuestionRequest r) {
        if (r.options() == null || r.options().size() < 2) throw ApiException.bad("A question needs at least 2 options");
        long correct = r.options().stream().filter(OptionRequest::correct).count();
        if (correct != 1) throw ApiException.bad("Mark exactly one option as the correct answer");
    }

    // ------------------------------------------------------------------ reports
    @Transactional(readOnly = true)
    public AdminOverview overview() {
        List<Result> all = results.findAllByOrderBySubmittedAtDesc();
        long active = students.findAll().stream().filter(s -> s.getUser().isActive()).count();
        List<Exam> allExams = exams.findAll();
        return new AdminOverview((int) students.count(), (int) active, allExams.size(),
                (int) allExams.stream().filter(Exam::isPublished).count(),
                Stats.block(all), Stats.bySubject(all), Stats.byExam(all),
                all.stream().limit(8).map(Mapper::result).toList());
    }

    @Transactional(readOnly = true)
    public List<StudentStat> studentReport() {
        Map<Long, List<Result>> by = results.findAll().stream()
                .collect(Collectors.groupingBy(r -> r.getStudent().getId()));
        return students.findAll().stream()
                .sorted(Comparator.comparing(s -> s.getUser().getFullName().toLowerCase()))
                .map(s -> {
                    StatBlock b = Stats.block(by.getOrDefault(s.getId(), List.of()));
                    return new StudentStat(s.getId(), s.getUser().getFullName(), s.getRollNo(), s.getDepartment(),
                            b.attempts(), b.avg(), b.min(), b.max(), b.totalScore());
                }).toList();
    }

    @Transactional(readOnly = true)
    public List<SubjectStat> subjectReport() {
        return Stats.bySubject(results.findAll());
    }

    @Transactional(readOnly = true)
    public List<ExamStat> examReport() {
        return Stats.byExam(results.findAll());
    }

    @Transactional(readOnly = true)
    public List<ResultDto> allResults(Long examId, Long studentId) {
        return results.findAllByOrderBySubmittedAtDesc().stream()
                .filter(r -> examId == null || r.getExam().getId().equals(examId))
                .filter(r -> studentId == null || r.getStudent().getId().equals(studentId))
                .map(Mapper::result).toList();
    }

    private static String blank(String s) {
        return s == null || s.isBlank() ? null : s.trim();
    }
}
