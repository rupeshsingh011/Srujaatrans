import React, { useRef, useState } from 'react';
import { FileText, Upload, RefreshCw, Trash2, ExternalLink, Download, CheckCircle2, AlertCircle } from 'lucide-react';
import { adminFetch } from '../../context/AdminAuthContext.jsx';
import { useSiteContent } from '../../context/SiteContentContext.jsx';

const DOCUMENT_SLOTS = [
  {
    slot: 'resume',
    title: 'Resume Upload',
    description: 'Shown on the primary Resume download button on the home page.',
    defaultUrl: '/CV_Mugdha%20Ghate_V28.pdf',
    defaultName: 'CV_Mugdha Ghate_V28.pdf',
  },
  {
    slot: 'blank_cv',
    title: 'Blank CV Upload',
    description: 'Shown on the Blind / Blank CV download button on the home page.',
    defaultUrl: '/CV_Mugdha%20Ghate_V28_BCV.pdf',
    defaultName: 'CV_Mugdha Ghate_V28_BCV.pdf',
  },
];

function formatFileSize(bytes) {
  if (!bytes || Number.isNaN(bytes)) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function formatDate(iso) {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function DocumentCard({ config, docState, onUploaded, onDeleted }) {
  const inputRef = useRef(null);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState(null);

  const isDeleted = docState.rawUrl === '';
  const isCustom = Boolean(docState.rawUrl);
  const activeUrl = isCustom ? docState.rawUrl : isDeleted ? '' : config.defaultUrl;
  const activeName = isCustom
    ? docState.originalName || `${config.slot}.pdf`
    : isDeleted
      ? ''
      : config.defaultName;

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
      setStatus({ type: 'error', message: 'Please select a valid PDF (.pdf) file.' });
      return;
    }

    if (file.size > 15 * 1024 * 1024) {
      setStatus({ type: 'error', message: 'PDF file size must be 15 MB or smaller.' });
      return;
    }

    setBusy(true);
    setStatus(null);
    try {
      const formData = new FormData();
      formData.append('file', file);
      await adminFetch(`/api/documents/${config.slot}`, {
        method: 'POST',
        body: formData,
      });
      await onUploaded();
      setStatus({
        type: 'success',
        message: isCustom
          ? 'PDF replaced successfully and synced to the live website.'
          : 'PDF uploaded successfully and synced to the live website.',
      });
    } catch (err) {
      setStatus({ type: 'error', message: err.message });
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async () => {
    const confirmed = window.confirm(
      `Remove the current ${config.title.replace(' Upload', '')} PDF from the website?`
    );
    if (!confirmed) return;

    setBusy(true);
    setStatus(null);
    try {
      await adminFetch(`/api/documents/${config.slot}`, {
        method: 'DELETE',
      });
      await onDeleted();
      setStatus({
        type: 'success',
        message: 'PDF removed. The button is now hidden on the website until a new PDF is uploaded.',
      });
    } catch (err) {
      setStatus({ type: 'error', message: err.message });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="admin-card admin-doc-card">
      <div className="admin-doc-header">
        <div className="admin-doc-icon">
          <FileText size={22} />
        </div>
        <div>
          <h3>{config.title}</h3>
          <p className="admin-doc-desc">{config.description}</p>
        </div>
      </div>

      {status && (
        <div className={status.type === 'success' ? 'admin-success admin-doc-status' : 'admin-error admin-doc-status'}>
          {status.type === 'success' ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />}
          <span>{status.message}</span>
        </div>
      )}

      <div className={`admin-doc-current ${activeUrl ? '' : 'empty'}`}>
        {activeUrl ? (
          <>
            <div className="admin-doc-file-info">
              <span className={`admin-doc-badge ${isCustom ? 'custom' : 'default'}`}>
                {isCustom ? 'Uploaded PDF' : 'Default Built-in PDF'}
              </span>
              <p className="admin-doc-filename" title={activeName}>{activeName}</p>
              <div className="admin-doc-meta">
                {docState.size ? <span>{formatFileSize(docState.size)}</span> : null}
                {docState.updatedAt ? <span>Updated {formatDate(docState.updatedAt)}</span> : null}
              </div>
            </div>
            <div className="admin-doc-preview-links">
              <a
                href={activeUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="admin-btn admin-btn-secondary admin-btn-sm"
              >
                <ExternalLink size={15} />
                Preview
              </a>
              <a
                href={activeUrl}
                download={activeName}
                className="admin-btn admin-btn-secondary admin-btn-sm"
              >
                <Download size={15} />
                Download
              </a>
            </div>
          </>
        ) : (
          <div className="admin-doc-empty-state">
            <span className="admin-doc-badge removed">No PDF Active</span>
            <p>The corresponding button is currently hidden on the website. Upload a PDF to display it.</p>
          </div>
        )}
      </div>

      <input
        ref={inputRef}
        type="file"
        accept="application/pdf,.pdf"
        onChange={handleFileChange}
        disabled={busy}
        style={{ display: 'none' }}
      />

      <div className="admin-doc-actions">
        <button
          type="button"
          className="admin-btn admin-btn-primary"
          disabled={busy}
          onClick={() => inputRef.current?.click()}
        >
          {activeUrl ? <RefreshCw size={16} /> : <Upload size={16} />}
          {busy ? 'Processing…' : activeUrl ? 'Replace PDF' : 'Upload PDF'}
        </button>

        {activeUrl && (
          <button
            type="button"
            className="admin-btn admin-btn-danger"
            disabled={busy}
            onClick={handleDelete}
          >
            <Trash2 size={16} />
            Delete PDF
          </button>
        )}
      </div>
    </div>
  );
}

export default function ResumeCvEditor() {
  const { textContent, loading, reload } = useSiteContent();

  const getDocState = (slot) => {
    const docs = textContent?.documents;
    return {
      rawUrl: docs?.[`${slot}_url`]?.en,
      originalName: docs?.[`${slot}_name`]?.en || '',
      size: docs?.[`${slot}_size`]?.en ? Number(docs[`${slot}_size`].en) : null,
      updatedAt: docs?.[`${slot}_updated_at`]?.en || null,
    };
  };

  return (
    <div>
      <h1>Resume &amp; CV Management</h1>
      <p className="admin-subtitle">
        Upload, replace, or remove PDF files (max 15 MB). Changes appear automatically on the public website buttons.
      </p>

      {loading && !textContent ? (
        <div className="admin-card">
          <p>Loading document settings…</p>
        </div>
      ) : (
        <div className="admin-doc-grid">
          {DOCUMENT_SLOTS.map((config) => (
            <DocumentCard
              key={config.slot}
              config={config}
              docState={getDocState(config.slot)}
              onUploaded={reload}
              onDeleted={reload}
            />
          ))}
        </div>
      )}
    </div>
  );
}
