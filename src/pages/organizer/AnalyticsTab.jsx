import React, { useState, useEffect, useCallback } from 'react';
import {
  BarChart3,
  Sparkles,
  Users,
  CheckCircle,
  Camera,
  Download,
  RefreshCw,
  TrendingUp,
  Ticket,
  Award,
} from 'lucide-react';
import api from '../../api/axios';
import { formatCurrency } from '../../utils/currency';
import { Card, Badge, Button, Skeleton, EmptyState, useToast } from '../../components/ui';

const RingGauge = ({ pct = 0, color = 'var(--primary)', size = 56 }) => {
  const clamped = Math.max(0, Math.min(100, Number(pct) || 0));
  const stroke = 5;
  const r = (size - stroke) / 2;
  const circ = 2 * Math.PI * r;
  const offset = circ - (clamped / 100) * circ;

  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true" style={{ flexShrink: 0 }}>
      <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        stroke="var(--border-subtle)"
        strokeWidth={stroke}
      />
      <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        stroke={color}
        strokeWidth={stroke}
        strokeDasharray={circ}
        strokeDashoffset={offset}
        strokeLinecap="round"
        transform={`rotate(-90 ${size / 2} ${size / 2})`}
      />
      <text
        x="50%"
        y="50%"
        dominantBaseline="central"
        textAnchor="middle"
        fill="var(--on-surface)"
        fontSize="12"
        fontWeight="700"
      >
        {Math.round(clamped)}%
      </text>
    </svg>
  );
};

const STATUS_META = [
  { key: 'MAPPED_TO_USERS', label: 'Matched to Guests', color: '#22c55e' },
  { key: 'FACES_DETECTED', label: 'Faces Indexed', color: '#3b82f6' },
  { key: 'NO_FACES', label: 'No Faces', color: '#94a3b8' },
  { key: 'PENDING', label: 'Pending', color: '#f59e0b' },
  { key: 'FAILED', label: 'Failed', color: '#ef4444' },
];

