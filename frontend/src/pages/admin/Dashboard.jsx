import { useEffect, useState } from 'react';
import { Bar } from 'react-chartjs-2';
import api from '../../api.js';
import { COLORS, baseOptions } from '../../charts.js';
import { Empty, Ledger, Loading, PageHeader, Panel, ScorePill, fmtDateTime, pct } from '../../ui.jsx';

export default function Dashboard() {
  const [d, setD] = useState(null);
  useEffect(() => { api.get('/admin/overview').then((r) => setD(r.data)); }, []);
  if (!d) return <Loading />;

  const chart = {
    labels: d.subjects.map((s) => s.subjectName),
    datasets: [
      { label: 'Average', data: d.subjects.map((s) => s.avg), backgroundColor: COLORS.cobalt, borderRadius: 4 },
      { label: 'Highest', data: d.subjects.map((s) => s.max), backgroundColor: COLORS.green, borderRadius: 4 },
      { label: 'Lowest', data: d.subjects.map((s) => s.min), backgroundColor: '#c3cad6', borderRadius: 4 },
    ],
  };

  return (
    <>
      <PageHeader title="Overview" subtitle="How your students are doing across all exams." />
      <Ledger items={[
        { value: d.totalStudents, label: 'Students', note: `${d.activeStudents} active` },
        { value: d.totalExams, label: 'Exams', note: `${d.publishedExams} published` },
        { value: d.overall.attempts, label: 'Attempts' },
        { value: pct(d.overall.avg), label: 'Average score', note: `${pct(d.overall.min)} to ${pct(d.overall.max)}` },
      ]} />

      <div className="grid-2">
        <Panel title="Scores by subject">
          {d.subjects.length ? <div className="chart-box"><Bar data={chart} options={baseOptions} /></div>
            : <Empty title="No results yet">Scores appear here once students submit exams.</Empty>}
        </Panel>
        <Panel title="Exam results">
          {d.exams.length ? (
            <div className="table-wrap"><table>
              <thead><tr><th>Exam</th><th className="right">Attempts</th><th className="right">Avg</th><th className="right">Min</th><th className="right">Max</th></tr></thead>
              <tbody>{d.exams.map((e) => (
                <tr key={e.examId}>
                  <td><span className="cell-title">{e.title}</span><span className="cell-sub">{e.subjectName}</span></td>
                  <td className="right num">{e.attempts}</td>
                  <td className="right"><ScorePill value={e.avg} /></td>
                  <td className="right num">{pct(e.min)}</td><td className="right num">{pct(e.max)}</td>
                </tr>))}</tbody>
            </table></div>
          ) : <Empty title="Nothing to report">Publish an exam and ask students to take it.</Empty>}
        </Panel>
      </div>

      <Panel title="Latest submissions">
        {d.recent.length ? (
          <div className="table-wrap"><table>
            <thead><tr><th>Student</th><th>Exam</th><th>Submitted</th><th className="right">Marks</th><th className="right">Score</th></tr></thead>
            <tbody>{d.recent.map((r) => (
              <tr key={r.attemptId}>
                <td><span className="cell-title">{r.studentName}</span></td>
                <td>{r.examTitle}</td><td className="muted">{fmtDateTime(r.submittedAt)}</td>
                <td className="right num">{r.score} / {r.maxScore}</td>
                <td className="right"><ScorePill value={r.percentage} /></td>
              </tr>))}</tbody>
          </table></div>
        ) : <Empty title="No submissions yet" />}
      </Panel>
    </>
  );
}
