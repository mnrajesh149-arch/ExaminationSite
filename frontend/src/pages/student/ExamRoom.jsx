import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import api, { errMsg } from '../../api.js';
import { useToast } from '../../toast.jsx';
import { Loading, Modal } from '../../ui.jsx';

const LETTERS = 'ABCDEF';
const clock = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

export default function ExamRoom() {
  const { examId } = useParams();
  const navigate = useNavigate();
  const toast = useToast();

  const [exam, setExam] = useState(null);
  const [error, setError] = useState('');
  const [idx, setIdx] = useState(0);
  const [answers, setAnswers] = useState({});
  const [left, setLeft] = useState(0);
  const [confirm, setConfirm] = useState(null); // null | 'submit' | 'exit'

  const deadline = useRef(0);
  const started = useRef(false);
  const sending = useRef(false);
  const answersRef = useRef(answers);
  answersRef.current = answers;

  // start (or resume) the attempt once
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    api.post(`/student/exams/${examId}/start`)
      .then((r) => {
        const d = r.data;
        deadline.current = Date.now() + (d.endsAtMillis - d.serverNowMillis);
        try { setAnswers(JSON.parse(sessionStorage.getItem(`es_attempt_${d.attemptId}`)) || {}); } catch { /* ignore */ }
        setLeft(Math.max(0, Math.ceil((deadline.current - Date.now()) / 1000)));
        setExam(d);
      })
      .catch((e) => setError(errMsg(e)));
  }, [examId]);

  // keep answers across refreshes
  useEffect(() => {
    if (exam) sessionStorage.setItem(`es_attempt_${exam.attemptId}`, JSON.stringify(answers));
  }, [answers, exam]);

  const submit = useCallback(async (auto = false) => {
    if (!exam || sending.current) return;
    sending.current = true;
    setConfirm(null);
    try {
      const list = exam.questions.map((q) => ({ questionId: q.id, optionId: answersRef.current[q.id] ?? null }));
      await api.post(`/student/attempts/${exam.attemptId}/submit`, { answers: list });
      sessionStorage.removeItem(`es_attempt_${exam.attemptId}`);
      if (auto) toast('Time is up. Your answers were submitted.');
      navigate(`/student/results/${exam.attemptId}`, { replace: true });
    } catch (e) {
      sending.current = false;
      toast(errMsg(e) + ' Try submitting again.', 'err');
    }
  }, [exam, navigate, toast]);

  // countdown
  useEffect(() => {
    if (!exam) return undefined;
    const t = setInterval(() => {
      const s = Math.max(0, Math.ceil((deadline.current - Date.now()) / 1000));
      setLeft(s);
      if (s === 0) { clearInterval(t); submit(true); }
    }, 250);
    return () => clearInterval(t);
  }, [exam, submit]);

  // warn before closing the tab
  useEffect(() => {
    const warn = (e) => { e.preventDefault(); e.returnValue = ''; };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, []);

  // keyboard: A-F pick an option, arrows move between questions
  useEffect(() => {
    if (!exam || confirm) return undefined;
    const q = exam.questions[idx];
    const onKey = (e) => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
      const k = e.key.toLowerCase();
      const pos = LETTERS.toLowerCase().indexOf(k);
      if (pos >= 0 && pos < q.options.length) setAnswers((a) => ({ ...a, [q.id]: q.options[pos].id }));
      if (e.key === 'ArrowRight') setIdx((i) => Math.min(i + 1, exam.questions.length - 1));
      if (e.key === 'ArrowLeft') setIdx((i) => Math.max(i - 1, 0));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [exam, idx, confirm]);

  if (error) {
    return (
      <div className="main" style={{ margin: '0 auto' }}>
        <div className="panel"><div className="empty">
          <strong>This exam cannot be started</strong><p className="muted">{error}</p>
          <Link className="btn" to="/student/exams">Back to exams</Link>
        </div></div>
      </div>
    );
  }
  if (!exam) return <Loading />;

  const total = exam.questions.length;
  const q = exam.questions[idx];
  const answered = exam.questions.filter((x) => answers[x.id]).length;
  const timerClass = left <= 30 ? 'critical' : left <= 120 ? 'low' : '';

  return (
    <div className="room">
      <div className="room-bar">
        <div><h1>{exam.title}</h1><small>{exam.subjectName}</small></div>
        <div className={`timer ${timerClass}`} role="timer" aria-label="Time left">{clock(left)}</div>
      </div>
      <div className="progress"><div style={{ width: `${(answered / total) * 100}%` }} /></div>

      <div className="room-body">
        <section className="q-card">
          <div className="q-no">Question {idx + 1} of {total}</div>
          <div className="q-text">{q.text}</div>
          {q.options.map((o, i) => (
            <button key={o.id} className={`opt ${answers[q.id] === o.id ? 'selected' : ''}`}
              onClick={() => setAnswers({ ...answers, [q.id]: o.id })} aria-pressed={answers[q.id] === o.id}>
              <span className="bubble">{LETTERS[i]}</span>{o.text}
            </button>
          ))}
          <div className="q-nav">
            <button className="btn secondary" disabled={idx === 0} onClick={() => setIdx(idx - 1)}>Previous</button>
            {answers[q.id] && <button className="btn secondary" onClick={() => setAnswers(({ [q.id]: _, ...rest }) => rest)}>Clear answer</button>}
            {idx < total - 1
              ? <button className="btn" onClick={() => setIdx(idx + 1)}>Next</button>
              : <button className="btn" onClick={() => setConfirm('submit')}>Finish exam</button>}
          </div>
        </section>

        <aside className="sheet">
          <h2>Answer sheet</h2>
          <p className="count">{answered} of {total} answered</p>
          <div className="sheet-grid">
            {exam.questions.map((x, i) => (
              <button key={x.id} className={`${answers[x.id] ? 'done' : ''} ${i === idx ? 'current' : ''}`}
                onClick={() => setIdx(i)} aria-label={`Question ${i + 1}${answers[x.id] ? ', answered' : ''}`}>{i + 1}</button>
            ))}
          </div>
          <button className="btn block" onClick={() => setConfirm('submit')}>Submit exam</button>
          <button className="btn secondary block" style={{ marginTop: 8 }} onClick={() => setConfirm('exit')}>Leave for now</button>
        </aside>
      </div>

      {confirm === 'submit' && (
        <Modal title="Submit your exam?" onClose={() => setConfirm(null)}>
          <p>{answered === total ? 'You answered every question.' : `You have ${total - answered} unanswered ${total - answered === 1 ? 'question' : 'questions'}. They will score zero.`}</p>
          <p className="muted" style={{ marginTop: 6 }}>You cannot change your answers after submitting.</p>
          <div className="modal-foot" style={{ marginTop: 20 }}>
            <button className="btn secondary" onClick={() => setConfirm(null)}>Keep working</button>
            <button className="btn" onClick={() => submit(false)}>Submit exam</button>
          </div>
        </Modal>
      )}
      {confirm === 'exit' && (
        <Modal title="Leave the exam?" onClose={() => setConfirm(null)}>
          <p>The timer keeps running. You can come back and resume until it reaches zero, then your answers are submitted automatically.</p>
          <div className="modal-foot" style={{ marginTop: 20 }}>
            <button className="btn secondary" onClick={() => setConfirm(null)}>Stay</button>
            <button className="btn danger" onClick={() => navigate('/student/exams')}>Leave</button>
          </div>
        </Modal>
      )}
    </div>
  );
}
