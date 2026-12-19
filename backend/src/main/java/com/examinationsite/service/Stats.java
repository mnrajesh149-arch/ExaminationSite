package com.examinationsite.service;

import com.examinationsite.dto.Dtos.*;
import com.examinationsite.model.Result;

import java.util.*;
import java.util.stream.Collectors;

/** Average / minimum / maximum calculations shared by the student and admin reports. */
public final class Stats {
    private Stats() {}

    public static double round(double v) {
        return Math.round(v * 100.0) / 100.0;
    }

    public static StatBlock block(List<Result> rs) {
        if (rs.isEmpty()) return new StatBlock(0, 0, 0, 0, 0);
        DoubleSummaryStatistics s = rs.stream().mapToDouble(Result::getPercentage).summaryStatistics();
        double total = rs.stream().mapToDouble(Result::getScore).sum();
        return new StatBlock(rs.size(), round(s.getAverage()), round(s.getMin()), round(s.getMax()), round(total));
    }

    public static List<SubjectStat> bySubject(List<Result> rs) {
        Map<Long, List<Result>> grouped = rs.stream()
                .collect(Collectors.groupingBy(r -> r.getExam().getSubject().getId(), LinkedHashMap::new, Collectors.toList()));
        List<SubjectStat> out = new ArrayList<>();
        grouped.forEach((id, list) -> {
            StatBlock b = block(list);
            out.add(new SubjectStat(id, list.get(0).getExam().getSubject().getName(), b.attempts(), b.avg(), b.min(), b.max()));
        });
        out.sort(Comparator.comparing(SubjectStat::subjectName));
        return out;
    }

    public static List<ExamStat> byExam(List<Result> rs) {
        Map<Long, List<Result>> grouped = rs.stream()
                .collect(Collectors.groupingBy(r -> r.getExam().getId(), LinkedHashMap::new, Collectors.toList()));
        List<ExamStat> out = new ArrayList<>();
        grouped.forEach((id, list) -> {
            StatBlock b = block(list);
            var e = list.get(0).getExam();
            out.add(new ExamStat(id, e.getTitle(), e.getSubject().getName(), b.attempts(), b.avg(), b.min(), b.max()));
        });
        out.sort(Comparator.comparing(ExamStat::title));
        return out;
    }
}
