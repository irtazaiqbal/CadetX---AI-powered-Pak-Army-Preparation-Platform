import { AnimatedNumber, Icon, Stat } from '../../../shared/components/ui';
import { LogList } from '../components/LogList';

function Pipeline({ pipeline }) {
  const items = [
    { label: 'Materials uploaded', value: pipeline.materials },
    { label: 'Awaiting review', value: pipeline.pendingReview },
    { label: 'Approved MCQs', value: pipeline.approved },
    { label: 'Rejected', value: pipeline.rejected }
  ];
  return (
    <section className="card">
      <header className="card-head">
        <div><h3>Question pipeline</h3><p>From study material to approved exam questions</p></div>
      </header>
      <div className="pipeline">
        {items.map(item => (
          <div key={item.label}>
            <strong><AnimatedNumber value={item.value} /></strong>
            <span>{item.label}</span>
          </div>
        ))}
      </div>
    </section>
  );
}

export function AdminOverview({ users, logs, pipeline, go, onRefresh }) {
  const verified = users.filter(u => u.isEmailVerified).length;
  const active = users.filter(u => u.isActive).length;
  const admins = users.filter(u => u.role === 'admin').length;

  return (
    <>
      <div className="page-actions">
        <span className="page-subtitle">Platform accounts, content pipeline, and recent security events.</span>
        <button className="btn ghost" onClick={onRefresh}><Icon name="refresh" size={15} /> Refresh</button>
      </div>
      <div className="stats">
        <Stat label="Registered users" value={users.length} note="All accounts" icon="users" />
        <Stat label="Active accounts" value={active} note="Can sign in" icon="check" />
        <Stat label="Verified emails" value={verified} note="OTP completed" icon="shield" />
        <Stat label="Administrators" value={admins} note="Admin access" icon="user" />
      </div>

      <Pipeline pipeline={pipeline} />

      <section className="card">
        <header className="card-head">
          <div><h3>Recent activity</h3><p>Latest security and admin events</p></div>
          <button className="link" onClick={() => go('logs')}>View all</button>
        </header>
        <LogList logs={logs.slice(0, 5)} />
      </section>
    </>
  );
}
