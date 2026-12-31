import React from 'react';
import { Link } from 'react-router-dom';
import { Disc, ShieldCheck } from 'lucide-react';
import './Footer.css';

const Footer = () => {
  const year = new Date().getFullYear();

  return (
    <footer className="site-footer" aria-label="Site footer">
      <div className="site-footer__inner">
        <div className="site-footer__grid">
          <div className="site-footer__brand-col">
            <Link to="/" className="site-footer__brand">
              <span className="site-footer__brand-mark" aria-hidden="true">
                <Disc size={15} strokeWidth={2.5} />
              </span>
              <span>
                <span style={{ color: 'var(--primary)' }}>Neo</span>Event
              </span>
            </Link>
            <p className="site-footer__tagline">
              Events, vetted creatives, and AI-powered photo memories — unified in one seamless
              platform.
            </p>
          </div>

          <div>
            <h3 className="site-footer__heading">Discover</h3>
            <ul className="site-footer__list">
              <li>
                <Link to="/" className="site-footer__link">
                  Explore Events
                </Link>
              </li>
              <li>
                <Link to="/vendors" className="site-footer__link">
                  Creatives Marketplace
                </Link>
              </li>
              <li>
                <Link to="/tickets" className="site-footer__link">
                  My Passes &amp; Memories
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="site-footer__heading">For Organizers</h3>
            <ul className="site-footer__list">
              <li>
                <Link to="/signup/owner" className="site-footer__link">
                  Host an Event
                </Link>
              </li>
              <li>
                <Link to="/owner/dashboard" className="site-footer__link">
                  Organizer Console
                </Link>
              </li>
              <li>
                <Link to="/vendors" className="site-footer__link">
                  Hire Event Vendors
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="site-footer__heading">For Creatives</h3>
            <ul className="site-footer__list">
              <li>
                <Link to="/signup/vendor" className="site-footer__link">
                  Join as a Creative
                </Link>
              </li>
              <li>
                <Link to="/vendor/dashboard" className="site-footer__link">
                  Vendor Dashboard
                </Link>
              </li>
              <li>
                <Link to="/settings" className="site-footer__link">
                  Biometric Vault
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="site-footer__heading">Account &amp; Trust</h3>
            <ul className="site-footer__list">
              <li>
                <Link to="/login" className="site-footer__link">
                  Log in
                </Link>
              </li>
              <li>
                <Link to="/signup" className="site-footer__link">
                  Create Account
                </Link>
              </li>
              <li>
                <Link to="/settings" className="site-footer__link">
                  Biometric Privacy Controls
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="site-footer__bottom">
          <span>© {year} NeoEvent. All rights reserved.</span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
            <ShieldCheck size={14} color="var(--primary)" aria-hidden="true" />
            Opt-in AI facial recognition · Delete biometric data anytime
          </span>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
