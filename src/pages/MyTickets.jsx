import React, { useState, useEffect } from 'react';
import {
  Ticket,
  Calendar,
  MapPin,
  ArrowRight,
  ShieldCheck,
  Zap,
  Sparkles,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import api from '../api';
import { formatDateRange } from '../utils/dateUtils';
import { Button, Badge, Card, Tabs, Skeleton, EmptyState } from '../components/ui';

const MyTickets = () => {
  const [upcomingRegistrations, setUpcomingRegistrations] = useState([]);
  const [pastRegistrations, setPastRegistrations] = useState([]);
  const [activeTab, setActiveTab] = useState('upcoming');
  const [photoCount, setPhotoCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [upcomingRes, pastRes, countRes] = await Promise.all([
          api.get('/attendee/events/upcoming/').catch(() => ({ data: { results: [] } })),
          api.get('/attendee/events/history/').catch(() => ({ data: { results: [] } })),
          api.get('/photos/stats/count/').catch(() => ({ data: { count: 0 } })),
        ]);

        const upcoming = upcomingRes.data.results || upcomingRes.data || [];
        const past = pastRes.data.results || pastRes.data || [];

        setUpcomingRegistrations(upcoming);
        setPastRegistrations(past);
        setPhotoCount(countRes.data.count || 0);

        if (upcoming.length === 0 && past.length > 0) {
          setActiveTab('past');
        }
      } catch (err) {
        console.error('Failed to fetch data', err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const visibleRegistrations =
    activeTab === 'upcoming' ? upcomingRegistrations : pastRegistrations;

  const tabs = [
    { key: 'upcoming', label: 'Upcoming', count: upcomingRegistrations.length },
    { key: 'past', label: 'Past', count: pastRegistrations.length },
  ];

  return (
    <div className="responsive-page-pad">
      <header
        className="responsive-row"
        style={{
          marginBottom: '2rem',
          justifyContent: 'space-between',
          alignItems: 'flex-end',
          gap: '1.25rem',
        }}
      >
        <div>
          <Badge variant="primary" size="sm">
            Identity &amp; Access
          </Badge>
          <h1 style={{ fontSize: 'var(--text-2xl)', marginTop: '0.5rem', marginBottom: '0.25rem' }}>
            My <span style={{ color: 'var(--primary)' }}>Tickets</span>
          </h1>
          <p style={{ color: 'var(--on-surface-variant)', fontSize: 'var(--text-base)' }}>
            Manage your event passes, check-ins, and AI-matched photo galleries.
          </p>
        </div>

        <Card variant="elevated" padding="sm" style={{ minWidth: '150px', textAlign: 'center' }}>
          <div
            style={{
              fontSize: 'var(--text-xs)',
              color: 'var(--primary)',
              fontWeight: 'var(--fw-semibold)',
              textTransform: 'uppercase',
              letterSpacing: '0.06em',
            }}
          >
            Photos of Me
          </div>
          <div style={{ fontSize: '1.6rem', fontWeight: 'var(--fw-bold)', marginTop: '0.15rem' }}>
            {photoCount}
          </div>
        </Card>
      </header>

      <div className="responsive-dashboard-grid" style={{ gap: '2rem' }}>
        <section>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '1rem',
              marginBottom: '1.25rem',
              flexWrap: 'wrap',
            }}
          >
            <h2 style={{ fontSize: 'var(--text-xl)', fontWeight: 'var(--fw-semibold)' }}>
              Event Passes
            </h2>
            <Tabs
              tabs={tabs}
              activeKey={activeTab}
              onChange={setActiveTab}
              ariaLabel="Filter tickets"
            />
          </div>

          {loading ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {[1, 2].map((n) => (
                <Skeleton key={n} height="160px" borderRadius="14px" />
              ))}
            </div>
          ) : visibleRegistrations.length === 0 ? (
            <EmptyState
              icon={<Ticket size={24} />}
              title="No Tickets Found"
              description="You haven't registered for any events in this category yet. Explore upcoming experiences on NeoEvent."
              action={
                <Button variant="primary" onClick={() => navigate('/')}>
                  Discover Events
                </Button>
              }
            />
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {visibleRegistrations.map((reg) => (
                <article
                  key={reg.id}
                  className="ui-card ui-card--glass ui-card--interactive ticket-card-responsive"
                  style={{ borderRadius: 'var(--radius-lg)' }}
                >
                  <div className="ticket-card-banner">
                    {reg.event_banner ? (
                      <img
                        src={reg.event_banner}
                        alt={reg.event_title}
                        loading="lazy"
                        decoding="async"
                        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                      />
                    ) : (
                      <div
                        style={{
                          width: '100%',
                          height: '100%',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          background: 'linear-gradient(135deg, var(--surface-high), var(--surface-low))',
                          color: 'var(--primary)',
                        }}
                        aria-hidden="true"
                      >
                        <Sparkles size={24} />
                      </div>
                    )}
                    {reg.is_event_active && (
                      <div style={{ position: 'absolute', bottom: '0.75rem', left: '0.75rem' }}>
                        <Badge variant="primary" size="sm" dot>
                          LIVE SESSION
                        </Badge>
                      </div>
                    )}
                  </div>

                  <div className="ticket-card-content" style={{ alignItems: 'center', gap: '1rem' }}>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '0.35rem',
                          fontSize: 'var(--text-xs)',
                          fontWeight: 'var(--fw-semibold)',
                          color: 'var(--primary)',
                          textTransform: 'uppercase',
                          letterSpacing: '0.06em',
                          marginBottom: '0.35rem',
                        }}
                      >
                        <ShieldCheck size={14} aria-hidden="true" />
                        <span>Verified Entry</span>
                      </div>
                      <h3
                        style={{
                          fontSize: 'var(--text-lg)',
                          fontWeight: 'var(--fw-semibold)',
                          marginBottom: '0.5rem',
                        }}
                      >
                        {reg.event_title}
                      </h3>
                      <div
                        style={{
                          display: 'flex',
                          gap: '1rem',
                          color: 'var(--on-surface-variant)',
                          fontSize: 'var(--text-sm)',
                          marginBottom: '0.75rem',
                          flexWrap: 'wrap',
                        }}
                      >
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
                          <Calendar size={14} color="var(--primary)" aria-hidden="true" />
                          {formatDateRange(reg.event_start_date, reg.event_end_date)}
                        </span>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
                          <MapPin size={14} color="var(--primary)" aria-hidden="true" />
                          {reg.event_location || 'Online / TBA'}
                        </span>
                      </div>
                      <div
                        style={{
                          padding: '0.35rem 0.7rem',
                          background: 'var(--surface-tint)',
                          borderRadius: 'var(--radius-sm)',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '0.5rem',
                          border: '1px solid var(--border-subtle)',
                        }}
                      >
                        <span style={{ fontSize: 'var(--text-xs)', color: 'var(--on-surface-muted)' }}>
                          Code
                        </span>
                        <code
                          style={{
                            fontSize: 'var(--text-sm)',
                            fontWeight: 'var(--fw-bold)',
                            color: 'var(--primary)',
                          }}
                        >
                          {reg.registration_code || 'N/A'}
                        </code>
                      </div>
                    </div>

                    <Button
                      variant="primary"
                      size="md"
                      rightIcon={<ArrowRight size={15} aria-hidden="true" />}
                      onClick={() => navigate(`/event-console/${reg.id}`)}
                    >
                      Open Hub
                    </Button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        <aside style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          <Card variant="elevated" padding="md">
            <div
              style={{
                width: '38px',
                height: '38px',
                background: 'var(--primary-tint)',
                borderRadius: 'var(--radius-sm)',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'var(--primary)',
                marginBottom: '0.9rem',
              }}
              aria-hidden="true"
            >
              <Zap size={18} />
            </div>
            <h3 style={{ fontSize: 'var(--text-lg)', fontWeight: 'var(--fw-semibold)', marginBottom: '0.4rem' }}>
              AI Biometrics
            </h3>
            <p
              style={{
                color: 'var(--on-surface-variant)',
                fontSize: 'var(--text-sm)',
                marginBottom: '1.15rem',
                lineHeight: 1.55,
              }}
            >
              Your biometric signature automatically maps your photos across registered events for
              instant gallery delivery.
            </p>
            <Button
              variant="primary"
              fullWidth
              rightIcon={<ArrowRight size={15} aria-hidden="true" />}
              onClick={() => navigate('/settings')}
            >
              Identity Settings
            </Button>
          </Card>

          <Card variant="flat" padding="md">
            <h4
              style={{
                fontSize: 'var(--text-xs)',
                fontWeight: 'var(--fw-semibold)',
                color: 'var(--on-surface-muted)',
                textTransform: 'uppercase',
                letterSpacing: '0.08em',
                marginBottom: '1rem',
              }}
            >
              Summary
            </h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ color: 'var(--on-surface-variant)', fontSize: 'var(--text-sm)' }}>
                  Identified Photos
                </span>
                <span style={{ fontWeight: 'var(--fw-bold)', fontSize: 'var(--text-lg)' }}>
                  {photoCount}
                </span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ color: 'var(--on-surface-variant)', fontSize: 'var(--text-sm)' }}>
                  Upcoming Events
                </span>
                <span style={{ fontWeight: 'var(--fw-bold)', fontSize: 'var(--text-lg)' }}>
                  {upcomingRegistrations.length}
                </span>
              </div>
            </div>
          </Card>
        </aside>
      </div>
    </div>
  );
};

export default MyTickets;
