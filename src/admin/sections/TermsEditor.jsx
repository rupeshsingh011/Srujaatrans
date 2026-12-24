import React, { useEffect, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  ArrowUp,
  ArrowDown,
  Plus,
  Trash2,
  Eye,
  Code2,
  RotateCcw,
  Save,
  Search,
  Copy,
  Languages,
} from 'lucide-react';
import { adminFetch } from '../../context/AdminAuthContext.jsx';
import { useSiteContent } from '../../context/SiteContentContext.jsx';
import {
  DEFAULT_TERMS_HERO,
  DEFAULT_TERMS_SECTIONS,
  DEFAULT_TERMS_HERO_BY_LANG,
  DEFAULT_TERMS_SECTIONS_BY_LANG,
} from '../../data/defaultTermsContent.js';
import '../../components/Termcondition.css';

const LANGUAGES = [
  { code: 'en', label: 'English' },
  { code: 'hi', label: 'Hindi' },
  { code: 'mr', label: 'Marathi' },
  { code: 'de', label: 'German' },
];

function cloneSections(list) {
  return list.map((item, idx) => ({
    id: item.id || `section-${Date.now()}-${idx}`,
    title: item.title || '',
    html: item.html || '',
  }));
}

function parseStoredSections(rawJson) {
  if (!rawJson || typeof rawJson !== 'string') return null;
  try {
    const parsed = JSON.parse(rawJson);
    if (Array.isArray(parsed) && parsed.length > 0) return cloneSections(parsed);
  } catch {
    // Ignore invalid stored JSON
  }
  return null;
}

function buildInitialState(terms) {
  const heroByLang = {};
  const sectionsByLang = {};

  const enSections =
    parseStoredSections(terms?.sections_json_en?.en) ||
    parseStoredSections(terms?.sections_json?.en) ||
    cloneSections(DEFAULT_TERMS_SECTIONS);
  const enHero = {
    title: terms?.hero_title?.en || DEFAULT_TERMS_HERO.title,
    subtitle: terms?.hero_subtitle?.en || DEFAULT_TERMS_HERO.subtitle,
    updated: terms?.hero_updated?.en || DEFAULT_TERMS_HERO.updated,
  };

  for (const { code } of LANGUAGES) {
    if (code === 'en') {
      heroByLang.en = enHero;
      sectionsByLang.en = enSections;
    } else if (DEFAULT_TERMS_HERO_BY_LANG[code] && DEFAULT_TERMS_SECTIONS_BY_LANG[code]) {
      const defHero = DEFAULT_TERMS_HERO_BY_LANG[code];
      const defSections = DEFAULT_TERMS_SECTIONS_BY_LANG[code];
      heroByLang[code] = {
        title: terms?.hero_title?.[code] || defHero.title,
        subtitle: terms?.hero_subtitle?.[code] || defHero.subtitle,
        updated: terms?.hero_updated?.[code] || defHero.updated,
      };
      sectionsByLang[code] =
        parseStoredSections(terms?.[`sections_json_${code}`]?.en) ||
        parseStoredSections(terms?.sections_json?.[code]) ||
        cloneSections(defSections);
    } else {
      heroByLang[code] = {
        title: terms?.hero_title?.[code] || '',
        subtitle: terms?.hero_subtitle?.[code] || '',
        updated: terms?.hero_updated?.[code] || '',
      };
      sectionsByLang[code] =
        parseStoredSections(terms?.[`sections_json_${code}`]?.en) ||
        parseStoredSections(terms?.sections_json?.[code]) ||
        [];
    }
  }

  return { heroByLang, sectionsByLang };
}