export const AnalyticsTab = ({ eventId, event }) => {
  const toast = useToast();
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchAnalytics = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get(`/events/${eventId}/analytics/`);
      setAnalytics(res.data);
    } catch (err) {
      console.error('Failed to load event analytics', err);
      setError('Could not load event analytics. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [eventId]);

  useEffect(() => {
    fetchAnalytics();
  }, [fetchAnalytics]);

  const handleExportCsv = () => {
    if (!analytics) return;
    const { overview, ai_pulse, ticket_tiers, photographer_leaderboard } = analytics;
    const rows = [
      ['NeoEvent Executive Summary', analytics.event_title],
      [],
      ['OVERVIEW METRICS', 'VALUE'],
      ['Total Registered', overview.total_registered],
      ['Confirmed', overview.confirmed_count],
      ['Checked In', overview.checked_in_count],
      ['Check-In Rate (%)', overview.check_in_rate_pct],
      ['Event Capacity', overview.capacity],
      ['Capacity Fill (%)', overview.capacity_fill_pct],
      ['Total Revenue', `${analytics.currency} ${overview.total_revenue}`],
      [],
      ['AI MATCH PULSE', 'VALUE'],
      ['AI-Consented Attendees', ai_pulse.ai_consented_count],
      ['Unique Guests Matched', ai_pulse.matched_attendees_count],
      ['Guests Notified', ai_pulse.notified_attendees_count],
      ['AI Match Coverage (%)', ai_pulse.ai_match_coverage_pct],
      ['Total Event Photos', ai_pulse.total_photos],
      ['Total Faces Indexed', ai_pulse.total_faces_detected],
      ['Average AI Confidence (%)', ai_pulse.avg_match_confidence_pct],
      [],
      ['TICKET TIERS', 'Price', 'Sold', 'Capacity', 'Fill %', 'Revenue'],
      ...ticket_tiers.map((t) => [t.name, t.price, t.sold, t.capacity, t.fill_pct, t.revenue]),
      [],
      ['PHOTOGRAPHER LEADERBOARD', 'Email', 'Photos Uploaded', 'Faces Detected', 'Unique Guests Matched', 'Total Matches'],
      ...photographer_leaderboard.map((p) => [
        p.full_name,
        p.email,
        p.photos_uploaded,
        p.faces_detected,
        p.attendees_matched,
        p.total_matches,
      ]),
    ];

    const csv = rows
      .map((r) =>
        r
          .map((cell) => `"${String(cell ?? '').replace(/"/g, '""')}"`)
          .join(',')
      )
      .join('\n');

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    const slug = (analytics.event_title || eventId).toLowerCase().replace(/[^a-z0-9]+/g, '_');
    link.href = url;
    link.setAttribute('download', `neoevent_${slug}_analytics.csv`);
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
    toast.success('Executive analytics CSV exported.');
  };

  if (loading) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
        <div className="responsive-4col" style={{ gap: '1rem' }}>
          {[1, 2, 3, 4].map((n) => (
            <Skeleton key={n} height="104px" borderRadius="14px" />
          ))}
        </div>
        <Skeleton height="240px" borderRadius="14px" />
      </div>
    );
  }

  if (error || !analytics) {
    return (
      <EmptyState
        icon={<BarChart3 size={24} />}
        title="Analytics unavailable"
        description={error || 'Could not load analytics.'}
        action={
          <Button variant="primary" leftIcon={<RefreshCw size={15} />} onClick={fetchAnalytics}>
            Retry
          </Button>
        }
      />
    );
  }

  const { overview, ai_pulse, registrations_over_time, ticket_tiers, photographer_leaderboard, currency } = analytics;
  const maxDailyCount = Math.max(1, ...registrations_over_time.map((d) => d.count));
  const totalStatusPhotos = Math.max(
    1,
    Object.values(ai_pulse.photo_status_breakdown || {}).reduce((acc, v) => acc + v, 0)
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      {/* Header Toolbar */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
          <BarChart3 size={20} color="var(--primary)" aria-hidden="true" />
          <h2 style={{ fontSize: 'var(--text-xl)', fontWeight: 700, margin: 0 }}>
            Event Analytics &amp; AI Match Pulse
          </h2>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          <Button variant="secondary" size="sm" leftIcon={<RefreshCw size={14} />} onClick={fetchAnalytics}>
            Refresh
          </Button>
          <Button variant="primary" size="sm" leftIcon={<Download size={14} />} onClick={handleExportCsv}>
            Export CSV Report
          </Button>
        </div>
      </div>

      {/* KPI Pulse Strip */}
      <div className="responsive-4col" style={{ gap: '1rem' }}>
        <Card variant="elevated" padding="sm">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.75rem' }}>
            <div>
              <div style={{ fontSize: 'var(--text-xs)', color: 'var(--on-surface-muted)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                Check-In Rate
              </div>
              <div style={{ fontSize: '1.35rem', fontWeight: 800, marginTop: '0.2rem' }}>
                {overview.checked_in_count} / {overview.total_registered}
              </div>
              <div style={{ fontSize: 'var(--text-xs)', color: 'var(--on-surface-variant)' }}>
                Attendees arrived
              </div>
            </div>
            <RingGauge pct={overview.check_in_rate_pct} color="#22c55e" />
          </div>
        </Card>

        <Card variant="elevated" padding="sm">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.75rem' }}>
            <div>
              <div style={{ fontSize: 'var(--text-xs)', color: 'var(--on-surface-muted)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                Capacity Fill
              </div>
              <div style={{ fontSize: '1.35rem', fontWeight: 800, marginTop: '0.2rem' }}>
                {overview.total_registered} / {overview.capacity}
              </div>
              <div style={{ fontSize: 'var(--text-xs)', color: 'var(--on-surface-variant)' }}>
                {formatCurrency(overview.total_revenue, currency || event?.currency)} revenue
              </div>
            </div>
            <RingGauge pct={overview.capacity_fill_pct} color="var(--primary)" />
          </div>
        </Card>

        <Card variant="elevated" padding="sm">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.75rem' }}>
            <div>
              <div style={{ fontSize: 'var(--text-xs)', color: 'var(--on-surface-muted)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                AI Match Coverage
              </div>
              <div style={{ fontSize: '1.35rem', fontWeight: 800, marginTop: '0.2rem', color: 'var(--primary)' }}>
                {ai_pulse.matched_attendees_count} / {ai_pulse.ai_consented_count}
              </div>
              <div style={{ fontSize: 'var(--text-xs)', color: 'var(--on-surface-variant)' }}>
                Consented guests matched
              </div>
            </div>
            <RingGauge pct={ai_pulse.ai_match_coverage_pct} color="#FFB173" />
          </div>
        </Card>

        <Card variant="elevated" padding="sm">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.75rem' }}>
            <div>
              <div style={{ fontSize: 'var(--text-xs)', color: 'var(--on-surface-muted)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                AI Confidence
              </div>
              <div style={{ fontSize: '1.35rem', fontWeight: 800, marginTop: '0.2rem' }}>
                {ai_pulse.total_faces_detected}
              </div>
              <div style={{ fontSize: 'var(--text-xs)', color: 'var(--on-surface-variant)' }}>
                Faces indexed ({ai_pulse.total_photos} photos)
              </div>
            </div>
            <RingGauge pct={ai_pulse.avg_match_confidence_pct} color="#60a5fa" />
          </div>
        </Card>
      </div>

      {/* AI Match Pulse + Registration Velocity */}
      <div className="responsive-2col" style={{ gap: '1.25rem' }}>
        <Card variant="elevated" padding="md">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem' }}>
            <h3 style={{ fontSize: 'var(--text-lg)', fontWeight: 700, margin: 0, display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}>
              <Sparkles size={17} color="var(--primary)" aria-hidden="true" /> AI Photo Pipeline Pulse
            </h3>
            <Badge variant="primary" size="sm">
              {ai_pulse.total_photos} photos
            </Badge>
          </div>

          {/* Segmented Pipeline Bar */}
          <div
            style={{
              height: '12px',
              borderRadius: '999px',
              overflow: 'hidden',
              background: 'var(--surface)',
              display: 'flex',
              marginBottom: '1rem',
              border: '1px solid var(--border-subtle)',
            }}
            aria-label="Photo AI processing breakdown"
          >
            {STATUS_META.map((s) => {
              const count = ai_pulse.photo_status_breakdown?.[s.key] || 0;
              if (count === 0) return null;
              return (
                <div
                  key={s.key}
                  style={{
                    width: `${(count / totalStatusPhotos) * 100}%`,
                    background: s.color,
                    transition: 'width 0.3s ease',
                  }}
                  title={`${s.label}: ${count}`}
                />
              );
            })}
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: '0.6rem', marginBottom: '1.25rem' }}>
            {STATUS_META.map((s) => (
              <div key={s.key} style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', fontSize: '0.8rem', color: 'var(--on-surface-variant)' }}>
                <span style={{ width: '10px', height: '10px', borderRadius: '50%', background: s.color, flexShrink: 0 }} />
                <span>{s.label}:</span>
                <strong style={{ color: 'var(--on-surface)' }}>
                  {ai_pulse.photo_status_breakdown?.[s.key] || 0}
                </strong>
              </div>
            ))}
          </div>

          {/* Consented -> Matched -> Notified Funnel */}
          <div style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: '1rem', display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.75rem', textAlign: 'center' }}>
            <div style={{ padding: '0.65rem', borderRadius: '10px', background: 'var(--surface)' }}>
              <div style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--on-surface)' }}>
                {ai_pulse.ai_consented_count}
              </div>
              <div style={{ fontSize: '0.72rem', color: 'var(--on-surface-muted)', textTransform: 'uppercase' }}>
                Opted In ({ai_pulse.ai_consent_rate_pct}%)
              </div>
            </div>
            <div style={{ padding: '0.65rem', borderRadius: '10px', background: 'var(--surface)' }}>
              <div style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--primary)' }}>
                {ai_pulse.matched_attendees_count}
              </div>
              <div style={{ fontSize: '0.72rem', color: 'var(--on-surface-muted)', textTransform: 'uppercase' }}>
                Matched
              </div>
            </div>
            <div style={{ padding: '0.65rem', borderRadius: '10px', background: 'var(--surface)' }}>
              <div style={{ fontSize: '1.25rem', fontWeight: 800, color: '#22c55e' }}>
                {ai_pulse.notified_attendees_count}
              </div>
              <div style={{ fontSize: '0.72rem', color: 'var(--on-surface-muted)', textTransform: 'uppercase' }}>
                Emailed
              </div>
            </div>
          </div>
        </Card>

        <Card variant="elevated" padding="md">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem' }}>
            <h3 style={{ fontSize: 'var(--text-lg)', fontWeight: 700, margin: 0, display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}>
              <TrendingUp size={17} color="var(--primary)" aria-hidden="true" /> Registration Velocity
            </h3>
            <span style={{ fontSize: 'var(--text-xs)', color: 'var(--on-surface-muted)' }}>
              Daily signups
            </span>
          </div>

          {registrations_over_time.length === 0 ? (
            <div style={{ padding: '2.5rem 1rem', textAlign: 'center', color: 'var(--on-surface-muted)', fontSize: 'var(--text-sm)' }}>
              No registrations recorded yet.
            </div>
          ) : (
            <div
              style={{
                display: 'flex',
                alignItems: 'flex-end',
                gap: '0.5rem',
                height: '185px',
                paddingTop: '1.25rem',
                overflowX: 'auto',
              }}
            >
              {registrations_over_time.map((d) => {
                const heightPct = Math.max(12, Math.round((d.count / maxDailyCount) * 100));
                const shortDate = d.date.slice(5); // MM-DD
                return (
                  <div
                    key={d.date}
                    style={{
                      flex: '1 1 36px',
                      minWidth: '36px',
                      height: '100%',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'flex-end',
                      gap: '0.35rem',
                    }}
                    title={`${d.date}: ${d.count} signup(s)`}
                  >
                    <span style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--primary)' }}>
                      {d.count}
                    </span>
                    <div
                      style={{
                        width: '100%',
                        maxWidth: '42px',
                        height: `${heightPct}%`,
                        borderRadius: '8px 8px 3px 3px',
                        background: 'linear-gradient(180deg, var(--primary) 0%, rgba(255, 177, 115, 0.35) 100%)',
                      }}
                    />
                    <span style={{ fontSize: '0.68rem', color: 'var(--on-surface-muted)' }}>
                      {shortDate}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      </div>

      {/* Ticket Tier Breakdown + Photographer Leaderboard */}
      <div className="responsive-2col" style={{ gap: '1.25rem' }}>
        <Card variant="elevated" padding="md">
          <h3 style={{ fontSize: 'var(--text-lg)', fontWeight: 700, margin: '0 0 1rem', display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}>
            <Ticket size={17} color="var(--primary)" aria-hidden="true" /> Ticket Tier Performance
          </h3>

          {ticket_tiers.length === 0 ? (
            <p style={{ color: 'var(--on-surface-muted)', fontSize: 'var(--text-sm)' }}>No ticket tiers configured.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {ticket_tiers.map((t) => (
                <div key={t.id}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', fontSize: '0.88rem', marginBottom: '0.35rem' }}>
                    <strong>{t.name}</strong>
                    <span style={{ color: 'var(--on-surface-variant)' }}>
                      {t.sold} / {t.capacity} sold ({t.fill_pct}%) ·{' '}
                      <strong style={{ color: 'var(--primary)' }}>
                        {formatCurrency(t.revenue, currency || event?.currency)}
                      </strong>
                    </span>
                  </div>
                  <div style={{ height: '8px', borderRadius: '999px', background: 'var(--surface)', overflow: 'hidden' }}>
                    <div
                      style={{
                        width: `${Math.min(100, t.fill_pct)}%`,
                        height: '100%',
                        background: 'var(--primary)',
                        borderRadius: '999px',
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card variant="elevated" padding="md">
          <h3 style={{ fontSize: 'var(--text-lg)', fontWeight: 700, margin: '0 0 1rem', display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}>
            <Award size={17} color="var(--primary)" aria-hidden="true" /> Photographer Leaderboard
          </h3>

          {photographer_leaderboard.length === 0 ? (
            <div style={{ padding: '1.5rem 0', textAlign: 'center', color: 'var(--on-surface-muted)', fontSize: 'var(--text-sm)' }}>
              <Camera size={24} style={{ opacity: 0.4, marginBottom: '0.5rem' }} />
              <div>No event photos uploaded yet.</div>
            </div>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--border-subtle)', color: 'var(--on-surface-muted)', textAlign: 'left' }}>
                    <th style={{ padding: '0.5rem 0.4rem' }}>Photographer</th>
                    <th style={{ padding: '0.5rem 0.4rem', textAlign: 'right' }}>Photos</th>
                    <th style={{ padding: '0.5rem 0.4rem', textAlign: 'right' }}>Faces</th>
                    <th style={{ padding: '0.5rem 0.4rem', textAlign: 'right' }}>Guests Matched</th>
                  </tr>
                </thead>
                <tbody>
                  {photographer_leaderboard.map((p, idx) => (
                    <tr key={p.id} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                      <td style={{ padding: '0.65rem 0.4rem' }}>
                        <div style={{ fontWeight: 700, color: 'var(--on-surface)' }}>
                          #{idx + 1} {p.full_name}
                        </div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--on-surface-muted)' }}>{p.email}</div>
                      </td>
                      <td style={{ padding: '0.65rem 0.4rem', textAlign: 'right', fontWeight: 700 }}>
                        {p.photos_uploaded}
                      </td>
                      <td style={{ padding: '0.65rem 0.4rem', textAlign: 'right' }}>
                        {p.faces_detected}
                      </td>
                      <td style={{ padding: '0.65rem 0.4rem', textAlign: 'right', fontWeight: 700, color: 'var(--primary)' }}>
                        {p.attendees_matched}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
};

export default AnalyticsTab;
