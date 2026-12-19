package com.examinationsite.repository;

import com.examinationsite.model.AttemptStatus;
import com.examinationsite.model.ExamAttempt;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;

public interface ExamAttemptRepository extends JpaRepository<ExamAttempt, Long> {
    Optional<ExamAttempt> findFirstByStudentIdAndExamIdAndStatus(Long studentId, Long examId, AttemptStatus status);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("delete from ExamAttempt t where t.exam.id = :examId")
    void deleteAllByExam(@Param("examId") Long examId);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("delete from ExamAttempt t where t.student.id = :studentId")
    void deleteAllByStudent(@Param("studentId") Long studentId);
}
