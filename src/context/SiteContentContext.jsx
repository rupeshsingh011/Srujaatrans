import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { resources as i18nFallback } from '../i18n';

const SiteContentContext = createContext(null);

const EMPTY_LISTS = { reviews: [], workItems: [], certifications: [], skills: [] };
const SYNC_CHANNEL = 'srujaatrans-content-sync';
const SYNC_STORAGE_KEY = 'srujaatrans_content_updated_at';

async function fetchJson(url) {
  const res = await fetch(url, { cache: 'no-store' });
  if (!res.ok) throw new Error(`Request failed: ${url}`);
  return res.json();
}

export function SiteContentProvider({ children }) {
  const [textContent, setTextContent] = useState(null); // section -> key -> {en, mr, hi, de}
  const [lists, setLists] = useState(EMPTY_LISTS);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const channelRef = useRef(null);

  const broadcastContentUpdate = useCallback(() => {
    try {
      channelRef.current?.postMessage({ type: 'content-updated', at: Date.now() });
    } catch {
      // ignore BroadcastChannel errors
    }
    try {
      localStorage.setItem(SYNC_STORAGE_KEY, String(Date.now()));
    } catch {
      // ignore storage errors
    }
  }, []);

  const loadAll = useCallback(async ({ silent = false, broadcast = false } = {}) => {
    if (!silent) setLoading(true);
    setError(null);
    try {
      const [siteContent, reviews, workItems, certifications, skills] = await Promise.all([
        fetchJson('/api/site-content'),
        fetchJson('/api/reviews'),
        fetchJson('/api/work-items'),
        fetchJson('/api/certifications'),
        fetchJson('/api/skills'),
      ]);
      setTextContent(siteContent);
      setLists({ reviews, workItems, certifications, skills });
      if (broadcast) broadcastContentUpdate();
    } catch (err) {
      // API unreachable or DB not yet seeded — the app still renders using
      // the bundled i18n text; list sections will simply appear empty.
      console.warn('Falling back to bundled content:', err.message);
      if (!silent) {
        setTextContent(null);
        setLists(EMPTY_LISTS);
      }
      setError(err);
    } finally {
      if (!silent) setLoading(false);
    }
  }, [broadcastContentUpdate]);

  const reload = useCallback(() => loadAll({ silent: true, broadcast: true }), [loadAll]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  useEffect(() => {
    let channel = null;
    try {
      if ('BroadcastChannel' in window) {
        channel = new BroadcastChannel(SYNC_CHANNEL);
        channelRef.current = channel;
        channel.onmessage = () => {
          loadAll({ silent: true });
        };
      }
    } catch {
      // ignore BroadcastChannel errors
    }

    const handleStorage = (event) => {
      if (event.key === SYNC_STORAGE_KEY) {
        loadAll({ silent: true });
      }
    };

    const handleVisibilityChange = () => {
      if (
        document.visibilityState === 'visible' &&
        !window.location.pathname.startsWith('/admin')
      ) {
        loadAll({ silent: true });
      }
    };

    window.addEventListener('storage', handleStorage);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      if (channel) {
        channel.close();
        if (channelRef.current === channel) channelRef.current = null;
      }
      window.removeEventListener('storage', handleStorage);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [loadAll]);

  const value = useMemo(
    () => ({ textContent, lists, loading, error, reload }),
    [textContent, lists, loading, error, reload]
  );

  return <SiteContentContext.Provider value={value}>{children}</SiteContentContext.Provider>;
}

export function useSiteContent() {
  const ctx = useContext(SiteContentContext);
  if (!ctx) throw new Error('useSiteContent must be used within SiteContentProvider');
  return ctx;
}

// Drop-in replacement for react-i18next's t() that prefers DB content and
// falls back to the bundled i18n resources (src/i18n.js) when the API
// hasn't returned data for a key yet (e.g. before the DB is seeded).
export function useContent() {
  const { i18n } = useTranslation();
  const { textContent } = useSiteContent();
  const lang = (i18n.language || 'en').split('-')[0];
  const fallbackLang = i18nFallback[lang] ? lang : 'en';

  return useCallback(
    (path) => {
      const [section, key] = path.split('.');
      const dbValue = textContent?.[section]?.[key]?.[lang];
      if (dbValue) return dbValue;

      const fallbackValue = i18nFallback[fallbackLang]?.translation?.[section]?.[key];
      return fallbackValue ?? path;
    },
    [textContent, lang, fallbackLang]
  );
}
