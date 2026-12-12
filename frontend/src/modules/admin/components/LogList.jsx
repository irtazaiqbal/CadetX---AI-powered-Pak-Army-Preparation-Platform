import { Empty } from '../../../shared/components/ui';

export function LogList({ logs }) {
  if (logs.length === 0) {
    return <Empty icon="clock" title="No activity yet" text="Sign-ins, registrations and admin actions are recorded here." />;
  }
  return (
    <ul className="logs">
      {logs.map(log => (
        <li key={log._id}>
          <span className="log-dot" />
          <div>
            <strong>{log.event}</strong>
            <small>{log.userId?.name ? `${log.userId.name} (${log.userId.email})` : 'System or unknown account'}</small>
          </div>
          <time>{new Date(log.createdAt).toLocaleString()}</time>
        </li>
      ))}
    </ul>
  );
}
