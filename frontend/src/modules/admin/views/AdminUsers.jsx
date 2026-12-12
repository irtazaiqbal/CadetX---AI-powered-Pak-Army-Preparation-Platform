import { useMemo, useState } from 'react';
import { Avatar, Icon, Pill } from '../../../shared/components/ui';

export function AdminUsers({ users, loading, onRole, onStatus, onRefresh, currentId }) {
  const [search, setSearch] = useState('');
  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return users;
    return users.filter(u => [u.name, u.email, u.role].some(v => v?.toLowerCase().includes(term)));
  }, [users, search]);

  return (
    <section className="card">
      <header className="card-head">
        <div><h3>Users</h3><p>Change roles and enable or disable accounts</p></div>
        <button className="btn ghost" onClick={onRefresh}><Icon name="refresh" size={16} /> Refresh</button>
      </header>
      <input className="search" value={search} onChange={e => setSearch(e.target.value)} placeholder="Search by name, email or role" />
      {loading ? <p className="muted">Loading users…</p> : (
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>User</th><th>Role</th><th>Email status</th><th>Status</th><th>Joined</th><th /></tr></thead>
            <tbody>
              {filtered.map(u => (
                <tr key={u._id}>
                  <td>
                    <div className="who">
                      <Avatar user={u} size={36} />
                      <div><strong>{u.name}</strong><small>{u.email}</small></div>
                    </div>
                  </td>
                  <td>
                    <select className="select" value={u.role} onChange={e => onRole(u._id, e.target.value)}
                      disabled={u._id === currentId} aria-label={`Role for ${u.name}`}>
                      <option value="candidate">Candidate</option>
                      <option value="reviewer">Reviewer</option>
                      <option value="admin">Admin</option>
                    </select>
                  </td>
                  <td><Pill tone={u.isEmailVerified ? 'good' : 'warn'}>{u.isEmailVerified ? 'Verified' : 'Unverified'}</Pill></td>
                  <td><Pill tone={u.isActive ? 'good' : 'off'}>{u.isActive ? 'Active' : 'Disabled'}</Pill></td>
                  <td>{new Date(u.createdAt).toLocaleDateString()}</td>
                  <td>
                    <button className="btn small ghost" disabled={u._id === currentId} onClick={() => onStatus(u._id, !u.isActive)}>
                      {u.isActive ? 'Disable' : 'Enable'}
                    </button>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && <tr><td colSpan="6" className="muted">No matching accounts.</td></tr>}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
