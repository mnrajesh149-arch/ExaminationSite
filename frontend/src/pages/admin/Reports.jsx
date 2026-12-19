import { useEffect, useMemo, useState } from 'react';
import { Bar } from 'react-chartjs-2';
import api from '../../api.js';
import { COLORS, baseOptions } from '../../charts.js';
import { Empty, Loading, PageHeader, Panel, ScorePill, downloadCsv, fmtDateTime, pct } from '../../ui.jsx';

const TABS = [['students', 'By student'], ['subjects', 'By subject'], ['exams', 'By exam'], ['results', 'All results']];

export default function Reports() {
  const [tab, setTab] = useState('students');
  const [data, setData] = useState({});
  const [examFilter, setExamFilter] = useState('');
  const [exams, setExams] = useState([]);

  useEffect(() => {
    Promise.all([
      api.get('/admin/reports/students'), api.get('/admin/reports/subjects'),
      api.get('/admin/reports/exams'), api.get('/admin/results'), api.get('/admin/exams'),
    ]).then(([s, sub, e, r, ex]) => { setData({ students: s.data, subjects: sub.data, exams: e.data, results: r.data }); setExams(ex.data); });
  }, []);

  const results = useMemo(() => (data.results ?? []).filter((r) => !examFilter || String(r.examId) === examFilter), [data, examFilter]);
  if (!data.students) return <Loading />;

  const chartOf = (rows, label) => ({
    labels: rows.map(label),
    datasets: [
      { label: 'Average', data: rows.map((r) => r.avg), backgroundColor: COLORS.cobalt, borderRadius: 4 },
      { label: 'Highest', data: rows.map((r) => r.max), backgroundColor: COLORS.green, borderRadius: 4 },
      { label: 'Lowest', data: rows.map((r) => r.min), backgroundColor: '#c3cad6', borderRadius: 4 },
    ],
  });

  const exportCsv = () => {
    if (tab === 'students') downloadCsv('student-report.csv', [['Student', 'Roll no', 'Department', 'Exams attempted', 'Average %', 'Min %', 'Max %', 'Total score'], ...data.students.map((s) => [s.name, s.rollNo, s.department, s.attempts, s.avg, s.min, s.max, s.totalScore])]);
    if (tab === 'subjects') downloadCsv('subject-report.csv', [['Subject', 'Attempts', 'Average %', 'Min %', 'Max %'], ...data.subjects.map((s) => [s.subjectName, s.attempts, s.avg, s.min, s.max])]);
    if (tab === 'exams') downloadCsv('exam-report.csv', [['Exam', 'Subject', 'Attempts', 'Average %', 'Min %', 'Max %'], ...data.exams.map((s) => [s.title, s.subjectName, s.attempts, s.avg, s.min, s.max])]);
    if (tab === 'results') downloadCsv('results.csv', [['Student', 'Exam', 'Subject', 'Submitted', 'Score', 'Max', 'Percent'], ...results.map((r) => [r.studentName, r.examTitle, r.subjectName, r.submittedAt, r.score, r.maxScore, r.percentage])]);
  };

  const withData = data.students.filter((s) => s.attempts > 0);

  return (
    <>
      <PageHeader title="Reports" subtitle="Average, lowest and highest scores, in tables you can export.">
        <button className="btn secondary" onClick={exportCsv}>Export CSV</button>
      </PageHeader>
      <div className="chips" style={{ marginBottom: 18 }} role="tablist">
        {TABS.map(([k, label]) => <button key={k} role="tab" aria-selected={tab === k} className={`chip ${tab === k ? 'active' : ''}`} onClick={() => setTab(k)}>{label}</button>)}
      </div>

      {tab === 'students' && (
        <>
          <Panel title="Student performance">
            {withData.length ? <div className="chart-box"><Bar data={chartOf(withData, (s) => s.name)} options={baseOptions} /></div> : <Empty title="No results yet" />}
          </Panel>
          <Panel>
            <div className="table-wrap"><table>
              <thead><tr><th>Student</th><th>Roll no.</th><th className="right">Exams</th><th className="right">Average</th><th className="right">Lowest</th><th className="right">Highest</th><th className="right">Total score</th></tr></thead>
              <tbody>{data.students.map((s) => (
                <tr key={s.studentId}>
                  <td><span className="cell-title">{s.name}</span><span className="cell-sub">{s.department}</span></td><td>{s.rollNo || '–'}</td>
                  <td className="right num">{s.attempts}</td>
                  <td className="right">{s.attempts ? <ScorePill value={s.avg} /> : '–'}</td>
                  <td className="right num">{s.attempts ? pct(s.min) : '–'}</td><td className="right num">{s.attempts ? pct(s.max) : '–'}</td>
                  <td className="right num">{s.totalScore}</td>
                </tr>))}</tbody>
            </table></div>
          </Panel>
        </>
      )}

      {tab === 'subjects' && (
        <>
          <Panel title="Subject statistics">
            {data.subjects.length ? <div className="chart-box"><Bar data={chartOf(data.subjects, (s) => s.subjectName)} options={baseOptions} /></div> : <Empty title="No results yet" />}
          </Panel>
          <Panel>
            <table>
              <thead><tr><th>Subject</th><th className="right">Attempts</th><th className="right">Average</th><th className="right">Lowest</th><th className="right">Highest</th></tr></thead>
              <tbody>{data.subjects.map((s) => (
                <tr key={s.subjectId}><td className="cell-title">{s.subjectName}</td><td className="right num">{s.attempts}</td>
                  <td className="right"><ScorePill value={s.avg} /></td><td className="right num">{pct(s.min)}</td><td className="right num">{pct(s.max)}</td></tr>))}</tbody>
            </table>
          </Panel>
        </>
      )}

      {tab === 'exams' && (
        <>
          <Panel title="Exam statistics">
            {data.exams.length ? <div className="chart-box"><Bar data={chartOf(data.exams, (s) => s.title)} options={baseOptions} /></div> : <Empty title="No results yet" />}
          </Panel>
          <Panel>
            <div className="table-wrap"><table>
              <thead><tr><th>Exam</th><th>Subject</th><th className="right">Attempts</th><th className="right">Average</th><th className="right">Lowest</th><th className="right">Highest</th></tr></thead>
              <tbody>{data.exams.map((s) => (
                <tr key={s.examId}><td className="cell-title">{s.title}</td><td>{s.subjectName}</td><td className="right num">{s.attempts}</td>
                  <td className="right"><ScorePill value={s.avg} /></td><td className="right num">{pct(s.min)}</td><td className="right num">{pct(s.max)}</td></tr>))}</tbody>
            </table></div>
          </Panel>
        </>
      )}

      {tab === 'results' && (
        <Panel>
          <div className="toolbar">
            <select value={examFilter} onChange={(e) => setExamFilter(e.target.value)} aria-label="Filter by exam">
              <option value="">All exams</option>
              {exams.map((x) => <option key={x.id} value={x.id}>{x.title}</option>)}
            </select>
            <span className="muted">{results.length} results</span>
          </div>
          {results.length ? (
            <div className="table-wrap"><table>
              <thead><tr><th>Student</th><th>Exam</th><th>Subject</th><th>Submitted</th><th className="right">Correct</th><th className="right">Marks</th><th className="right">Score</th></tr></thead>
              <tbody>{results.map((r) => (
                <tr key={r.attemptId}>
                  <td className="cell-title">{r.studentName}</td><td>{r.examTitle}</td><td>{r.subjectName}</td>
                  <td className="muted">{fmtDateTime(r.submittedAt)}</td>
                  <td className="right num">{r.correctCount}/{r.totalQuestions}</td>
                  <td className="right num">{r.score}/{r.maxScore}</td>
                  <td className="right"><ScorePill value={r.percentage} /></td>
                </tr>))}</tbody>
            </table></div>
          ) : <Empty title="No results match" />}
        </Panel>
      )}
    </>
  );
}
