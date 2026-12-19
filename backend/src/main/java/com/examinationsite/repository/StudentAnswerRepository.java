package com.examinationsite.repository;

import com.examinationsite.model.StudentAnswer;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Collection;
import java.util.List;

public interface StudentAnswerRepository extends JpaRepository<StudentAnswer, Long> {
    List<StudentAnswer> findByAttemptId(Long attemptId);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("delete from StudentAnswer a where a.attempt.id in (select t.id from ExamAttempt t where t.exam.id = :examId)")
    void deleteAllByExam(@Param("examId") Long examId);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("delete from StudentAnswer a where a.attempt.id in (select t.id from ExamAttempt t where t.student.id = :studentId)")
    void deleteAllByStudent(@Param("studentId") Long studentId);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("delete from StudentAnswer a where a.question.id = :questionId")
    void deleteAllByQuestion(@Param("questionId") Long questionId);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("delete from StudentAnswer a where a.selectedOption.id in :optionIds")
    void deleteAllBySelectedOptions(@Param("optionIds") Collection<Long> optionIds);
}
