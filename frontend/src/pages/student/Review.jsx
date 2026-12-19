import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import api from '../../api.js';
import { Empty, Loading, PageHeader, Panel, fmtDateTime, pct } from '../../ui.jsx';

const LETTERS = 'ABCDEF';

function Ring({ value }) {
  const r = 62, c = 2 * Math.PI * r;
  const color = value >= 70 ? '#12805c' : value >= 50 ? '#e8a500' : '#d6334b';
  return (
    <div className="ring" role="img" aria-label={`Score ${pct(value)}`}>
      <svg width="150" height="150" viewBox="0 0 150 150">
        <circle cx="75" cy="75" r={r} fill="none" stroke="#e8ecf3" strokeWidth="13" />
        <circle cx="75" cy="75" r={r} fill="none" stroke={color} strokeWidth="13" strokeLinecap="round"
          strokeDasharray={c} strokeDashoffset={c * (1 - value / 100)} />
      </svg>
      <div className="val"><div>{pct(value)}<small>score</small></div></div>
    </div>
  );
}

export default function Review() {
  const { attemptId } = useParams();
  const [d, setD] = useState(null);
  const [missing, setMissing] = useState(false);

  useEffect(() => { api.get(`/student/results/${attemptId}`).then((r) => setD(r.data)).catch(() => setMissing(true)); }, [attemptId]);
  if (missing) return <Panel><Empty title="Result not found"><Link to="/student">Back to home</Link></Empty></Panel>;
  if (!d) return <Loading />;

  const r = d.result;
  const verdict = r.percentage >= 80 ? 'Excellent work.' : r.percentage >= 60 ? 'Good result. A little more practice will lift it.' : r.percentage >= 40 ? 'You are getting there. Review the questions you missed below.' : 'Start with the review below, then try this exam again.';

  return (
    <>
      <PageHeader title={r.examTitle} subtitle={`${r.subjectName} · submitted ${fmtDateTime(r.submittedAt)}`}>
        <Link className="btn secondary" to="/student/exams">More exams</Link>
        <Link className="btn" to={`/student/exam/${r.examId}`}>Retake</Link>
      </PageHeader>

      <Panel>
        <div className="score-hero">
          <Ring value={r.percentage} />
          <div>
            <h2 style={{ fontSize: 24 }}>{r.score} out of {r.maxScore} marks</h2>
            <p className="muted" style={{ marginTop: 6 }}>You answered {r.correctCount} of {r.totalQuestions} questions correctly. {verdict}</p>
          </div>
        </div>
      </Panel>

      <Panel title="Review your answers">
        {d.questions.map((q, n) => (
          <div className="review-q" key={q.id}>
            <div className="q-no">Question {n + 1} · {q.correct ? 'Correct' : q.selectedOptionId ? 'Incorrect' : 'Not answered'}</div>
            <div className="q-text">{q.text}</div>
            {q.options.map((o, i) => {
              const chosen = q.selectedOptionId === o.id;
              const cls = o.correct ? 'right' : chosen ? 'wrong' : '';
              return (
                <div key={o.id} className={`opt static ${cls}`}>
                  <span className="bubble">{o.correct ? '✓' : chosen ? '✕' : LETTERS[i]}</span>{o.text}
                  {chosen && <span className="tag">Your answer</span>}
                  {o.correct && !chosen && <span className="tag">Correct answer</span>}
                </div>
              );
            })}
          </div>
        ))}
      </Panel>
    </>
  );
}
