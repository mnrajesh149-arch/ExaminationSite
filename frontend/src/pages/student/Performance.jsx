import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bar, Line, Radar } from 'react-chartjs-2';
import api from '../../api.js';
import { COLORS, baseOptions } from '../../charts.js';
import { Empty, Ledger, Loading, PageHeader, Panel, ScorePill, fmtDate, num, pct } from '../../ui.jsx';

export default function Performance() {
  const [p, setP] = useState(null);
  useEffect(() => { api.get('/student/performance').then((r) => setP(r.data)); }, []);
  if (!p) return <Loading />;

  const o = p.overall;
  if (!o.attempts) {
    return (
      <>
        <PageHeader title="My performance" />
        <Panel><Empty title="No results to analyse yet">Take your first exam and your statistics will appear here.<br /><Link to="/student/exams">Find an exam</Link></Empty></Panel>
      </>
    );
  }

  const hist = [...p.history].reverse();
  const trend = {
    labels: hist.map((h) => fmtDate(h.submittedAt)),
    datasets: [{ label: 'Score', data: hist.map((h) => h.percentage), borderColor: COLORS.cobalt, backgroundColor: 'rgba(39,71,232,.10)', fill: true, tension: 0.3, pointRadius: 4, pointBackgroundColor: COLORS.cobalt }],
  };
  const bySubject = {
    labels: p.subjects.map((s) => s.subjectName),
    datasets: [
      { label: 'Average', data: p.subjects.map((s) => s.avg), backgroundColor: COLORS.cobalt, borderRadius: 4 },
      { label: 'Highest', data: p.subjects.map((s) => s.max), backgroundColor: COLORS.green, borderRadius: 4 },
      { label: 'Lowest', data: p.subjects.map((s) => s.min), backgroundColor: '#c3cad6', borderRadius: 4 },
    ],
  };
  const radar = {
    labels: p.subjects.map((s) => s.subjectName),
    datasets: [{ label: 'Average', data: p.subjects.map((s) => s.avg), borderColor: COLORS.cobalt, backgroundColor: 'rgba(39,71,232,.18)', pointBackgroundColor: COLORS.cobalt }],
  };

  return (
    <>
      <PageHeader title="My performance" subtitle="Your scores across every exam you have taken." />
      <Ledger items={[
        { value: o.attempts, label: 'Exams attempted' },
        { value: num(o.totalScore), label: 'Cumulative score', note: 'marks earned in total' },
        { value: pct(o.avg), label: 'Average' },
        { value: pct(o.max), label: 'Highest' },
        { value: pct(o.min), label: 'Lowest' },
      ]} />

      <div className="grid-2">
        <Panel title="Progress over time">
          <div className="chart-box"><Line data={trend} options={{ ...baseOptions, plugins: { legend: { display: false } } }} /></div>
        </Panel>
        <Panel title="Subject comparison">
          <div className="chart-box"><Bar data={bySubject} options={baseOptions} /></div>
        </Panel>
      </div>

      <div className="grid-2">
        <Panel title="Strengths and focus areas">
          <h3 style={{ fontSize: 15, marginBottom: 6 }}>Strong subjects</h3>
          {p.strengths.length ? <ul style={{ margin: '0 0 18px', paddingLeft: 20 }}>{p.strengths.map((s) => <li key={s}>{s}</li>)}</ul>
            : <p className="muted" style={{ marginBottom: 18 }}>No subject is above a 70% average yet.</p>}
          <h3 style={{ fontSize: 15, marginBottom: 6 }}>Needs more practice</h3>
          {p.improvements.length ? <ul style={{ margin: 0, paddingLeft: 20 }}>{p.improvements.map((s) => <li key={s}>{s}</li>)}</ul>
            : <p className="muted">No subject is below a 60% average. Keep it up.</p>}
        </Panel>
        {p.subjects.length >= 3 ? (
          <Panel title="Balance across subjects">
            <div className="chart-box"><Radar data={radar} options={{ responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { r: { min: 0, max: 100, ticks: { stepSize: 25, backdropColor: 'transparent' } } } }} /></div>
          </Panel>
        ) : (
          <Panel title="Balance across subjects"><Empty title="Needs three subjects">Attempt exams in at least three subjects to see this chart.</Empty></Panel>
        )}
      </div>

      <Panel title="Exam history">
        <div className="table-wrap"><table>
          <thead><tr><th>Exam</th><th>Subject</th><th>Date</th><th className="right">Correct</th><th className="right">Marks</th><th className="right">Score</th><th /></tr></thead>
          <tbody>{p.history.map((r) => (
            <tr key={r.attemptId}>
              <td className="cell-title">{r.examTitle}</td><td>{r.subjectName}</td><td className="muted">{fmtDate(r.submittedAt)}</td>
              <td className="right num">{r.correctCount}/{r.totalQuestions}</td><td className="right num">{r.score}/{r.maxScore}</td>
              <td className="right"><ScorePill value={r.percentage} /></td>
              <td className="actions"><Link className="btn secondary sm" to={`/student/results/${r.attemptId}`}>Review</Link></td>
            </tr>))}</tbody>
        </table></div>
      </Panel>
    </>
  );
}
