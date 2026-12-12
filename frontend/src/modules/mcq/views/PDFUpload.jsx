import { useEffect, useRef, useState } from 'react';
import { getErrorMessage } from '../../../shared/services/client';
import { Icon, Spinner } from '../../../shared/components/ui';
import { mcqApi } from '../services/mcq.api';

const MAX_MB = 20;

export default function PDFUpload({ onChange, go }) {
  const [categories, setCategories] = useState([]);
  const [title, setTitle] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);
  const fileInput = useRef(null);

  useEffect(() => {
    mcqApi.getCategories()
      .then(setCategories)
      .catch(err => setError(getErrorMessage(err, 'Could not load categories.')));
  }, []);

  async function handleUpload(event) {
    event.preventDefault();
    setError('');
    setResult(null);

    if (!file || !title.trim() || !categoryId) return setError('Please fill all fields and select a PDF.');
    if (!file.name.toLowerCase().endsWith('.pdf')) return setError('Only PDF files are allowed.');
    if (file.size > MAX_MB * 1024 * 1024) return setError(`Maximum PDF size is ${MAX_MB} MB.`);

    // The file field is appended first so the server's upload handler sees it before the text fields.
    const formData = new FormData();
    formData.append('pdf', file);
    formData.append('title', title.trim());
    formData.append('categoryId', categoryId);

    try {
      setLoading(true);
      const data = await mcqApi.uploadPDF(formData);
      setResult(data);
      setTitle('');
      setCategoryId('');
      setFile(null);
      if (fileInput.current) fileInput.current.value = '';
      onChange?.();
    } catch (err) {
      setError(getErrorMessage(err, 'Upload failed.'));
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="card">
      <header className="card-head">
        <div><h3>PDF to MCQs</h3><p>Upload preparation material and extract questions for admin review.</p></div>
      </header>

      <form onSubmit={handleUpload} className="stack">
        <div className="field-two">
          <div className="field">
            <label htmlFor="pdf-title">PDF title</label>
            <input id="pdf-title" value={title} onChange={e => setTitle(e.target.value)} placeholder="e.g. Verbal Intelligence Practice Set 1" maxLength={200} />
          </div>

          <div className="field">
            <label htmlFor="pdf-category">MCQ category</label>
            <select id="pdf-category" value={categoryId} onChange={e => setCategoryId(e.target.value)}>
              <option value="">Select category</option>
              {categories.map(category => <option key={category._id} value={category._id}>{category.name}</option>)}
            </select>
          </div>
        </div>

        <div className="field">
          <label htmlFor="pdf-file">PDF file</label>
          <div className="file-drop">
            <div className="file-drop-info">
              <span className="file-drop-icon"><Icon name="upload" size={18} /></span>
              <div>
                <strong>{file ? file.name : 'Select a text-based PDF document'}</strong>
                <small>{file ? `${(file.size / (1024 * 1024)).toFixed(2)} MB` : `Maximum file size ${MAX_MB} MB`}</small>
              </div>
            </div>
            <input id="pdf-file" ref={fileInput} type="file" accept=".pdf,application/pdf" onChange={e => setFile(e.target.files[0] || null)} />
          </div>
        </div>

        <div className="hint">
          Supported format: text-based (not scanned) PDFs with numbered questions and options A, B, C, D,
          followed by an "Answer Key" such as <span className="mono">1-B 2-C</span>.
          Every extracted question needs admin review before it is published.
        </div>

        {error && <div className="alert error" role="alert">{error}</div>}

        {result && (
          <div className="alert success" role="status">
            <strong>{result.message}</strong>
            <div className="result-grid">
              <div><b>{result.totalPages}</b><span>Pages</span></div>
              <div><b>{result.extractedCount}</b><span>Extracted</span></div>
              <div><b>{result.validCount}</b><span>Ready to review</span></div>
              <div><b>{result.needsCorrection}</b><span>Need correction</span></div>
            </div>
            <button type="button" className="btn small" onClick={() => go?.('review')}>Open review queue</button>
          </div>
        )}

        <div>
          <button className="btn primary" disabled={loading}>
            {loading && <Spinner size={14} />}
            {loading ? 'Processing PDF…' : 'Upload and extract MCQs'}
          </button>
        </div>
      </form>
    </section>
  );
}
