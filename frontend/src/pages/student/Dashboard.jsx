import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Line } from 'react-chartjs-2';
import api from '../../api.js';
import { useAuth } from '../../auth.jsx';
import { COLORS, baseOptions } from '../../charts.js';
import { Empty, Ledger, Loading, PageHeader, Panel, ScorePill, fmtDate, pct } from '../../ui.jsx';

export default function Dashboard() {
  const { user } = useAuth();
  const [perf, setPerf] = useState(null);
  const [exams, setExams] = useState(null);

  useEffect(() => {
    api.get('/student/performance').then((r) => setPerf(r.data));
    api.get('/student/exams').then((r) => setExams(r.data));
  }, []);
  if (!perf || !exams) return <Loading />;

  const o = perf.overall;
  const hist = [...perf.history].reverse();
  const trend = {
    labels: hist.map((h) => fmtDate(h.submittedAt)),
    datasets: [{ label: 'Score', data: hist.map((h) => h.percentage), borderColor: COLORS.cobalt, backgroundColor: 'rgba(39,71,232,.10)', fill: true, tension: 0.3, pointRadius: 4, pointBackgroundColor: COLORS.cobalt }],
  };
  const todo = exams.filter((e) => e.myAttempts === 0).slice(0, 4);

  return (
    <>
      <PageHeader title={`Hello, ${user.fullName.split(' ')[0]}`} subtitle={o.attempts ? `You have taken ${o.attempts} ${o.attempts === 1 ? 'exam' : 'exams'} so far.` : 'Pick an exam to get started.'}>
        <Link className="btn" to="/student/exams">Take an exam</Link>
      </PageHeader>

      <Ledger items={[
        { value: o.attempts, label: 'Exams attempted' },
        { value: pct(o.avg), label: 'Average score' },
        { value: o.attempts ? pct(o.max) : '–', label: 'Highest score' },
        { value: o.attempts ? pct(o.min) : '–', label: 'Lowest score' },
      ]} />

      <div className="grid-2">
        <Panel title="Your scores over time">
          {hist.length ? <div className="chart-box"><Line data={trend} options={{ ...baseOptions, plugins: { legend: { display: false } } }} /></div>
            : <Empty title="No scores yet">Your first result will start this chart.</Empty>}
        </Panel>
        <Panel title="Not attempted yet" action={<Link to="/student/exams">See all exams</Link>}>
          {todo.length ? (
            <div className="exam-list">{todo.map((e) => (
              <div key={e.id} className="exam-row" style={{ gridTemplateColumns: '1fr auto' }}>
                <div><h3>{e.title}</h3><div className="exam-meta"><span>{e.subjectName}</span><span><b>{e.questionCount}</b> questions</span><span><b>{e.durationMinutes}</b> min</span></div></div>
                <Link className="btn sm" to={`/student/exam/${e.id}`}>Start</Link>
              </div>))}</div>
          ) : <Empty title="You have attempted every exam">New exams will show up here.</Empty>}
        </Panel>
      </div>

      <Panel title="Recent results" action={<Link to="/student/performance">Full analysis</Link>}>
        {perf.history.length ? (
          <div className="table-wrap"><table>
            <thead><tr><th>Exam</th><th>Subject</th><th>Date</th><th className="right">Marks</th><th className="right">Score</th><th /></tr></thead>
            <tbody>{perf.history.slice(0, 5).map((r) => (
              <tr key={r.attemptId}>
                <td className="cell-title">{r.examTitle}</td><td>{r.subjectName}</td><td className="muted">{fmtDate(r.submittedAt)}</td>
                <td className="right num">{r.score}/{r.maxScore}</td><td className="right"><ScorePill value={r.percentage} /></td>
                <td className="actions"><Link className="btn secondary sm" to={`/student/results/${r.attemptId}`}>Review</Link></td>
              </tr>))}</tbody>
          </table></div>
        ) : <Empty title="Nothing here yet" />}
      </Panel>
    </>
  );
}
