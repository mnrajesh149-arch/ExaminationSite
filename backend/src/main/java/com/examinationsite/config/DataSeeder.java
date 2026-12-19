package com.examinationsite.config;

import com.examinationsite.model.*;
import com.examinationsite.repository.*;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.time.LocalDateTime;

/** Loads a demo admin, demo students, four sample exams and some past results on first start. */
@Component
public class DataSeeder implements CommandLineRunner {
    private final UserRepository users;
    private final StudentRepository students;
    private final SubjectRepository subjects;
    private final ExamRepository exams;
    private final ExamAttemptRepository attempts;
    private final ResultRepository results;
    private final PasswordEncoder encoder;
    private final boolean enabled;

    public DataSeeder(UserRepository users, StudentRepository students, SubjectRepository subjects,
                      ExamRepository exams, ExamAttemptRepository attempts, ResultRepository results,
                      PasswordEncoder encoder, @Value("${app.seed-demo-data}") boolean enabled) {
        this.users = users;
        this.students = students;
        this.subjects = subjects;
        this.exams = exams;
        this.attempts = attempts;
        this.results = results;
        this.encoder = encoder;
        this.enabled = enabled;
    }

    @Override
    public void run(String... args) {
        if (!enabled || users.count() > 0) return;

        User admin = user("Exam Administrator", "admin", "admin@examinationsite.local", "Admin@123", Role.ADMIN);
        users.save(admin);

        Student aarav = student("Aarav Sharma", "student", "aarav@examinationsite.local", "CS2601", "MCA");
        Student priya = student("Priya Nair", "priya", "priya@examinationsite.local", "CS2602", "MCA");
        Student arjun = student("Arjun Rao", "arjun", "arjun@examinationsite.local", "CS2603", "MCA");
        Student meera = student("Meera Iyer", "meera", "meera@examinationsite.local", "CS2604", "MBA");

        Subject prog = subject("Programming", "Languages and core concepts");
        Subject db = subject("Databases", "Relational design and SQL");
        Subject apt = subject("Aptitude", "Quantitative and logical reasoning");
        Subject ds = subject("Data Structures", "Structures and algorithms");

        Exam java = exam(prog, "Java Fundamentals", "Core Java", 15, 50,
                "Language basics, collections and the JVM.", new Object[][]{
                {"Which keyword prevents a class from being subclassed?", 1, "abstract", "final", "static", "private"},
                {"What is the default value of an int instance variable?", 0, "0", "null", "1", "undefined"},
                {"Which collection does not allow duplicate elements?", 2, "ArrayList", "LinkedList", "HashSet", "Vector"},
                {"Which interface does ArrayList implement?", 3, "Map", "Queue", "Set", "List"},
                {"Which method is the entry point of a Java application?", 1, "start()", "public static void main(String[] args)", "run()", "init()"}});

        Exam sql = exam(db, "SQL Essentials", "Queries and joins", 15, 50,
                "Filtering, grouping, joins and constraints.", new Object[][]{
                {"Which clause filters rows after grouping?", 2, "WHERE", "ORDER BY", "HAVING", "LIMIT"},
                {"Which join returns only rows that match in both tables?", 0, "INNER JOIN", "LEFT JOIN", "CROSS JOIN", "FULL JOIN"},
                {"Which keyword removes duplicate rows from a result?", 1, "UNIQUE", "DISTINCT", "SINGLE", "DIFFERENT"},
                {"Which statement changes existing rows in a table?", 3, "INSERT", "ALTER", "MODIFY", "UPDATE"},
                {"A PRIMARY KEY column must be...", 2, "numeric only", "indexed twice", "unique and not null", "the first column"}});

        Exam quant = exam(apt, "Quantitative Sprint", "Arithmetic", 20, 100,
                "Percentages, speed, series and interest.", new Object[][]{
                {"What is 20% of 250?", 1, "40", "50", "60", "25"},
                {"How long does a car at 60 km/h take to cover 150 km?", 2, "2 hours", "3 hours", "2.5 hours", "2.25 hours"},
                {"What comes next: 2, 6, 12, 20, ?", 0, "30", "28", "32", "24"},
                {"If 3x + 7 = 22, what is x?", 3, "3", "4", "6", "5"},
                {"Simple interest on 5,000 at 8% a year for 3 years is...", 1, "1,000", "1,200", "1,500", "1,800"}});

        Exam dsExam = exam(ds, "Data Structures Check", "Stacks, queues, trees", 15, 50,
                "Core structures and their complexity.", new Object[][]{
                {"Which structure follows last in, first out?", 0, "Stack", "Queue", "Heap", "Graph"},
                {"What is the time complexity of binary search?", 2, "O(n)", "O(1)", "O(log n)", "O(n log n)"},
                {"Which structure follows first in, first out?", 1, "Stack", "Queue", "Tree", "Set"},
                {"Worst-case search in an unsorted array takes...", 3, "O(1)", "O(log n)", "O(n log n)", "O(n)"},
                {"Which traversal of a binary search tree gives sorted order?", 2, "Preorder", "Postorder", "Inorder", "Level order"}});

        // past results so the charts have something to show
        past(aarav, java, 60, 20); past(aarav, sql, 80, 16); past(aarav, quant, 40, 12); past(aarav, dsExam, 60, 8);
        past(aarav, java, 80, 5); past(aarav, quant, 60, 3); past(aarav, sql, 100, 1);
        past(priya, java, 100, 18); past(priya, sql, 80, 14); past(priya, dsExam, 80, 9); past(priya, quant, 80, 4);
        past(arjun, java, 40, 15); past(arjun, sql, 60, 11); past(arjun, quant, 20, 7); past(arjun, dsExam, 40, 2);
        past(meera, java, 80, 10); past(meera, sql, 60, 6); past(meera, quant, 100, 2);
    }

