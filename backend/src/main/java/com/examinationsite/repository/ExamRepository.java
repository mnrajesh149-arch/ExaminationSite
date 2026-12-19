package com.examinationsite.repository;

import com.examinationsite.model.Exam;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ExamRepository extends JpaRepository<Exam, Long> {
    List<Exam> findByPublishedTrueOrderByIdDesc();
    List<Exam> findAllByOrderByIdDesc();
    long countBySubjectId(Long subjectId);
}
