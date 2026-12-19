import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api, { errMsg } from '../../api.js';
import { useToast } from '../../toast.jsx';
import { Empty, Field, Loading, Modal, PageHeader, Panel, Pill } from '../../ui.jsx';

export default function Exams() {
  const toast = useToast();
  const navigate = useNavigate();
  const [exams, setExams] = useState(null);
  const [subjects, setSubjects] = useState([]);
  const [form, setForm] = useState(null);

  const load = () => api.get('/admin/exams').then((r) => setExams(r.data));
  useEffect(() => { load(); api.get('/admin/subjects').then((r) => setSubjects(r.data)); }, []);
  if (!exams) return <Loading />;

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const create = async (e) => {
    e.preventDefault();
    try {
      const { data } = await api.post('/admin/exams', { ...form, subjectId: Number(form.subjectId), durationMinutes: Number(form.durationMinutes), maxMarks: Number(form.maxMarks) });
      toast('Exam created. Now add questions.');
      navigate(`/admin/exams/${data.id}`);
    } catch (err) { toast(errMsg(err), 'err'); }
  };

  const publish = async (x) => {
    try { await api.patch(`/admin/exams/${x.id}/publish`, null, { params: { value: !x.published } }); toast(x.published ? 'Exam unpublished' : 'Exam published'); load(); }
    catch (err) { toast(errMsg(err), 'err'); }
  };
  const remove = async (x) => {
    if (!window.confirm(`Delete "${x.title}" with all its questions and results?`)) return;
    try { await api.delete(`/admin/exams/${x.id}`); toast('Exam deleted'); load(); }
    catch (err) { toast(errMsg(err), 'err'); }
  };

  return (
    <>
      <PageHeader title="Exams" subtitle="Create exams, add questions, then publish them to students.">
        <button className="btn" disabled={!subjects.length} onClick={() => setForm({ title: '', description: '', subjectId: subjects[0]?.id ?? '', topic: '', durationMinutes: 30, maxMarks: 100 })}>New exam</button>
      </PageHeader>
      {!subjects.length && <p className="error-text">Add a subject first. <Link to="/admin/subjects">Go to subjects</Link></p>}
      <Panel>
        {exams.length ? (
          <div className="table-wrap"><table>
            <thead><tr><th>Exam</th><th>Subject</th><th className="right">Questions</th><th className="right">Minutes</th><th className="right">Marks</th><th>Status</th><th /></tr></thead>
            <tbody>{exams.map((x) => (
              <tr key={x.id}>
                <td><Link to={`/admin/exams/${x.id}`} className="cell-title">{x.title}</Link><span className="cell-sub">{x.topic}</span></td>
                <td>{x.subjectName}</td>
                <td className="right num">{x.questionCount}</td><td className="right num">{x.durationMinutes}</td><td className="right num">{x.maxMarks}</td>
                <td>{x.published ? <Pill kind="good">Published</Pill> : <Pill>Draft</Pill>}</td>
                <td className="actions">
                  <Link className="btn secondary sm" to={`/admin/exams/${x.id}`}>Questions</Link>
                  <button className="btn secondary sm" onClick={() => publish(x)}>{x.published ? 'Unpublish' : 'Publish'}</button>
                  <button className="btn danger sm" onClick={() => remove(x)}>Delete</button>
                </td>
              </tr>))}</tbody>
          </table></div>
        ) : <Empty title="No exams yet">Create an exam, add multiple-choice questions, then publish it.</Empty>}
      </Panel>

      {form && (
        <Modal title="New exam" onClose={() => setForm(null)}>
          <form onSubmit={create}>
            <Field label="Title"><input required maxLength={150} value={form.title} onChange={set('title')} /></Field>
            <div className="row">
              <Field label="Subject"><select required value={form.subjectId} onChange={set('subjectId')}>{subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select></Field>
              <Field label="Topic"><input value={form.topic} onChange={set('topic')} /></Field>
            </div>
            <div className="row">
              <Field label="Duration (minutes)"><input type="number" min={1} max={300} required value={form.durationMinutes} onChange={set('durationMinutes')} /></Field>
              <Field label="Maximum marks"><input type="number" min={1} max={1000} required value={form.maxMarks} onChange={set('maxMarks')} /></Field>
            </div>
            <Field label="Description"><textarea value={form.description} onChange={set('description')} /></Field>
            <div className="modal-foot">
              <button type="button" className="btn secondary" onClick={() => setForm(null)}>Cancel</button>
              <button className="btn">Create exam</button>
            </div>
          </form>
        </Modal>
      )}
    </>
  );
}
