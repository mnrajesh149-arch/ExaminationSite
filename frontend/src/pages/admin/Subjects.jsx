import { useEffect, useState } from 'react';
import api, { errMsg } from '../../api.js';
import { useToast } from '../../toast.jsx';
import { Empty, Field, Loading, PageHeader, Panel } from '../../ui.jsx';

export default function Subjects() {
  const toast = useToast();
  const [list, setList] = useState(null);
  const [form, setForm] = useState({ name: '', description: '' });

  const load = () => api.get('/admin/subjects').then((r) => setList(r.data));
  useEffect(() => { load(); }, []);

  const add = async (e) => {
    e.preventDefault();
    try { await api.post('/admin/subjects', form); toast('Subject added'); setForm({ name: '', description: '' }); load(); }
    catch (err) { toast(errMsg(err), 'err'); }
  };
  const remove = async (s) => {
    if (!window.confirm(`Delete the subject "${s.name}"?`)) return;
    try { await api.delete(`/admin/subjects/${s.id}`); toast('Subject deleted'); load(); }
    catch (err) { toast(errMsg(err), 'err'); }
  };

  if (!list) return <Loading />;
  return (
    <>
      <PageHeader title="Subjects" subtitle="Group exams so students can find them and so reports can compare them." />
      <div className="grid-2">
        <Panel title="Add a subject">
          <form onSubmit={add}>
            <Field label="Name"><input required maxLength={80} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
            <Field label="Description"><input maxLength={300} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></Field>
            <button className="btn">Add subject</button>
          </form>
        </Panel>
        <Panel title="All subjects">
          {list.length ? (
            <table>
              <thead><tr><th>Subject</th><th className="right">Exams</th><th /></tr></thead>
              <tbody>{list.map((s) => (
                <tr key={s.id}>
                  <td><span className="cell-title">{s.name}</span><span className="cell-sub">{s.description}</span></td>
                  <td className="right num">{s.examCount}</td>
                  <td className="actions"><button className="btn danger sm" onClick={() => remove(s)}>Delete</button></td>
                </tr>))}</tbody>
            </table>
          ) : <Empty title="No subjects yet">Add your first subject, then create an exam for it.</Empty>}
        </Panel>
      </div>
    </>
  );
}
