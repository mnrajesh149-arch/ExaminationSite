import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth.jsx';
import { Bubbles } from '../ui.jsx';

const ADMIN_NAV = [
  ['/admin', 'Overview', '◧', true],
  ['/admin/exams', 'Exams', '✎'],
  ['/admin/students', 'Students', '☺'],
  ['/admin/subjects', 'Subjects', '▤'],
  ['/admin/reports', 'Reports', '▥'],
];
const STUDENT_NAV = [
  ['/student', 'Home', '◧', true],
  ['/student/exams', 'Take an exam', '✎'],
  ['/student/performance', 'My performance', '▥'],
];

export default function Shell() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const items = user.role === 'ADMIN' ? ADMIN_NAV : STUDENT_NAV;

  return (
    <div className="shell">
      <aside className="sidebar">
        <div className="brand"><Bubbles pattern="0110" size={14} /> ExaminationSite</div>
        <nav className="nav" aria-label="Main">
          <div className="nav-group">{user.role === 'ADMIN' ? 'Administration' : 'Student'}</div>
          {items.map(([to, label, ico, end]) => (
            <NavLink key={to} to={to} end={end} className={({ isActive }) => (isActive ? 'active' : '')}>
              <span className="ico" aria-hidden="true">{ico}</span>{label}
            </NavLink>
          ))}
        </nav>
        <div className="me">
          <strong>{user.fullName}</strong>
          <small>{user.role === 'ADMIN' ? 'Administrator' : 'Student'}</small>
          <button className="btn secondary sm block" onClick={() => { logout(); navigate('/'); }}>Sign out</button>
        </div>
      </aside>
      <main className="main"><Outlet /></main>
    </div>
  );
}
