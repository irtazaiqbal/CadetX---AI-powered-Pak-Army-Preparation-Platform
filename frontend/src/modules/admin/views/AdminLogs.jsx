import { Icon } from '../../../shared/components/ui';
import { LogList } from '../components/LogList';

export function AdminLogs({ logs, onRefresh }) {
  return (
    <section className="card">
      <header className="card-head">
        <div><h3>Audit logs</h3><p>The last 100 recorded events</p></div>
        <button className="btn ghost" onClick={onRefresh}><Icon name="refresh" size={16} /> Refresh</button>
      </header>
      <LogList logs={logs} />
    </section>
  );
}
