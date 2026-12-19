package com.examinationsite.repository;

import com.examinationsite.model.Result;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface ResultRepository extends JpaRepository<Result, Long> {
    List<Result> findAllByOrderBySubmittedAtDesc();
    List<Result> findByStudentIdOrderBySubmittedAtDesc(Long studentId);
    Optional<Result> findByAttemptId(Long attemptId);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("delete from Result r where r.exam.id = :examId")
    void deleteAllByExam(@Param("examId") Long examId);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("delete from Result r where r.student.id = :studentId")
    void deleteAllByStudent(@Param("studentId") Long studentId);
}
