import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import api, { errMsg } from '../../api.js';
import { useToast } from '../../toast.jsx';
import { Bubbles, Empty, Field, Loading, Modal, PageHeader, Panel, Pill } from '../../ui.jsx';

const blankQuestion = () => ({
  text: '', marks: 1,
  options: [{ text: '', correct: true }, { text: '', correct: false }, { text: '', correct: false }, { text: '', correct: false }],
});

export default function ExamEditor() {
  const { id } = useParams();
  const toast = useToast();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [subjects, setSubjects] = useState([]);
  const [settings, setSettings] = useState(null);
  const [q, setQ] = useState(null); // question being edited or created
  const [error, setError] = useState('');

  const load = () => api.get(`/admin/exams/${id}`).then((r) => {
    setData(r.data);
    const e = r.data.exam;
    setSettings({ title: e.title, description: e.description ?? '', subjectId: e.subjectId, topic: e.topic ?? '', durationMinutes: e.durationMinutes, maxMarks: e.maxMarks });
  });
  useEffect(() => { load(); api.get('/admin/subjects').then((r) => setSubjects(r.data)); }, [id]);
  if (!data || !settings) return <Loading />;
  const { exam, questions } = data;

  const saveSettings = async (e) => {
    e.preventDefault();
    try {
      await api.put(`/admin/exams/${id}`, { ...settings, subjectId: Number(settings.subjectId), durationMinutes: Number(settings.durationMinutes), maxMarks: Number(settings.maxMarks) });
      toast('Exam settings saved'); load();
    } catch (err) { toast(errMsg(err), 'err'); }
  };

  const publish = async () => {
    try { await api.patch(`/admin/exams/${id}/publish`, null, { params: { value: !exam.published } }); toast(exam.published ? 'Exam unpublished' : 'Exam published'); load(); }
    catch (err) { toast(errMsg(err), 'err'); }
  };

  const saveQuestion = async (e) => {
    e.preventDefault();
    setError('');
    const body = { text: q.text, marks: Number(q.marks), options: q.options.map((o) => ({ text: o.text, correct: o.correct })) };
    try {
      if (q.id) await api.put(`/admin/questions/${q.id}`, body);
      else await api.post(`/admin/exams/${id}/questions`, body);
      toast(q.id ? 'Question updated' : 'Question added');
      setQ(null); load();
    } catch (err) { setError(errMsg(err)); }
  };

  const removeQuestion = async (x) => {
    if (!window.confirm('Delete this question?')) return;
    try { await api.delete(`/admin/questions/${x.id}`); toast('Question deleted'); load(); }
    catch (err) { toast(errMsg(err), 'err'); }
  };

  const setOpt = (i, patch) => setQ({ ...q, options: q.options.map((o, j) => (j === i ? { ...o, ...patch } : patch.correct ? { ...o, correct: false } : o)) });
  const addOpt = () => q.options.length < 6 && setQ({ ...q, options: [...q.options, { text: '', correct: false }] });
  const dropOpt = (i) => {
    if (q.options.length <= 2) return;
    const options = q.options.filter((_, j) => j !== i);
    if (!options.some((o) => o.correct)) options[0].correct = true;
    setQ({ ...q, options });
  };

  return (
    <>
      <PageHeader title={exam.title} subtitle={`${exam.subjectName}${exam.topic ? ' · ' + exam.topic : ''}`}>
        <Link className="btn secondary" to="/admin/exams">Back to exams</Link>
        <button className="btn" onClick={publish}>{exam.published ? 'Unpublish' : 'Publish exam'}</button>
      </PageHeader>

      <Panel title="Exam settings" action={exam.published ? <Pill kind="good">Published</Pill> : <Pill>Draft</Pill>}>
        <form onSubmit={saveSettings}>
          <div className="row">
            <Field label="Title"><input required value={settings.title} onChange={(e) => setSettings({ ...settings, title: e.target.value })} /></Field>
            <Field label="Subject"><select value={settings.subjectId} onChange={(e) => setSettings({ ...settings, subjectId: e.target.value })}>{subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select></Field>
          </div>
          <div className="row">
            <Field label="Topic"><input value={settings.topic} onChange={(e) => setSettings({ ...settings, topic: e.target.value })} /></Field>
            <div className="row">
              <Field label="Minutes"><input type="number" min={1} max={300} value={settings.durationMinutes} onChange={(e) => setSettings({ ...settings, durationMinutes: e.target.value })} /></Field>
              <Field label="Max marks"><input type="number" min={1} max={1000} value={settings.maxMarks} onChange={(e) => setSettings({ ...settings, maxMarks: e.target.value })} /></Field>
            </div>
          </div>
          <Field label="Description"><input value={settings.description} onChange={(e) => setSettings({ ...settings, description: e.target.value })} /></Field>
          <button className="btn secondary">Save settings</button>
        </form>
      </Panel>

      <Panel title={`Questions (${questions.length})`} action={<button className="btn sm" onClick={() => { setError(''); setQ(blankQuestion()); }}>Add question</button>}>
        {questions.length ? questions.map((x, n) => (
          <div className="q-item" key={x.id}>
            <div>
              <strong>{n + 1}. {x.text}</strong> <span className="muted">({x.marks} {x.marks === 1 ? 'mark' : 'marks'} of weight)</span>
              <ol>{x.options.map((o) => (
                <li key={o.id} className={o.correct ? 'correct' : ''}><Bubbles pattern={o.correct ? '1' : '0'} size={14} />{o.text}{o.correct && ' (correct)'}</li>
              ))}</ol>
            </div>
            <div>
              <button className="btn secondary sm" onClick={() => { setError(''); setQ({ ...x, options: x.options.map((o) => ({ ...o })) }); }}>Edit</button>{' '}
              <button className="btn danger sm" onClick={() => removeQuestion(x)}>Delete</button>
            </div>
          </div>
        )) : <Empty title="No questions yet">Add multiple-choice questions. Mark one option as correct for each.</Empty>}
      </Panel>

      {q && (
        <Modal title={q.id ? 'Edit question' : 'Add question'} wide onClose={() => setQ(null)}>
          <form onSubmit={saveQuestion}>
            <Field label="Question"><textarea required maxLength={1000} value={q.text} onChange={(e) => setQ({ ...q, text: e.target.value })} /></Field>
            <Field label="Weight (marks relative to other questions)"><input type="number" min={1} value={q.marks} onChange={(e) => setQ({ ...q, marks: e.target.value })} style={{ maxWidth: 120 }} /></Field>
            <div className="field"><span>Options. Select the radio button next to the correct answer.</span></div>
            {q.options.map((o, i) => (
              <div className="opt-edit" key={i}>
                <input type="radio" name="correct" checked={o.correct} onChange={() => setOpt(i, { correct: true })} aria-label={`Option ${i + 1} is correct`} />
                <input required placeholder={`Option ${i + 1}`} value={o.text} onChange={(e) => setOpt(i, { text: e.target.value })} />
                <button type="button" className="icon-btn" onClick={() => dropOpt(i)} disabled={q.options.length <= 2} aria-label={`Remove option ${i + 1}`}>✕</button>
              </div>
            ))}
            {q.options.length < 6 && <button type="button" className="btn secondary sm" onClick={addOpt}>Add option</button>}
            {error && <p className="error-text" role="alert" style={{ marginTop: 12 }}>{error}</p>}
            <div className="modal-foot">
              <button type="button" className="btn secondary" onClick={() => setQ(null)}>Cancel</button>
              <button className="btn">{q.id ? 'Save question' : 'Add question'}</button>
            </div>
          </form>
        </Modal>
      )}
    </>
  );
}