    private User user(String name, String username, String email, String pw, Role role) {
        User u = new User();
        u.setFullName(name);
        u.setUsername(username);
        u.setEmail(email);
        u.setPasswordHash(encoder.encode(pw));
        u.setRole(role);
        return u;
    }

    private Student student(String name, String username, String email, String roll, String dept) {
        Student s = new Student();
        s.setUser(user(name, username, email, "Student@123", Role.STUDENT));
        s.setRollNo(roll);
        s.setDepartment(dept);
        return students.save(s);
    }

    private Subject subject(String name, String desc) {
        Subject s = new Subject();
        s.setName(name);
        s.setDescription(desc);
        return subjects.save(s);
    }

    /** Each row: question text, index of the correct option, then the options. */
    private Exam exam(Subject subject, String title, String topic, int minutes, int marks, String desc, Object[][] rows) {
        Exam e = new Exam();
        e.setSubject(subject);
        e.setTitle(title);
        e.setTopic(topic);
        e.setDurationMinutes(minutes);
        e.setMaxMarks(marks);
        e.setDescription(desc);
        e.setPublished(true);
        for (Object[] row : rows) {
            Question q = new Question();
            q.setExam(e);
            q.setText((String) row[0]);
            q.setMarks(1);
            int correct = (Integer) row[1];
            for (int i = 2; i < row.length; i++) {
                AnswerOption o = new AnswerOption();
                o.setQuestion(q);
                o.setText((String) row[i]);
                o.setCorrect(i - 2 == correct);
                q.getOptions().add(o);
            }
            e.getQuestions().add(q);
        }
        return exams.save(e);
    }

    private void past(Student s, Exam e, int percent, int daysAgo) {
        LocalDateTime at = LocalDateTime.now().minusDays(daysAgo).withHour(11).withMinute(30);
        ExamAttempt a = new ExamAttempt();
        a.setStudent(s);
        a.setExam(e);
        a.setStartedAt(at.minusMinutes(10));
        a.setEndsAt(at.plusMinutes(e.getDurationMinutes()));
        a.setSubmittedAt(at);
        a.setStatus(AttemptStatus.SUBMITTED);
        attempts.save(a);

        int total = e.getQuestions().size();
        Result r = new Result();
        r.setAttempt(a);
        r.setStudent(s);
        r.setExam(e);
        r.setTotalQuestions(total);
        r.setCorrectCount((int) Math.round(percent / 100.0 * total));
        r.setMaxScore(e.getMaxMarks());
        r.setScore(percent / 100.0 * e.getMaxMarks());
        r.setPercentage(percent);
        r.setSubmittedAt(at);
        results.save(r);
    }
}
