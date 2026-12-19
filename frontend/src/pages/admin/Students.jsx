import { useEffect, useState } from 'react';
import api, { errMsg } from '../../api.js';
import { useToast } from '../../toast.jsx';
import { Empty, Field, Loading, Modal, PageHeader, Panel, ScorePill } from '../../ui.jsx';

const BLANK = { fullName: '', username: '', email: '', password: '', rollNo: '', phone: '', department: '', active: true };

export default function Students() {
  const toast = useToast();
  const [list, setList] = useState(null);
  const [q, setQ] = useState('');
  const [editing, setEditing] = useState(null); // null | {id?, ...fields}
  const [error, setError] = useState('');

  const load = () => api.get('/admin/students').then((r) => setList(r.data));
  useEffect(() => { load(); }, []);
  if (!list) return <Loading />;

  const shown = list.filter((s) => `${s.fullName} ${s.username} ${s.rollNo ?? ''} ${s.department ?? ''}`.toLowerCase().includes(q.toLowerCase()));
  const set = (k) => (e) => setEditing({ ...editing, [k]: e.target.value });

  const save = async (e) => {
    e.preventDefault();
    setError('');
    try {
      if (editing.id) await api.put(`/admin/students/${editing.id}`, editing);
      else await api.post('/admin/students', editing);
      toast(editing.id ? 'Student updated' : 'Student added');
      setEditing(null);
      load();
    } catch (err) { setError(errMsg(err)); }
  };

  const toggle = async (s) => {
    try { await api.patch(`/admin/students/${s.id}/active`, null, { params: { value: !s.active } }); toast(s.active ? 'Login deactivated' : 'Login activated'); load(); }
    catch (err) { toast(errMsg(err), 'err'); }
  };

  const remove = async (s) => {
    if (!window.confirm(`Delete ${s.fullName}? Their results will be deleted too.`)) return;
    try { await api.delete(`/admin/students/${s.id}`); toast('Student deleted'); load(); }
    catch (err) { toast(errMsg(err), 'err'); }
  };

  return (
    <>
      <PageHeader title="Students" subtitle={`${list.length} registered`}>
        <button className="btn" onClick={() => { setError(''); setEditing({ ...BLANK }); }}>Add student</button>
      </PageHeader>
      <Panel>
        <div className="toolbar"><input placeholder="Search by name, username, roll number" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search students" /></div>
        {shown.length ? (
          <div className="table-wrap"><table>
            <thead><tr><th>Student</th><th>Roll no.</th><th>Department</th><th className="right">Exams</th><th className="right">Average</th><th>Login</th><th /></tr></thead>
            <tbody>{shown.map((s) => (
              <tr key={s.id}>
                <td><span className="cell-title">{s.fullName}</span><span className="cell-sub">{s.username} · {s.email}</span></td>
                <td>{s.rollNo || '–'}</td><td>{s.department || '–'}</td>
                <td className="right num">{s.attempts}</td>
                <td className="right">{s.attempts ? <ScorePill value={s.avgPercent} /> : <span className="muted">–</span>}</td>
                <td><label className="switch" title={s.active ? 'Active' : 'Deactivated'}>
                  <input type="checkbox" checked={s.active} onChange={() => toggle(s)} aria-label={`Login active for ${s.fullName}`} /><span />
                </label></td>
                <td className="actions">
                  <button className="btn secondary sm" onClick={() => { setError(''); setEditing({ ...s, password: '' }); }}>Edit</button>
                  <button className="btn danger sm" onClick={() => remove(s)}>Delete</button>
                </td>
              </tr>))}</tbody>
          </table></div>
        ) : <Empty title={q ? 'No students match your search' : 'No students yet'}>{!q && 'Add a student or let them register on the sign-in page.'}</Empty>}
      </Panel>

      {editing && (
        <Modal title={editing.id ? 'Edit student' : 'Add student'} onClose={() => setEditing(null)}>
          <form onSubmit={save}>
            <Field label="Full name"><input required value={editing.fullName} onChange={set('fullName')} /></Field>
            <div className="row">
              <Field label="Username"><input required minLength={3} value={editing.username} onChange={set('username')} /></Field>
              <Field label="Email"><input required type="email" value={editing.email} onChange={set('email')} /></Field>
            </div>
            <Field label={editing.id ? 'New password' : 'Password'} hint={editing.id ? 'Leave empty to keep the current password.' : 'At least 6 characters.'}>
              <input type="password" minLength={editing.id ? 0 : 6} required={!editing.id} value={editing.password} onChange={set('password')} autoComplete="new-password" />
            </Field>
            <div className="row">
              <Field label="Roll number"><input value={editing.rollNo ?? ''} onChange={set('rollNo')} /></Field>
              <Field label="Department"><input value={editing.department ?? ''} onChange={set('department')} /></Field>
            </div>
            <Field label="Phone"><input value={editing.phone ?? ''} onChange={set('phone')} /></Field>
            {error && <p className="error-text" role="alert">{error}</p>}
            <div className="modal-foot">
              <button type="button" className="btn secondary" onClick={() => setEditing(null)}>Cancel</button>
              <button className="btn">{editing.id ? 'Save changes' : 'Add student'}</button>
            </div>
          </form>
        </Modal>
      )}
    </>
  );
}
