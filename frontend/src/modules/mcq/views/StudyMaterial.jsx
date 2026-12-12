import { useCallback, useEffect, useState } from 'react';
import { getErrorMessage } from '../../../shared/services/client';
import { Empty, Icon, Pill } from '../../../shared/components/ui';
import { mcqApi } from '../services/mcq.api';

const STATUS_TONE = { uploaded: 'neutral', processing: 'warn', review: 'warn', completed: 'good', failed: 'off' };
const STATUS_LABEL = { uploaded: 'Uploaded', processing: 'Processing', review: 'In review', completed: 'Completed', failed: 'Failed' };

export default function StudyMaterial({ go, onChange }) {
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setDocuments(await mcqApi.getDocuments());
    } catch (err) {
      setError(getErrorMessage(err, 'Could not load study material.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  async function handleDelete(doc) {
    const msg = `Delete "${doc.title}"? This will remove the uploaded PDF file, its pending review items, and ${doc.approvedCount || 0} published MCQs from this material.`;
    if (!window.confirm(msg)) return;

    setDeletingId(doc._id);
    setError('');
    setNotice('');
    try {
      const data = await mcqApi.deleteDocument(doc._id);
      setDocuments(prev => prev.filter(item => item._id !== doc._id));
      setNotice(data.message || 'Study material deleted.');
      onChange?.();
    } catch (err) {
      setError(getErrorMessage(err, 'Could not delete study material.'));
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <section className="card">
      <header className="card-head">
        <div><h3>Study material</h3><p>Uploaded files and their extraction status</p></div>
        <div className="head-actions">
          <button className="btn ghost" onClick={load}><Icon name="refresh" size={16} /> Refresh</button>
          <button className="btn brass" onClick={() => go('pdf-upload')}>Upload PDF</button>
        </div>
      </header>

      {error && <div className="alert error" role="alert">{error}</div>}
      {notice && <div className="alert success" role="status">{notice}</div>}

      {loading ? <p className="muted">Loading…</p> : documents.length === 0 ? (
        <Empty icon="file" title="No material uploaded" text="Uploaded PDFs will be listed here with their extraction status." />
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr><th>Title</th><th>Category</th><th>Status</th><th>Extracted</th><th>Approved</th><th>Rejected</th><th>Uploaded</th><th /></tr>
            </thead>
            <tbody>
              {documents.map(doc => (
                <tr key={doc._id}>
                  <td><strong>{doc.title}</strong><small className="cell-sub">{doc.originalName}</small></td>
                  <td>{doc.category?.name || '–'}</td>
                  <td><Pill tone={STATUS_TONE[doc.status] || 'neutral'}>{STATUS_LABEL[doc.status] || doc.status}</Pill></td>
                  <td>{doc.extractedCount}</td>
                  <td>{doc.approvedCount}</td>
                  <td>{doc.rejectedCount}</td>
                  <td>{new Date(doc.createdAt).toLocaleDateString()}</td>
                  <td>
                    <button
                      type="button"
                      className="btn small danger-ghost"
                      disabled={deletingId === doc._id}
                      onClick={() => handleDelete(doc)}
                    >
                      {deletingId === doc._id ? 'Deleting…' : 'Delete'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
