import { useCallback, useEffect, useMemo, useState } from 'react';
import { getErrorMessage } from '../../../shared/services/client';
import { Empty, Icon, Pill, Spinner } from '../../../shared/components/ui';
import { mcqApi } from '../services/mcq.api';

const KEYS = ['A', 'B', 'C', 'D'];

// Editing copy of a question: always four option slots, ids instead of populated objects.
function toDraft(mcq) {
  return {
    _id: mcq._id,
    questionText: mcq.questionText || '',
    options: KEYS.map(key => ({ key, text: mcq.options?.find(o => o.key === key)?.text || '' })),
    correctAnswer: mcq.correctAnswer || '',
    explanation: mcq.explanation || '',
    difficulty: mcq.difficulty || 'unclassified',
    questionType: mcq.questionType || 'text',
    subcategory: mcq.subcategory?._id || mcq.subcategory || '',
    categoryId: mcq.category?._id || mcq.category || '',
    documentTitle: mcq.document?.title || '',
    pageNumber: mcq.source?.pageNumber,
    validation: mcq.validation || { errors: [], warnings: [] }
  };
}

export default function MCQReview({ onChange }) {
  const [questions, setQuestions] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [documents, setDocuments] = useState([]);
  const [documentId, setDocumentId] = useState('');
  const [categories, setCategories] = useState([]);

  const [draft, setDraft] = useState(null);
  const [original, setOriginal] = useState(null);
  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState('');

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const dirty = useMemo(
    () => !!draft && !!original && JSON.stringify(draft) !== JSON.stringify(original),
    [draft, original]
  );

  const subcategories = useMemo(
    () => categories.find(c => c._id === draft?.categoryId)?.children || [],
    [categories, draft?.categoryId]
  );

  const loadQueue = useCallback(async () => {
    setLoading(true);
    try {
      const data = await mcqApi.getPending({ page, limit: 20, ...(documentId ? { documentId } : {}) });
      // Deleting the last item on a page would leave an empty page behind.
      if (data.questions.length === 0 && page > 1) return setPage(page - 1);
      setQuestions(data.questions);
      setTotal(data.total);
      setPages(Math.max(1, data.pages));
    } catch (err) {
      setError(getErrorMessage(err, 'Could not load the review queue.'));
    } finally {
      setLoading(false);
    }
  }, [page, documentId]);

  useEffect(() => { loadQueue(); }, [loadQueue]);

  useEffect(() => {
    mcqApi.getCategories().then(setCategories).catch(() => {});
    mcqApi.getDocuments().then(setDocuments).catch(() => {});
  }, []);

  function select(question) {
    if (dirty && !window.confirm('Discard your unsaved changes?')) return;
    const next = toDraft(question);
    setDraft(next);
    setOriginal(next);
    setRejecting(false);
    setReason('');
    setError('');
    setNotice('');
  }

  function setField(field, value) {
    setDraft(prev => ({ ...prev, [field]: value }));
  }

  function setOption(key, text) {
    setDraft(prev => ({ ...prev, options: prev.options.map(o => (o.key === key ? { ...o, text } : o)) }));
  }

  async function save() {
    const data = await mcqApi.updateMCQ(draft._id, {
      questionText: draft.questionText,
      options: draft.options,
      correctAnswer: draft.correctAnswer || null,
      explanation: draft.explanation,
      difficulty: draft.difficulty,
      questionType: draft.questionType,
      subcategory: draft.subcategory || null
    });
    const saved = toDraft(data.mcq);
    setDraft(saved);
    setOriginal(saved);
    return saved;
  }

  async function run(action, success) {
    setSaving(true);
    setError('');
    setNotice('');
    try {
      await action();
      if (success) setNotice(success);
      return true;
    } catch (err) {
      setError(getErrorMessage(err));
      return false;
    } finally {
      setSaving(false);
    }
  }

  async function handleSave() {
    if (await run(save, 'Changes saved.')) {
      loadQueue();
      onChange?.();
    }
  }

  async function handleApprove() {
    if (!window.confirm('Have you verified the question and its correct answer against the source PDF?')) return;
    const ok = await run(async () => {
      // Approval publishes what is stored on the server, so unsaved edits are saved first.
      if (dirty) await save();
      await mcqApi.approveMCQ(draft._id);
    }, 'Question approved and published.');
    if (ok) {
      setDraft(null);
      setOriginal(null);
      loadQueue();
      onChange?.();
    } else {
      loadQueue(); // the save may have succeeded even though publishing failed
    }
  }

  async function handleReject() {
    if (!reason.trim()) return setError('Please enter a reason for rejecting this MCQ.');
    const ok = await run(() => mcqApi.rejectMCQ(draft._id, reason.trim()), 'Question rejected.');
    if (ok) {
      setDraft(null);
      setOriginal(null);
      setRejecting(false);
      setReason('');
      loadQueue();
      onChange?.();
    }
  }

  async function handleApproveAll() {
    if (dirty && !window.confirm('You have unsaved edits on the selected question. Continue approving all valid saved MCQs?')) return;
    const scope = documentId ? 'the selected document' : 'all documents';
    if (!window.confirm(`Approve and publish all valid pending MCQs in ${scope}? Invalid MCQs needing correction will be skipped.`)) return;

    let response;
    const ok = await run(async () => {
      response = await mcqApi.approveAllMCQs(documentId || null);
    });
    if (ok && response) {
      setNotice(response.message);
      if (response.approvedCount > 0) {
        setDraft(null);
        setOriginal(null);
        setRejecting(false);
        setReason('');
      }
      loadQueue();
      onChange?.();
    }
  }

  return (
    <section className="card">
      <header className="card-head">
        <div><h3>MCQ review center</h3><p>Review, correct and approve extracted questions. Nothing is published until you approve it.</p></div>
        <div className="head-actions">
          <button className="btn ghost" onClick={loadQueue} disabled={saving}><Icon name="refresh" size={15} /> Refresh</button>
          <button className="btn brass" onClick={handleApproveAll} disabled={saving || total === 0}>
            {saving && <Spinner size={14} />}
            Approve all valid ({total})
          </button>
        </div>
      </header>

      {error && <div className="alert error" role="alert">{error}</div>}
      {notice && <div className="alert success" role="status">{notice}</div>}

      <div className="review-layout">
        <aside className="review-list">
          <div className="review-list-head">
            <strong>Pending questions ({total})</strong>
            <select className="select" value={documentId} onChange={e => { setDocumentId(e.target.value); setPage(1); }} aria-label="Filter by document">
              <option value="">All documents</option>
              {documents.map(doc => <option key={doc._id} value={doc._id}>{doc.title}</option>)}
            </select>
          </div>

          {loading && questions.length === 0 ? <p className="muted">Loading…</p> : (
            <ul>
              {questions.map((question, index) => (
                <li key={question._id}>
                  <button className={`review-item${draft?._id === question._id ? ' on' : ''}`} onClick={() => select(question)}>
                    <span className="review-item-top">
                      <b>#{(page - 1) * 20 + index + 1}</b>
                      <span className="muted">Page {question.source?.pageNumber ?? '?'}</span>
                      {!question.validation?.isValid && <Pill tone="off">Needs correction</Pill>}
                    </span>
                    <span className="review-item-text">{question.questionText}</span>
                  </button>
                </li>
              ))}
              {questions.length === 0 && (
                <li><Empty icon="review" title="Nothing to review" text="Upload a PDF to extract MCQs for review." /></li>
              )}
            </ul>
          )}

          {pages > 1 && (
            <div className="pager">
              <button className="btn small ghost" disabled={page <= 1} onClick={() => setPage(p => p - 1)}>Previous</button>
              <span className="muted">Page {page} of {pages}</span>
              <button className="btn small ghost" disabled={page >= pages} onClick={() => setPage(p => p + 1)}>Next</button>
            </div>
          )}
        </aside>

        <div className="review-editor">
          {!draft ? (
            <Empty icon="review" title="Select a question" text="Choose a question from the list to edit and verify it." />
          ) : (
            <div key={draft._id} className="stack review-editor-body">
              <div className="review-source">
                <span>Source: {draft.documentTitle || 'Unknown document'} · Page {draft.pageNumber ?? '?'}</span>
                {dirty && <Pill tone="warn">Unsaved changes</Pill>}
              </div>

              {draft.validation.errors?.length > 0 && (
                <div className="alert error">
                  <strong>Validation errors</strong>
                  <ul className="plain">{draft.validation.errors.map((item, i) => <li key={i}>{item}</li>)}</ul>
                </div>
              )}
              {draft.validation.warnings?.length > 0 && (
                <div className="alert warn">
                  <strong>Warnings</strong>
                  <ul className="plain">{draft.validation.warnings.map((item, i) => <li key={i}>{item}</li>)}</ul>
                </div>
              )}

              <div className="field">
                <label htmlFor="mcq-question">Question</label>
                <textarea id="mcq-question" rows={4} value={draft.questionText} onChange={e => setField('questionText', e.target.value)} />
              </div>

              <div className="field">
                <label>Options</label>
                <div className="option-rows">
                  {draft.options.map(option => (
                    <div key={option.key} className="option-row">
                      <span className="option-key">{option.key}</span>
                      <input value={option.text} onChange={e => setOption(option.key, e.target.value)} placeholder={`Option ${option.key}`} aria-label={`Option ${option.key}`} />
                    </div>
                  ))}
                </div>
              </div>

              <div className="field-row">
                <div className="field">
                  <label htmlFor="mcq-correct">Correct answer</label>
                  <select id="mcq-correct" value={draft.correctAnswer} onChange={e => setField('correctAnswer', e.target.value)}>
                    <option value="">Select correct answer</option>
                    {KEYS.map(key => <option key={key} value={key}>Option {key}</option>)}
                  </select>
                </div>
                <div className="field">
                  <label htmlFor="mcq-difficulty">Difficulty</label>
                  <select id="mcq-difficulty" value={draft.difficulty} onChange={e => setField('difficulty', e.target.value)}>
                    <option value="unclassified">Unclassified</option>
                    <option value="easy">Easy</option>
                    <option value="medium">Medium</option>
                    <option value="hard">Hard</option>
                  </select>
                </div>
                <div className="field">
                  <label htmlFor="mcq-sub">Subcategory</label>
                  <select id="mcq-sub" value={draft.subcategory} onChange={e => setField('subcategory', e.target.value)}>
                    <option value="">None</option>
                    {subcategories.map(sub => <option key={sub._id} value={sub._id}>{sub.name}</option>)}
                  </select>
                </div>
              </div>

              <div className="field">
                <label htmlFor="mcq-explanation">Explanation</label>
                <textarea id="mcq-explanation" rows={3} value={draft.explanation} onChange={e => setField('explanation', e.target.value)} placeholder="Add an explanation if available." />
              </div>

              {rejecting && (
                <div className="field">
                  <label htmlFor="mcq-reason">Reason for rejecting</label>
                  <textarea id="mcq-reason" rows={2} value={reason} onChange={e => setReason(e.target.value)} placeholder="e.g. Question text is incomplete" />
                </div>
              )}

              <div className="actions">
                <button className="btn primary" onClick={handleSave} disabled={saving || !dirty}>Save changes</button>
                <button className="btn brass" onClick={handleApprove} disabled={saving}>Approve and publish</button>
                {rejecting ? (
                  <>
                    <button className="btn danger" onClick={handleReject} disabled={saving}>Confirm reject</button>
                    <button className="btn ghost" onClick={() => { setRejecting(false); setReason(''); }}>Cancel</button>
                  </>
                ) : (
                  <button className="btn danger-ghost" onClick={() => setRejecting(true)} disabled={saving}>Reject</button>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
