import React from 'react';
import { Link } from 'react-router-dom';
import { Calendar, Briefcase, ChevronRight, Disc, User } from 'lucide-react';
import '../styles/auth.css';

const RegisterType = () => {
  const options = [
    {
      title: 'Event Organizer',
      desc: 'Host events, manage ticketing & promo codes, and coordinate vendors.',
      icon: Calendar,
      path: '/signup/owner',
      accentBg: 'var(--primary-tint)',
      accentColor: 'var(--primary)',
    },
    {
      title: 'Service Vendor',
      desc: 'Photographers, videographers, DJs, and creatives delivering event services.',
      icon: Briefcase,
      path: '/signup/vendor',
      accentBg: 'var(--info-bg)',
      accentColor: 'var(--info)',
    },
    {
      title: 'Event Attendee',
      desc: 'Register for events, access digital passes, and receive AI-matched photos.',
      icon: User,
      path: '/signup/attendee',
      accentBg: 'var(--success-bg)',
      accentColor: 'var(--success)',
    },
  ];

  return (
    <div className="auth-page">
      <div className="auth-card auth-card--wide">
        <div className="auth-header">
          <div className="auth-brand-mark" aria-hidden="true">
            <Disc size={20} strokeWidth={2.5} />
          </div>
          <h1 className="auth-title">Join NeoEvent</h1>
          <p className="auth-subtitle">Choose the account type that best fits your role</p>
        </div>

        <div className="role-grid">
          {options.map((opt) => (
            <Link key={opt.title} to={opt.path} className="role-card">
              <div
                className="role-card__icon"
                style={{ backgroundColor: opt.accentBg, color: opt.accentColor }}
                aria-hidden="true"
              >
                <opt.icon size={20} />
              </div>
              <div className="role-card__body">
                <h2 className="role-card__title">{opt.title}</h2>
                <p className="role-card__desc">{opt.desc}</p>
              </div>
              <ChevronRight size={18} color="var(--on-surface-muted)" aria-hidden="true" />
            </Link>
          ))}
        </div>

        <div className="auth-footer">
          Already have an account?{' '}
          <Link to="/login" className="auth-link">
            Log in
          </Link>
        </div>
      </div>
    </div>
  );
};

export default RegisterType;
