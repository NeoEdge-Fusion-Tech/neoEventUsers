import React, { useState, useEffect, useMemo } from 'react';
import {
  Ticket,
  Calendar,
  MapPin,
  ArrowRight,
  ShieldCheck,
  Sparkles,
  Camera,
  Download,
  Fingerprint,
  Images,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import api from '../api';
import { formatDateRange } from '../utils/dateUtils';
import { Button, Badge, Card, Tabs, Skeleton, EmptyState, useToast } from '../components/ui';
import './MyTickets.css';

const BIOMETRIC_BADGE = {
  READY: { label: 'Active', variant: 'success' },
  PROCESSING: { label: 'Processing', variant: 'warning' },
  NO_FACE: { label: 'Needs Clearer Selfie', variant: 'danger' },
  FAILED: { label: 'Retry Needed', variant: 'danger' },
  NOT_SET: { label: 'Not Set', variant: 'neutral' },
};

const MyTickets = () => {
  const [upcomingRegistrations, setUpcomingRegistrations] = useState([]);
  const [pastRegistrations, setPastRegistrations] = useState([]);
  const [albums, setAlbums] = useState([]);
  const [activeTab, setActiveTab] = useState('memories');
  const [photoCount, setPhotoCount] = useState(0);
  const [biometricStatus, setBiometricStatus] = useState('NOT_SET');
  const [downloadingEventId, setDownloadingEventId] = useState(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  const toast = useToast();

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [upcomingRes, pastRes, countRes, albumsRes, profileRes] = await Promise.all([
          api.get('/attendee/events/upcoming/').catch(() => ({ data: { results: [] } })),
          api.get('/attendee/events/history/').catch(() => ({ data: { results: [] } })),
          api.get('/photos/stats/count/').catch(() => ({ data: { count: 0 } })),
          api.get('/photos/my-albums/').catch(() => ({ data: [] })),
          api.get('/profile/').catch(() => ({ data: null })),
        ]);

        const upcoming = upcomingRes.data.results || upcomingRes.data || [];
        const past = pastRes.data.results || pastRes.data || [];
        const albumList = Array.isArray(albumsRes.data) ? albumsRes.data : [];

        setUpcomingRegistrations(upcoming);
        setPastRegistrations(past);
        setAlbums(albumList);
        setPhotoCount(countRes.data.count || 0);
        if (profileRes.data?.biometric_status) {
          setBiometricStatus(profileRes.data.biometric_status);
        }

        // Default to Memories when user has matched photos; otherwise Upcoming or Past
        if (albumList.length > 0) {
          setActiveTab('memories');
        } else if (upcoming.length > 0) {
          setActiveTab('upcoming');
        } else if (past.length > 0) {
          setActiveTab('past');
        } else {
          setActiveTab('upcoming');
        }
      } catch (err) {
        console.error('Failed to fetch data', err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const albumCountByEvent = useMemo(() => {
    const map = {};
    albums.forEach((a) => {
      map[a.event_id] = a.photo_count;
    });
    return map;
  }, [albums]);

  const handleDownloadAlbumZip = async (eventId, eventTitle) => {
    setDownloadingEventId(eventId);
    try {
      const res = await api.get(`/photos/events/${eventId}/download-personal-zip/`, {
        responseType: 'blob',
      });
      const blobUrl = window.URL.createObjectURL(new Blob([res.data], { type: 'application/zip' }));
      const link = document.createElement('a');
      link.href = blobUrl;
      const safeTitle = (eventTitle || eventId).toLowerCase().replace(/[^a-z0-9]+/g, '_');
      link.setAttribute('download', `neoevents_${safeTitle}_photos.zip`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(blobUrl);
      toast.success('Album ZIP download started.');
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Could not download album ZIP.');
    } finally {
      setDownloadingEventId(null);
    }
  };

  const visibleRegistrations =
    activeTab === 'upcoming' ? upcomingRegistrations : pastRegistrations;

  const tabs = [
    { key: 'memories', label: 'My Memories', count: albums.length },
    { key: 'upcoming', label: 'Upcoming', count: upcomingRegistrations.length },
    { key: 'past', label: 'Past', count: pastRegistrations.length },
  ];

  const bioMeta = BIOMETRIC_BADGE[biometricStatus] || BIOMETRIC_BADGE.NOT_SET;

  return (
    <div className="responsive-page-pad">
      <header
        className="responsive-row"
        style={{
          marginBottom: '2rem',
          justifyContent: 'space-between',
          alignItems: 'flex-end',
          gap: '1.25rem',
          flexWrap: 'wrap',
        }}
      >
        <div>
          <Badge variant="primary" size="sm">
            Attendee Hub
          </Badge>
          <h1 style={{ fontSize: 'var(--text-2xl)', marginTop: '0.5rem', marginBottom: '0.25rem' }}>
            My <span style={{ color: 'var(--primary)' }}>Passes &amp; Memories</span>
          </h1>
          <p style={{ color: 'var(--on-surface-variant)', fontSize: 'var(--text-base)' }}>
            Your event tickets, check-in passes, and AI-curated photo albums organized by event.
          </p>
        </div>

        <div className="attendee-hero-stats">
          <div className="attendee-stat-tile attendee-stat-tile--accent">
            <span className="attendee-stat-tile__label">AI Photos of Me</span>
            <span className="attendee-stat-tile__value" style={{ color: 'var(--primary)' }}>
              {photoCount}
            </span>
          </div>
          <div className="attendee-stat-tile">
            <span className="attendee-stat-tile__label">Memory Albums</span>
            <span className="attendee-stat-tile__value">{albums.length}</span>
          </div>
          <div className="attendee-stat-tile">
            <span className="attendee-stat-tile__label">Event Passes</span>
            <span className="attendee-stat-tile__value">
              {upcomingRegistrations.length + pastRegistrations.length}
            </span>
          </div>
        </div>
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
              {activeTab === 'memories' ? 'Photo Memories by Event' : 'Event Passes'}
            </h2>
            <Tabs
              tabs={tabs}
              activeKey={activeTab}
              onChange={setActiveTab}
              ariaLabel="Filter attendee hub"
            />
          </div>

          {loading ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {[1, 2].map((n) => (
                <Skeleton key={n} height="190px" borderRadius="14px" />
              ))}
            </div>
          ) : activeTab === 'memories' ? (
            albums.length === 0 ? (
              <EmptyState
                icon={<Images size={26} />}
                title="Your Personal Photo Vault is Ready"
                description="Once you upload a reference selfie in Identity Settings and enable AI Photo Matching on an event, your matched event albums will automatically appear here."
                action={
                  <Button variant="primary" onClick={() => navigate('/settings')}>
                    Open Biometric Vault
                  </Button>
                }
              />
            ) : (
              <div className="attendee-albums-grid">
                {albums.map((album) => {
                  const previews = album.preview_photos || [];
                  const displayTiles = previews.slice(0, 3);
                  const collageClass =
                    displayTiles.length >= 3
                      ? 'memory-collage--3'
                      : displayTiles.length === 2
                      ? 'memory-collage--2'
                      : 'memory-collage--1';
                  const remainingCount = Math.max(0, album.photo_count - 3);
                  const openGallery = () =>
                    navigate(`/events/${album.event_id}/gallery?category=personal`);

                  return (
                    <article key={album.event_id} className="memory-album-card">
                      <button
                        type="button"
                        onClick={openGallery}
                        className={`memory-collage ${collageClass}`}
                        aria-label={`Open ${album.event_title} personal gallery`}
                      >
                        <span className="memory-collage__pill">
                          <Sparkles size={12} aria-hidden="true" />
                          {album.photo_count} {album.photo_count === 1 ? 'Photo' : 'Photos'}
                        </span>
                        {displayTiles.map((p, idx) => (
                          <div key={p.id} className="memory-collage__tile">
                            <img
                              src={p.url}
                              alt={`${album.event_title} preview ${idx + 1}`}
                              loading="lazy"
                              decoding="async"
                              className="memory-collage__img"
                            />
                            {idx === 2 && remainingCount > 0 && (
                              <div className="memory-collage__more">+{remainingCount} more</div>
                            )}
                          </div>
                        ))}
                      </button>

                      <div className="memory-album-card__body">
                        <h3 className="memory-album-card__title">{album.event_title}</h3>
                        <div className="memory-album-card__meta">
                          {album.event_start_date && (
                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
                              <Calendar size={13} color="var(--primary)" aria-hidden="true" />
                              {formatDateRange(album.event_start_date, album.event_end_date)}
                            </span>
                          )}
                          {album.venue_name && (
                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
                              <MapPin size={13} color="var(--primary)" aria-hidden="true" />
                              {album.venue_name}
                            </span>
                          )}
                        </div>

                        <div className="memory-album-card__actions">
                          <Button
                            variant="primary"
                            size="sm"
                            rightIcon={<ArrowRight size={14} />}
                            onClick={openGallery}
                            style={{ flex: 1 }}
                          >
                            View Gallery
                          </Button>
                          <Button
                            variant="secondary"
                            size="sm"
                            loading={downloadingEventId === album.event_id}
                            leftIcon={<Download size={14} />}
                            onClick={() => handleDownloadAlbumZip(album.event_id, album.event_title)}
                            aria-label={`Download all photos from ${album.event_title}`}
                          >
                            ZIP
                          </Button>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )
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
              {visibleRegistrations.map((reg) => {
                const matchedForEvent = albumCountByEvent[reg.event_id] || 0;
                return (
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
                            display: 'flex',
                            alignItems: 'center',
                            gap: '0.6rem',
                            flexWrap: 'wrap',
                            marginBottom: '0.35rem',
                          }}
                        >
                          <span
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '0.35rem',
                              fontSize: 'var(--text-xs)',
                              fontWeight: 'var(--fw-semibold)',
                              color: 'var(--primary)',
                              textTransform: 'uppercase',
                              letterSpacing: '0.06em',
                            }}
                          >
                            <ShieldCheck size={14} aria-hidden="true" />
                            <span>Verified Entry</span>
                          </span>
                          {matchedForEvent > 0 && (
                            <Badge variant="success" size="sm">
                              {matchedForEvent} AI {matchedForEvent === 1 ? 'Photo' : 'Photos'} Ready
                            </Badge>
                          )}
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

                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', flexShrink: 0 }}>
                        <Button
                          variant="primary"
                          size="md"
                          rightIcon={<ArrowRight size={15} aria-hidden="true" />}
                          onClick={() => navigate(`/event-console/${reg.id}`)}
                        >
                          Open Hub
                        </Button>
                        {matchedForEvent > 0 && (
                          <Button
                            variant="secondary"
                            size="sm"
                            leftIcon={<Camera size={14} aria-hidden="true" />}
                            onClick={() => navigate(`/events/${reg.event_id}/gallery?category=personal`)}
                          >
                            View Photos
                          </Button>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        <aside style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          <Card variant="elevated" padding="md">
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: '0.9rem',
              }}
            >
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
                }}
                aria-hidden="true"
              >
                <Fingerprint size={20} />
              </div>
              <Badge variant={bioMeta.variant} size="sm">
                {bioMeta.label}
              </Badge>
            </div>
            <h3 style={{ fontSize: 'var(--text-lg)', fontWeight: 'var(--fw-semibold)', marginBottom: '0.4rem' }}>
              Biometric Vault
            </h3>
            <p
              style={{
                color: 'var(--on-surface-variant)',
                fontSize: 'var(--text-sm)',
                marginBottom: '1.15rem',
                lineHeight: 1.55,
              }}
            >
              {biometricStatus === 'READY'
                ? 'Your face profile is active — new event photos matching you are automatically organized into albums.'
                : 'Upload a clear front-facing selfie so our AI can automatically find and organize your event photos.'}
            </p>
            <Button
              variant="primary"
              fullWidth
              rightIcon={<ArrowRight size={15} aria-hidden="true" />}
              onClick={() => navigate('/settings')}
            >
              {biometricStatus === 'READY' ? 'Manage Biometrics' : 'Set Up Biometrics'}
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
                  Memory Albums
                </span>
                <span style={{ fontWeight: 'var(--fw-bold)', fontSize: 'var(--text-lg)' }}>
                  {albums.length}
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
