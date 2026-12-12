import { useEffect, useState } from 'react';
import { getErrorMessage } from '../../../shared/services/client';
import { Empty, Pill } from '../../../shared/components/ui';
import { mcqApi } from '../services/mcq.api';

const PAGE_SIZE = 20;

export default function QuestionBank({ onChange }) {
  const [questions, setQuestions] = useState([]);
  const [categories, setCategories] = useState([]);
  const [category, setCategory] = useState('');
  const [searchText, setSearchText] = useState('');
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [reloadKey, setReloadKey] = useState(0);
  const [deletingId, setDeletingId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    mcqApi.getCategories().then(setCategories).catch(() => {});
  }, []);

  // Reloads whenever the page, category, submitted search, or delete refresh changes.
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError('');

    mcqApi.getQuestions({
      page,
      limit: PAGE_SIZE,
      ...(category ? { category } : {}),
      ...(query ? { search: query } : {})
    })
      .then(data => {
        if (cancelled) return;
        setQuestions(data.questions);
        setTotal(data.total);
      })
      .catch(err => { if (!cancelled) setError(getErrorMessage(err, 'Could not load the question bank.')); })
      .finally(() => { if (!cancelled) setLoading(false); });

    return () => { cancelled = true; };
  }, [page, category, query, reloadKey]);

  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  function handleSearch(event) {
    event.preventDefault();
    setPage(1);
    setQuery(searchText.trim());
  }

  async function handleDelete(question) {
    if (!window.confirm('Delete this MCQ from the knowledge base? It will no longer appear in practice modules.')) return;
    setDeletingId(question._id);
    setError('');
    setNotice('');
    try {
      const data = await mcqApi.deleteQuestion(question._id);
      setNotice(data.message || 'Question deleted.');
      onChange?.();
      if (questions.length === 1 && page > 1) {
        setPage(p => p - 1);
      } else {
        setReloadKey(k => k + 1);
      }
    } catch (err) {
      setError(getErrorMessage(err, 'Could not delete the question.'));
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <section className="card">
      <header className="card-head">
        <div><h3>Question bank</h3><p>Approved and published MCQs.</p></div>
      </header>

      <form onSubmit={handleSearch} className="toolbar">
        <input className="search" value={searchText} onChange={e => setSearchText(e.target.value)} placeholder="Search questions…" />
        <select className="select" value={category} onChange={e => { setCategory(e.target.value); setPage(1); }} aria-label="Filter by category">
          <option value="">All categories</option>
          {categories.map(item => <option key={item._id} value={item._id}>{item.name}</option>)}
        </select>
        <button className="btn primary">Search</button>
      </form>

      {error && <div className="alert error" role="alert">{error}</div>}
      {notice && <div className="alert success" role="status">{notice}</div>}

      {loading ? <p className="muted">Loading questions…</p> : (
        <>
          <p className="qcount">Total approved questions: {total}</p>
          <div className="qlist">
            {questions.map((question, index) => (
              <article key={question._id} className="qitem">
                <header>
                  <strong>Question {(page - 1) * PAGE_SIZE + index + 1}</strong>
                  <div className="head-actions">
                    <Pill tone="good">Published</Pill>
                    <button
                      type="button"
                      className="btn small danger-ghost"
                      disabled={deletingId === question._id}
                      onClick={() => handleDelete(question)}
                    >
                      {deletingId === question._id ? 'Deleting…' : 'Delete'}
                    </button>
                  </div>
                </header>
                <p>{question.questionText}</p>
                <div className="qoptions">
                  {question.options.map(option => (
                    <div key={option.key} className={option.key === question.correctAnswer ? 'correct' : ''}>
                      <b>{option.key}.</b> {option.text}
                      {option.key === question.correctAnswer && <em>Correct</em>}
                    </div>
                  ))}
                </div>
                <small className="muted">
                  {question.category?.name}{question.subcategory?.name ? ` › ${question.subcategory.name}` : ''}
                  {' · '}Difficulty: {question.difficulty}
                  {' · '}Source page: {question.source?.pageNumber ?? '–'}
                </small>
              </article>
            ))}
            {questions.length === 0 && (
              <Empty icon="file" title="No published questions" text="Approved MCQs appear here once you publish them from the review queue." />
            )}
          </div>

          {pages > 1 && (
            <div className="pager">
              <button className="btn small ghost" disabled={page <= 1} onClick={() => setPage(p => p - 1)}>Previous</button>
              <span className="muted">Page {page} of {pages}</span>
              <button className="btn small ghost" disabled={page >= pages} onClick={() => setPage(p => p + 1)}>Next</button>
            </div>
          )}
        </>
      )}
    </section>
  );
}
