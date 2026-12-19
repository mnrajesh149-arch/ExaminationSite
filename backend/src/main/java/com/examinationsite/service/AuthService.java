package com.examinationsite.service;

import com.examinationsite.config.ApiException;
import com.examinationsite.config.JwtService;
import com.examinationsite.dto.Dtos.*;
import com.examinationsite.model.Role;
import com.examinationsite.model.Student;
import com.examinationsite.model.User;
import com.examinationsite.repository.StudentRepository;
import com.examinationsite.repository.UserRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional
public class AuthService {
    private final UserRepository users;
    private final StudentRepository students;
    private final PasswordEncoder encoder;
    private final JwtService jwt;
    private final String adminCode;

    public AuthService(UserRepository users, StudentRepository students, PasswordEncoder encoder,
                       JwtService jwt, @Value("${app.admin-code}") String adminCode) {
        this.users = users;
        this.students = students;
        this.encoder = encoder;
        this.jwt = jwt;
        this.adminCode = adminCode;
    }

    public AuthResponse register(RegisterRequest r) {
        boolean wantsAdmin = "ADMIN".equalsIgnoreCase(r.role());
        User user;
        if (wantsAdmin) {
            if (r.adminCode() == null || !r.adminCode().equals(adminCode)) {
                throw new ApiException(HttpStatus.FORBIDDEN, "Invalid administrator code");
            }
            checkUnique(r.username(), r.email());
            user = newUser(r.fullName(), r.username(), r.email(), r.password(), Role.ADMIN, true);
            users.save(user);
        } else {
            user = createStudent(r.fullName(), r.username(), r.email(), r.password(),
                    r.rollNo(), r.phone(), r.department(), true).getUser();
        }
        return new AuthResponse(jwt.generate(user), Mapper.user(user));
    }

    public AuthResponse login(LoginRequest r) {
        User user = users.findByUsername(r.username().trim())
                .filter(u -> encoder.matches(r.password(), u.getPasswordHash()))
                .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "Wrong username or password"));
        if (!user.isActive()) {
            throw new ApiException(HttpStatus.FORBIDDEN, "This account is deactivated. Contact your administrator.");
        }
        return new AuthResponse(jwt.generate(user), Mapper.user(user));
    }

    @Transactional(readOnly = true)
    public UserInfo me(String username) {
        return users.findByUsername(username).map(Mapper::user)
                .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "Session expired"));
    }

    /** Shared by self-registration and by the admin "add student" form. */
    public Student createStudent(String fullName, String username, String email, String password,
                                 String rollNo, String phone, String department, boolean active) {
        checkUnique(username, email);
        User user = newUser(fullName, username, email, password, Role.STUDENT, active);
        Student s = new Student();
        s.setUser(user);
        s.setRollNo(blankToNull(rollNo));
        s.setPhone(blankToNull(phone));
        s.setDepartment(blankToNull(department));
        return students.save(s);
    }

    public void checkUnique(String username, String email) {
        if (users.existsByUsername(username.trim())) throw ApiException.conflict("Username is already taken");
        if (users.existsByEmail(email.trim())) throw ApiException.conflict("Email is already registered");
    }

    private User newUser(String fullName, String username, String email, String password, Role role, boolean active) {
        User u = new User();
        u.setFullName(fullName.trim());
        u.setUsername(username.trim());
        u.setEmail(email.trim());
        u.setPasswordHash(encoder.encode(password));
        u.setRole(role);
        u.setActive(active);
        return u;
    }

    private static String blankToNull(String s) {
        return s == null || s.isBlank() ? null : s.trim();
    }
}
