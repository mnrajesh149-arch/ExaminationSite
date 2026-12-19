import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../../api.js';
import { Empty, Loading, PageHeader, Panel, ScorePill } from '../../ui.jsx';

export default function Exams() {
  const [subjects, setSubjects] = useState([]);
  const [subjectId, setSubjectId] = useState(null);
  const [exams, setExams] = useState(null);

  useEffect(() => { api.get('/student/subjects').then((r) => setSubjects(r.data)); }, []);
  useEffect(() => {
    setExams(null);
    api.get('/student/exams', { params: subjectId ? { subjectId } : {} }).then((r) => setExams(r.data));
  }, [subjectId]);

  return (
    <>
      <PageHeader title="Take an exam" subtitle="Choose a subject, then start any exam. You can retake an exam as many times as you like." />
      <div className="chips" style={{ marginBottom: 18 }}>
        <button className={`chip ${subjectId === null ? 'active' : ''}`} onClick={() => setSubjectId(null)}>All subjects</button>
        {subjects.map((s) => <button key={s.id} className={`chip ${subjectId === s.id ? 'active' : ''}`} onClick={() => setSubjectId(s.id)}>{s.name}</button>)}
      </div>
      <Panel>
        {!exams ? <Loading /> : exams.length ? (
          <div className="exam-list">{exams.map((e) => (
            <div key={e.id} className="exam-row">
              <div>
                <h3>{e.title}</h3>
                <div className="exam-meta">
                  <span>{e.subjectName}{e.topic ? `: ${e.topic}` : ''}</span>
                  <span><b>{e.questionCount}</b> questions</span><span><b>{e.durationMinutes}</b> minutes</span><span><b>{e.maxMarks}</b> marks</span>
                </div>
                {e.description && <p className="muted" style={{ marginTop: 4 }}>{e.description}</p>}
              </div>
              <div className="last-score">
                {e.myAttempts ? <>Last score<br /><ScorePill value={e.lastPercent} /> · {e.myAttempts}×</> : 'Not attempted'}
              </div>
              <Link className="btn" to={`/student/exam/${e.id}`}>{e.myAttempts ? 'Retake' : 'Start'}</Link>
            </div>))}</div>
        ) : <Empty title="No exams available">Your administrator has not published any exams for this subject yet.</Empty>}
      </Panel>
    </>
  );
}
