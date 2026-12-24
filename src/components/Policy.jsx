import React, { useEffect, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import useReveal from '../hooks/useReveal';
import { useSiteContent } from '../context/SiteContentContext.jsx';
import {
  DEFAULT_POLICY_HERO,
  DEFAULT_POLICY_SECTIONS,
  DEFAULT_POLICY_HERO_BY_LANG,
  DEFAULT_POLICY_SECTIONS_BY_LANG,
} from '../data/defaultPolicyContent.js';
import './Policy.css';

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

const Policy = () => {
  useReveal();
  const { i18n } = useTranslation();
  const { textContent } = useSiteContent();
  const lang = (i18n.language || 'en').split('-')[0];

  const policy = textContent?.policy;
  const fallbackHero = DEFAULT_POLICY_HERO_BY_LANG[lang] || {
    title: policy?.hero_title?.en || DEFAULT_POLICY_HERO.title,
    subtitle: policy?.hero_subtitle?.en || DEFAULT_POLICY_HERO.subtitle,
    updated: policy?.hero_updated?.en || DEFAULT_POLICY_HERO.updated,
  };
  const heroTitle = policy?.hero_title?.[lang] || fallbackHero.title;
  const heroSubtitle = policy?.hero_subtitle?.[lang] || fallbackHero.subtitle;
  const heroUpdated = policy?.hero_updated?.[lang] || fallbackHero.updated;

  const sections = useMemo(() => {
    const langSections =
      parseSections(policy?.[`sections_json_${lang}`]?.en) ||
      parseSections(policy?.sections_json?.[lang]);
    if (langSections) return langSections;
    if (DEFAULT_POLICY_SECTIONS_BY_LANG[lang]) return DEFAULT_POLICY_SECTIONS_BY_LANG[lang];
    const enSections =
      parseSections(policy?.sections_json_en?.en) ||
      parseSections(policy?.sections_json?.en);
    if (enSections) return enSections;
    return DEFAULT_POLICY_SECTIONS;
  }, [policy, lang]);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  return (
    <main className="policy-page">
      <section className="policy-hero">
        <div className="policy-hero-content">
          <h1 className="policy-hero-title">{heroTitle}</h1>
          <p className="policy-hero-subtitle">{heroSubtitle}</p>
          {heroUpdated && <span className="policy-hero-badge">{heroUpdated}</span>}
        </div>
      </section>

      <div className="policy-body">
        {sections.map((section, index) => (
          <section className="policy-section" key={section.id || `policy-section-${index}`}>
            {section.title && <h2>{section.title}</h2>}
            <div dangerouslySetInnerHTML={{ __html: section.html || '' }} />
          </section>
        ))}
      </div>
    </main>
  );
};

export default Policy;