export default function TermsEditor() {
  const { textContent, loading, reload } = useSiteContent();
  const [activeLang, setActiveLang] = useState('en');
  const [heroByLang, setHeroByLang] = useState(() => buildInitialState(null).heroByLang);
  const [sectionsByLang, setSectionsByLang] = useState(
    () => buildInitialState(null).sectionsByLang
  );
  const [expandedId, setExpandedId] = useState(DEFAULT_TERMS_SECTIONS[0]?.id || null);
  const [previewIds, setPreviewIds] = useState({});
  const [findText, setFindText] = useState('');
  const [replaceText, setReplaceText] = useState('');
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState(null);

  useEffect(() => {
    const terms = textContent?.terms;
    if (!terms) return;
    const next = buildInitialState(terms);
    setHeroByLang(next.heroByLang);
    setSectionsByLang(next.sectionsByLang);
  }, [textContent]);

  const activeLangMeta = LANGUAGES.find((l) => l.code === activeLang) || LANGUAGES[0];
  const hero = heroByLang[activeLang] || { title: '', subtitle: '', updated: '' };
  const sections = sectionsByLang[activeLang] || [];

  const handleLangChange = (code) => {
    setActiveLang(code);
    const nextSections = sectionsByLang[code] || [];
    setExpandedId(nextSections[0]?.id || null);
    setPreviewIds({});
    setStatus(null);
  };

  const updateHero = (field, value) => {
    setHeroByLang((prev) => ({
      ...prev,
      [activeLang]: { ...prev[activeLang], [field]: value },
    }));
  };

  const setActiveSections = (updater) => {
    setSectionsByLang((prev) => ({
      ...prev,
      [activeLang]: typeof updater === 'function' ? updater(prev[activeLang] || []) : updater,
    }));
  };

  const toggleExpand = (id) => {
    setExpandedId((prev) => (prev === id ? null : id));
  };

  const togglePreview = (id) => {
    setPreviewIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const updateSection = (id, field, value) => {
    setActiveSections((prev) =>
      prev.map((sec) => (sec.id === id ? { ...sec, [field]: value } : sec))
    );
  };

  const moveSection = (index, direction) => {
    const target = index + direction;
    if (target < 0 || target >= sections.length) return;
    setActiveSections((prev) => {
      const next = [...prev];
      const [moved] = next.splice(index, 1);
      next.splice(target, 0, moved);
      return next;
    });
  };

  const deleteSection = (index) => {
    const sec = sections[index];
    if (!window.confirm(`Delete "${sec.title || `Section ${index + 1}`}" from ${activeLangMeta.label}?`)) {
      return;
    }
    setActiveSections((prev) => prev.filter((_, i) => i !== index));
    if (expandedId === sec.id) setExpandedId(null);
  };

  const addSection = () => {
    const newId = `section-${activeLang}-${Date.now()}`;
    const newSection = {
      id: newId,
      title: `${sections.length + 1}. New Section`,
      html: '<p>Enter section content here.</p>',
    };
    setActiveSections((prev) => [...prev, newSection]);
    setExpandedId(newId);
    setStatus(null);
  };

  const handleCopyFromEnglish = () => {
    if (activeLang === 'en') return;
    if (
      sections.length > 0 &&
      !window.confirm(`Replace current ${activeLangMeta.label} content in the editor with English content so you can translate it?`)
    ) {
      return;
    }
    const enHero = heroByLang.en || DEFAULT_TERMS_HERO;
    const enSections = sectionsByLang.en || DEFAULT_TERMS_SECTIONS;
    const copied = cloneSections(enSections).map((sec, i) => ({
      ...sec,
      id: `section-${activeLang}-${i + 1}`,
    }));
    setHeroByLang((prev) => ({
      ...prev,
      [activeLang]: { ...enHero },
    }));
    setSectionsByLang((prev) => ({
      ...prev,
      [activeLang]: copied,
    }));
    setExpandedId(copied[0]?.id || null);
    setStatus({
      type: 'success',
      message: `Copied English content into ${activeLangMeta.label}. Edit it and click Save Changes to publish.`,
    });
  };

  const handleFindReplace = () => {
    if (!findText) {
      setStatus({ type: 'error', message: 'Enter text to find before replacing.' });
      return;
    }

    let count = 0;
    const replaceAll = (str) => {
      if (!str || !str.includes(findText)) return str;
      const parts = str.split(findText);
      count += parts.length - 1;
      return parts.join(replaceText);
    };

    const nextHero = {
      title: replaceAll(hero.title),
      subtitle: replaceAll(hero.subtitle),
      updated: replaceAll(hero.updated),
    };
    const nextSections = sections.map((sec) => ({
      ...sec,
      title: replaceAll(sec.title),
      html: replaceAll(sec.html),
    }));

    if (count === 0) {
      setStatus({
        type: 'error',
        message: `No occurrences of "${findText}" found in ${activeLangMeta.label}.`,
      });
      return;
    }

    setHeroByLang((prev) => ({ ...prev, [activeLang]: nextHero }));
    setSectionsByLang((prev) => ({ ...prev, [activeLang]: nextSections }));
    setStatus({
      type: 'success',
      message: `Replaced ${count} occurrence(s) in ${activeLangMeta.label}. Click Save Changes to publish.`,
    });
  };

  const handleReset = () => {
    const hasDefault = Boolean(DEFAULT_TERMS_SECTIONS_BY_LANG[activeLang]);
    if (
      !window.confirm(
        hasDefault
          ? `Reset ${activeLangMeta.label} content to the default ${activeLangMeta.label} Terms of Service? Click Save All Languages afterward to publish.`
          : `Clear ${activeLangMeta.label} overrides so it falls back to English? Click Save All Languages afterward to publish.`
      )
    ) {
      return;
    }

    if (activeLang === 'en' || DEFAULT_TERMS_SECTIONS_BY_LANG[activeLang]) {
      const defHero = DEFAULT_TERMS_HERO_BY_LANG[activeLang] || DEFAULT_TERMS_HERO;
      const defaults = cloneSections(
        DEFAULT_TERMS_SECTIONS_BY_LANG[activeLang] || DEFAULT_TERMS_SECTIONS
      );
      setHeroByLang((prev) => ({ ...prev, [activeLang]: { ...defHero } }));
      setSectionsByLang((prev) => ({ ...prev, [activeLang]: defaults }));
      setExpandedId(defaults[0]?.id || null);
    } else {
      setHeroByLang((prev) => ({
        ...prev,
        [activeLang]: { title: '', subtitle: '', updated: '' },
      }));
      setSectionsByLang((prev) => ({ ...prev, [activeLang]: [] }));
      setExpandedId(null);
    }
    setStatus({
      type: 'success',
      message:
        activeLang === 'en' || DEFAULT_TERMS_SECTIONS_BY_LANG[activeLang]
          ? `Restored default ${activeLangMeta.label} content in the editor. Click Save Changes to publish.`
          : `Cleared ${activeLangMeta.label} content in the editor. It will fall back to English after you click Save Changes.`,
    });
  };

  const handleSave = async () => {
    setSaving(true);
    setStatus(null);
    try {
      const heroPayload = {
        hero_title: {},
        hero_subtitle: {},
        hero_updated: {},
      };

      for (const { code } of LANGUAGES) {
        const langHero = heroByLang[code] || {};
        heroPayload.hero_title[code] = langHero.title || '';
        heroPayload.hero_subtitle[code] = langHero.subtitle || '';
        heroPayload.hero_updated[code] = langHero.updated || '';
      }

      // Save banner fields together (~1 KB)
      await adminFetch('/api/site-content/terms', {
        method: 'PUT',
        body: JSON.stringify(heroPayload),
      });

      // Save each language's sections in its own request so each stays well
      // under Express's default 100 KB JSON limit (Devanagari UTF-8 is 3B/char).
      for (const { code } of LANGUAGES) {
        const langSections = sectionsByLang[code] || [];
        const serialized =
          code === 'en' || langSections.length > 0 ? JSON.stringify(langSections) : '';
        await adminFetch(`/api/site-content/terms/sections_json_${code}`, {
          method: 'PUT',
          body: JSON.stringify({
            en: serialized,
            mr: '',
            hi: '',
            de: '',
          }),
        });
      }

      await reload();
      setStatus({
        type: 'success',
        message: 'Terms & Conditions saved for all languages and synced to the live website.',
      });
    } catch (err) {
      setStatus({ type: 'error', message: err.message });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="admin-terms-editor">
      <div className="admin-terms-topbar">
        <div>
          <h1>Terms &amp; Conditions</h1>
          <p className="admin-subtitle">
            Manage banner and sections for English, Hindi, Marathi, and German. Changes sync automatically to <code>/terms-conditions</code>.
          </p>
        </div>
        <div className="admin-terms-top-actions">
          <button
            type="button"
            className="admin-btn admin-btn-secondary"
            onClick={handleReset}
            disabled={saving}
          >
            <RotateCcw size={16} />
            {DEFAULT_TERMS_SECTIONS_BY_LANG[activeLang]
              ? 'Reset Default'
              : `Clear ${activeLangMeta.label}`}
          </button>
          <button
            type="button"
            className="admin-btn admin-btn-primary"
            onClick={handleSave}
            disabled={saving}
          >
            <Save size={16} />
            {saving ? 'Saving…' : 'Save All Languages'}
          </button>
        </div>
      </div>

      <div className="admin-card admin-terms-lang-card">
        <div className="admin-terms-lang-bar">
          <div className="admin-terms-lang-title">
            <Languages size={18} />
            <span>Language</span>
          </div>
          <div className="admin-lang-tabs" style={{ marginBottom: 0 }}>
            {LANGUAGES.map((lang) => {
              const hasCustom =
                lang.code === 'en' ||
                Boolean(
                  heroByLang[lang.code]?.title ||
                    heroByLang[lang.code]?.subtitle ||
                    (sectionsByLang[lang.code]?.length || 0) > 0
                );
              return (
                <button
                  key={lang.code}
                  type="button"
                  className={`admin-lang-tab ${activeLang === lang.code ? 'active' : ''}`}
                  onClick={() => handleLangChange(lang.code)}
                >
                  {lang.label} ({lang.code.toUpperCase()})
                  {lang.code !== 'en' && hasCustom ? ' •' : ''}
                </button>
              );
            })}
          </div>
        </div>

        {activeLang !== 'en' && (
          <div className="admin-terms-lang-helper">
            <span>
              {DEFAULT_TERMS_SECTIONS_BY_LANG[activeLang]
                ? `Pre-loaded with the default ${activeLangMeta.label} Terms of Service. Edit any section and click Save All Languages to publish.`
                : `Leave fields blank to automatically fall back to English on the website, or copy English content to start translating into ${activeLangMeta.label}.`}
            </span>
            <button
              type="button"
              className="admin-btn admin-btn-secondary admin-btn-sm"
              onClick={handleCopyFromEnglish}
            >
              <Copy size={14} />
              Copy from English
            </button>
          </div>
        )}
      </div>

      {status && (
        <div className={status.type === 'success' ? 'admin-success' : 'admin-error'}>
          {status.message}
        </div>
      )}

      {loading && !textContent ? (
        <div className="admin-card">
          <p>Loading Terms &amp; Conditions…</p>
        </div>
      ) : (
        <>
          <div className="admin-card">
            <h3>Banner Settings ({activeLangMeta.label})</h3>
            <div className="admin-field">
              <label>Heading</label>
              <input
                type="text"
                value={hero.title}
                onChange={(e) => updateHero('title', e.target.value)}
                placeholder={activeLang === 'en' ? 'Terms of Service' : 'Defaults to English if empty'}
              />
            </div>
            <div className="admin-field">
              <label>Subtitle</label>
              <textarea
                rows={2}
                value={hero.subtitle}
                onChange={(e) => updateHero('subtitle', e.target.value)}
                placeholder={
                  activeLang === 'en'
                    ? 'By using our services...'
                    : 'Defaults to English if empty'
                }
              />
            </div>
            <div className="admin-field" style={{ marginBottom: 0 }}>
              <label>Last Updated Badge</label>
              <input
                type="text"
                value={hero.updated}
                onChange={(e) => updateHero('updated', e.target.value)}
                placeholder={
                  activeLang === 'en' ? 'e.g. Last updated: 2026' : 'Defaults to English if empty'
                }
              />
            </div>
          </div>

          <div className="admin-card">
            <h3>Quick Find &amp; Replace ({activeLangMeta.label})</h3>
            <div className="admin-terms-replace-row">
              <div className="admin-field" style={{ marginBottom: 0, flex: 1 }}>
                <label>Find text</label>
                <input
                  type="text"
                  value={findText}
                  onChange={(e) => setFindText(e.target.value)}
                  placeholder="e.g. Ulatus"
                />
              </div>
              <div className="admin-field" style={{ marginBottom: 0, flex: 1 }}>
                <label>Replace with</label>
                <input
                  type="text"
                  value={replaceText}
                  onChange={(e) => setReplaceText(e.target.value)}
                  placeholder="e.g. Srujaatrans"
                />
              </div>
              <button
                type="button"
                className="admin-btn admin-btn-secondary admin-terms-replace-btn"
                onClick={handleFindReplace}
              >
                <Search size={16} />
                Replace All in {activeLangMeta.label}
              </button>
            </div>
          </div>

          <div className="admin-card">
            <div className="admin-toolbar">
              <h3 style={{ marginBottom: 0 }}>
                {activeLangMeta.label} Sections ({sections.length})
              </h3>
              <button type="button" className="admin-btn admin-btn-primary" onClick={addSection}>
                <Plus size={16} />
                Add Section
              </button>
            </div>

            {sections.length === 0 ? (
              <div className="admin-doc-current empty" style={{ marginBottom: 0 }}>
                <div className="admin-doc-empty-state">
                  <p style={{ marginBottom: '0.75rem' }}>
                    No custom {activeLangMeta.label} sections yet — visitors viewing{' '}
                    <strong>{activeLangMeta.label}</strong> will see the English Terms &amp;
                    Conditions automatically.
                  </p>
                  <button
                    type="button"
                    className="admin-btn admin-btn-secondary admin-btn-sm"
                    onClick={handleCopyFromEnglish}
                  >
                    <Copy size={14} />
                    Copy from English to Translate
                  </button>
                </div>
              </div>
            ) : (
              <div className="admin-terms-sections">
                {sections.map((sec, index) => {
                  const isExpanded = expandedId === sec.id;
                  const isPreview = Boolean(previewIds[sec.id]);

                  return (
                    <div
                      className={`admin-terms-item ${isExpanded ? 'expanded' : ''}`}
                      key={sec.id}
                    >
                      <div className="admin-terms-item-header">
                        <button
                          type="button"
                          className="admin-terms-item-toggle"
                          onClick={() => toggleExpand(sec.id)}
                          aria-expanded={isExpanded}
                        >
                          {isExpanded ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                          <span className="admin-terms-item-title">
                            {sec.title || `Section ${index + 1}`}
                          </span>
                        </button>
                        <div className="admin-terms-item-controls">
                          <button
                            type="button"
                            className="admin-btn admin-btn-secondary admin-btn-sm"
                            onClick={() => moveSection(index, -1)}
                            disabled={index === 0}
                            title="Move up"
                          >
                            <ArrowUp size={14} />
                          </button>
                          <button
                            type="button"
                            className="admin-btn admin-btn-secondary admin-btn-sm"
                            onClick={() => moveSection(index, 1)}
                            disabled={index === sections.length - 1}
                            title="Move down"
                          >
                            <ArrowDown size={14} />
                          </button>
                          <button
                            type="button"
                            className="admin-btn admin-btn-danger admin-btn-sm"
                            onClick={() => deleteSection(index)}
                            title="Delete section"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </div>

                      {isExpanded && (
                        <div className="admin-terms-item-body">
                          <div className="admin-field">
                            <label>Section Heading ({activeLangMeta.label})</label>
                            <input
                              type="text"
                              value={sec.title}
                              onChange={(e) => updateSection(sec.id, 'title', e.target.value)}
                            />
                          </div>

                          <div className="admin-field" style={{ marginBottom: 0 }}>
                            <div className="admin-terms-content-label">
                              <label style={{ marginBottom: 0 }}>
                                Section Content — HTML ({activeLangMeta.label})
                              </label>
                              <button
                                type="button"
                                className="admin-btn admin-btn-secondary admin-btn-sm"
                                onClick={() => togglePreview(sec.id)}
                              >
                                {isPreview ? <Code2 size={14} /> : <Eye size={14} />}
                                {isPreview ? 'Edit HTML' : 'Preview'}
                              </button>
                            </div>

                            {isPreview ? (
                              <div className="admin-terms-preview tos-section">
                                <h2>{sec.title}</h2>
                                <div dangerouslySetInnerHTML={{ __html: sec.html || '' }} />
                              </div>
                            ) : (
                              <textarea
                                className="admin-terms-html-input"
                                rows={10}
                                value={sec.html}
                                onChange={(e) => updateSection(sec.id, 'html', e.target.value)}
                              />
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            <div className="admin-terms-footer-save">
              <button
                type="button"
                className="admin-btn admin-btn-primary"
                onClick={handleSave}
                disabled={saving}
              >
                <Save size={16} />
                {saving ? 'Saving…' : 'Save All Languages'}
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
