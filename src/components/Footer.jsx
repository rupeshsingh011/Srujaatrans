import React from 'react';
import { Link } from 'react-router-dom';
import { useContent } from '../context/SiteContentContext.jsx';
import { useTranslation } from 'react-i18next';
import { Landmark } from 'lucide-react';
import './Footer.css';

export default function Footer() {
  const t = useContent();
  const { i18n } = useTranslation();
  const currentLang = (i18n.language || 'en').split('-')[0];

  const email = t('footer.email') || 'connect@srujaatrans.com';


  return (
    <footer className={`footer footer-lang-${currentLang}`} id="contact">
      <div className="container footer-container">
        <div className="footer-main">

          <div className="footer-left-col">
            <Link to="/" className="footer-logo">
              <img src="/logo.png" alt="Srujaa Logo" />
            </Link>
            <div className="footer-text-wrap">
              <p className="footer-head-text" dangerouslySetInnerHTML={{ __html: t('footer.title') }}></p>
              <div className="footer-payment-icons">
                <img src="https://upload.wikimedia.org/wikipedia/commons/b/b5/PayPal.svg" alt="PayPal" />
                <img src="https://upload.wikimedia.org/wikipedia/commons/e/e7/Payoneer_logo.svg" alt="Payoneer" className="payoneer-icon" />
                <img src="https://upload.wikimedia.org/wikipedia/commons/e/e1/UPI-Logo-vector.svg" alt="UPI" />
                <img src="https://upload.wikimedia.org/wikipedia/commons/2/28/HDFC_Bank_Logo.svg" alt="HDFC" className="hdfc-icon" />
                <img src="/deutsche-bank-logo.png" alt="Deutsche Bank" className="deutsche-icon" />
              </div>
            </div>
          </div>

          <div className="footer-right-cols">
            <div className="footer-nav-col">
              <h4 className="footer-nav-title">{t('footer.contact')}</h4>
              <ul className="footer-nav-list">
                <li><a href={`mailto:${email}`}>{email}</a></li>
              </ul>
            </div>

            <div className="footer-nav-col">
              <h4 className="footer-nav-title">{t('footer.help')}</h4>
              <ul className="footer-nav-list">
                <li><Link to="/terms-conditions">{t('footer.terms')}</Link></li>
                <li><Link to="/privacy-policy">{t('footer.privacy')}</Link></li>
                <li><Link to="/payment-methods">{t('footer.payment')}</Link></li>

              </ul>
            </div>

            <div className="footer-nav-col">
              <h4 className="footer-nav-title">{t('footer.follow')}</h4>
              <ul className="footer-nav-list footer-social-list">
                <li>
                  <a href="https://www.linkedin.com/in/mugdha-ghate-6771b630" target="_blank" rel="noopener noreferrer">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg"><path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" /></svg>
                    LinkedIn
                  </a>
                </li>
                <li>
                  <a href="https://www.facebook.com/srujaatrans" target="_blank" rel="noopener noreferrer">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg"><path d="M22.675 0h-21.35c-.732 0-1.325.593-1.325 1.325v21.351c0 .731.593 1.324 1.325 1.324h11.495v-9.294h-3.128v-3.622h3.128v-2.671c0-3.1 1.893-4.788 4.659-4.788 1.325 0 2.463.099 2.795.143v3.24l-1.918.001c-1.504 0-1.795.715-1.795 1.763v2.313h3.587l-.467 3.622h-3.12v9.293h6.116c.73 0 1.323-.593 1.323-1.325v-21.35c0-.732-.593-1.325-1.325-1.325z" /></svg>
                    Facebook
                  </a>
                </li>
              </ul>
            </div>
          </div>

        </div>
        
        <hr className="footer-divider" />
        
        <div className="footer-bottom">
          <div className="footer-copyright">
            <p className="copyright-text">
              <span className="copyright-main">{t('footer.copyright')} {t('footer.workBy')} | UAM No. UP29D0030127 | GSTIN: 09ADBFS1950K1ZV | LLP Identifiation No. AAG-2185 | PAN No. ADBFS1950K</span><br />
              <span className="copyright-subtext">{t('footer.disclaimer')}</span>
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
}