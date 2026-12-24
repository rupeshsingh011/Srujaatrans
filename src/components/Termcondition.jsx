import React, { useEffect, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import useReveal from '../hooks/useReveal';
import { useSiteContent } from '../context/SiteContentContext.jsx';
import {
  DEFAULT_TERMS_HERO,
  DEFAULT_TERMS_SECTIONS,
  DEFAULT_TERMS_HERO_BY_LANG,
  DEFAULT_TERMS_SECTIONS_BY_LANG,
} from '../data/defaultTermsContent.js';
import './Termcondition.css';

function parseSections(rawJson) {
  if (!rawJson || typeof rawJson !== 'string') return null;
  try {
    const parsed = JSON.parse(rawJson);
    if (Array.isArray(parsed) && parsed.length > 0) return parsed;
  } catch {
    // Fall back if stored JSON is invalid
  }
  return null;
}

const Termcondition = () => {
  useReveal();
  const { i18n } = useTranslation();
  const { textContent } = useSiteContent();
  const lang = (i18n.language || 'en').split('-')[0];

  const terms = textContent?.terms;
  const fallbackHero = DEFAULT_TERMS_HERO_BY_LANG[lang] || {
    title: terms?.hero_title?.en || DEFAULT_TERMS_HERO.title,
    subtitle: terms?.hero_subtitle?.en || DEFAULT_TERMS_HERO.subtitle,
    updated: terms?.hero_updated?.en || DEFAULT_TERMS_HERO.updated,
  };
  const heroTitle = terms?.hero_title?.[lang] || fallbackHero.title;
  const heroSubtitle = terms?.hero_subtitle?.[lang] || fallbackHero.subtitle;
  const heroUpdated = terms?.hero_updated?.[lang] || fallbackHero.updated;

  const sections = useMemo(() => {
    const langSections =
      parseSections(terms?.[`sections_json_${lang}`]?.en) ||
      parseSections(terms?.sections_json?.[lang]);
    if (langSections) return langSections;
    if (DEFAULT_TERMS_SECTIONS_BY_LANG[lang]) return DEFAULT_TERMS_SECTIONS_BY_LANG[lang];
    const enSections =
      parseSections(terms?.sections_json_en?.en) ||
      parseSections(terms?.sections_json?.en);
    if (enSections) return enSections;
    return DEFAULT_TERMS_SECTIONS;
  }, [terms, lang]);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  return (
    <main className="tos-page">
      <section className="tos-hero">
        <div className="tos-hero-content">
          <h1 className="tos-hero-title">{heroTitle}</h1>
          <p className="tos-hero-subtitle">{heroSubtitle}</p>
          {heroUpdated && <span className="tos-hero-badge">{heroUpdated}</span>}
        </div>
      </section>

      <div className="tos-body">
        {sections.map((section, index) => (
          <section className="tos-section" key={section.id || `section-${index}`}>
            {section.title && <h2>{section.title}</h2>}
            <div dangerouslySetInnerHTML={{ __html: section.html || '' }} />
          </section>
        ))}
      </div>
    </main>
  );
};

export default Termcondition;
