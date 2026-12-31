import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useParams, useSearchParams, useNavigate } from 'react-router-dom';
import {
  Play,
  Pause,
  Maximize2,
  Minimize2,
  LayoutGrid,
  Sparkles,
  Camera,
  MapPin,
  X,
  Tv,
  AlertCircle,
  Loader2,
} from 'lucide-react';
import api from '../api/axios';
import './LivePhotoWall.css';

const POLL_INTERVAL_MS = 8000;
const SLIDE_INTERVAL_MS = 6500;

const LivePhotoWall = () => {
  const { eventId } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const token = searchParams.get('token') || searchParams.get('invite') || '';

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [viewMode, setViewMode] = useState('spotlight'); // 'spotlight' | 'mosaic'
  const [playing, setPlaying] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const [newPhotoIds, setNewPhotoIds] = useState(new Set());

  const knownIdsRef = useRef(null);

  const fetchWall = useCallback(async () => {
    try {
      const params = token ? { token } : {};
      const res = await api.get(`/photos/events/${eventId}/live-wall/`, { params });
      const payload = res.data;
      const incomingPhotos = Array.isArray(payload?.photos) ? payload.photos : [];

      if (knownIdsRef.current === null) {
        knownIdsRef.current = new Set(incomingPhotos.map((p) => p.id));
      } else {
        const freshlyAdded = incomingPhotos.filter((p) => !knownIdsRef.current.has(p.id));
        if (freshlyAdded.length > 0) {
          freshlyAdded.forEach((p) => knownIdsRef.current.add(p.id));
          setNewPhotoIds((prev) => {
            const next = new Set(prev);
            freshlyAdded.forEach((p) => next.add(p.id));
            return next;
          });
          // Jump spotlight to the newest incoming shot!
          setActiveIndex(0);
        }
      }

      setData(payload);
      setError('');
    } catch (err) {
      console.error('Failed to load live wall', err);
      setError(
        err.response?.status === 404
          ? 'Live Photo Wall is unavailable or requires a valid private event token.'
          : 'Could not connect to Live Photo Wall feed.'
      );
    } finally {
      setLoading(false);
    }
  }, [eventId, token]);

  useEffect(() => {
    fetchWall();
    const poll = setInterval(fetchWall, POLL_INTERVAL_MS);
    return () => clearInterval(poll);
  }, [fetchWall]);

  const photos = data?.photos || [];

  // Auto-advance spotlight slideshow
  useEffect(() => {
    if (!playing || viewMode !== 'spotlight' || photos.length <= 1) return undefined;
    const timer = setInterval(() => {
      setActiveIndex((idx) => (idx + 1) % photos.length);
    }, SLIDE_INTERVAL_MS);
    return () => clearInterval(timer);
  }, [playing, viewMode, photos.length]);

  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch (err) {
      console.error('Fullscreen toggle failed', err);
    }
  };

  if (loading) {
    return (
      <div className="live-wall" style={{ alignItems: 'center', justifyContent: 'center', gap: '1rem' }}>
        <Loader2 className="animate-spin" size={44} color="#FFB173" />
        <p style={{ color: '#94a3b8', fontWeight: 600 }}>Connecting to Live Event Photo Wall...</p>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="live-wall" style={{ alignItems: 'center', justifyContent: 'center', padding: '2rem', textAlign: 'center', gap: '1rem' }}>
        <AlertCircle size={44} color="#f87171" />
        <h2 style={{ margin: 0 }}>{error || 'Live Photo Wall unavailable'}</h2>
        <button type="button" className="live-wall__ctrl-btn" onClick={() => navigate(-1)}>
          <X size={16} /> Go Back
        </button>
      </div>
    );
  }

  const eventInfo = data.event || {};
  const stats = data.stats || {};
  const safeIndex = photos.length > 0 ? activeIndex % photos.length : 0;
  const activePhoto = photos[safeIndex] || null;
  const backdropUrl = activePhoto?.url || eventInfo.banner_image || '';

  return (
    <div className="live-wall">
      {backdropUrl && (
        <img src={backdropUrl} alt="" aria-hidden="true" className="live-wall__backdrop" />
      )}

      <header className="live-wall__topbar">
        <div className="live-wall__brand">
          <span className="live-wall__live-pill">
            <span className="live-wall__live-dot" /> LIVE WALL
          </span>
          <div style={{ minWidth: 0 }}>
            <h1 className="live-wall__title">{eventInfo.title}</h1>
            <div className="live-wall__sub">
              {eventInfo.venue_name && (
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
                  <MapPin size={13} color="#FFB173" /> {eventInfo.venue_name}
                </span>
              )}
              <span>{stats.total_photos || 0} Live Photos</span>
              <span>{stats.total_faces_detected || 0} Faces AI-Indexed</span>
            </div>
          </div>
        </div>

        <div className="live-wall__controls">
          <button
            type="button"
            className={`live-wall__ctrl-btn ${viewMode === 'spotlight' ? 'live-wall__ctrl-btn--active' : ''}`}
            onClick={() => setViewMode('spotlight')}
          >
            <Tv size={15} /> Spotlight
          </button>
          <button
            type="button"
            className={`live-wall__ctrl-btn ${viewMode === 'mosaic' ? 'live-wall__ctrl-btn--active' : ''}`}
            onClick={() => setViewMode('mosaic')}
          >
            <LayoutGrid size={15} /> Mosaic
          </button>
          {viewMode === 'spotlight' && (
            <button
              type="button"
              className="live-wall__ctrl-btn"
              onClick={() => setPlaying((p) => !p)}
              aria-label={playing ? 'Pause slideshow' : 'Play slideshow'}
            >
              {playing ? <Pause size={15} /> : <Play size={15} />}
              {playing ? 'Pause' : 'Play'}
            </button>
          )}
          <button
            type="button"
            className="live-wall__ctrl-btn"
            onClick={toggleFullscreen}
            aria-label="Toggle fullscreen"
          >
            {isFullscreen ? <Minimize2 size={15} /> : <Maximize2 size={15} />}
            {isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}
          </button>
          <button
            type="button"
            className="live-wall__ctrl-btn"
            onClick={() => navigate(-1)}
            aria-label="Exit Live Wall"
          >
            <X size={15} /> Exit
          </button>
        </div>
      </header>

      <div className="live-wall__body">
        <main className="live-wall__stage">
          {photos.length === 0 ? (
            <div className="live-wall__spotlight" style={{ flexDirection: 'column', gap: '1rem', padding: '2rem', textAlign: 'center' }}>
              <Camera size={56} color="#FFB173" style={{ opacity: 0.6 }} />
              <h2 style={{ margin: 0, fontSize: '1.5rem' }}>Waiting for Live Event Photos...</h2>
              <p style={{ color: '#94a3b8', maxWidth: '420px', margin: 0 }}>
                As soon as photographers upload shots, they will appear here automatically in real time.
              </p>
            </div>
          ) : viewMode === 'spotlight' && activePhoto ? (
            <>
              <div className="live-wall__spotlight">
                <img
                  key={activePhoto.id}
                  src={activePhoto.url}
                  alt={activePhoto.caption || 'Live event photo'}
                  className="live-wall__spotlight-img"
                />
                {newPhotoIds.has(activePhoto.id) && (
                  <span className="live-wall__new-badge">Just Uploaded</span>
                )}
                <div className="live-wall__credit">
                  <Camera size={14} color="#FFB173" />
                  <span>
                    Captured by <strong>{activePhoto.uploader_name}</strong>
                  </span>
                </div>
              </div>

              <div className="live-wall__filmstrip" aria-label="Recent event photos">
                {photos.map((photo, idx) => (
                  <button
                    key={photo.id}
                    type="button"
                    className={`live-wall__thumb ${idx === safeIndex ? 'live-wall__thumb--active' : ''}`}
                    onClick={() => {
                      setActiveIndex(idx);
                      setPlaying(false);
                    }}
                    aria-label={`Show photo ${idx + 1}`}
                  >
                    <img src={photo.url} alt="" loading="lazy" />
                  </button>
                ))}
              </div>
            </>
          ) : (
            <div className="live-wall__mosaic">
              {photos.map((photo, idx) => (
                <button
                  key={photo.id}
                  type="button"
                  className="live-wall__mosaic-card"
                  onClick={() => {
                    setActiveIndex(idx);
                    setViewMode('spotlight');
                  }}
                >
                  <img src={photo.url} alt={photo.caption || `Event photo ${idx + 1}`} loading="lazy" />
                  {newPhotoIds.has(photo.id) && (
                    <span className="live-wall__new-badge" style={{ top: '0.5rem', left: '0.5rem', fontSize: '0.65rem' }}>
                      NEW
                    </span>
                  )}
                </button>
              ))}
            </div>
          )}
        </main>

        <aside className="live-wall__kiosk" aria-label="Venue QR Kiosk">
          <div style={{ textAlign: 'center' }}>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', color: '#FFB173', fontSize: '0.78rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '0.4rem' }}>
              <Sparkles size={14} /> Instant AI Photo Delivery
            </div>
            <h2 style={{ fontSize: '1.35rem', fontWeight: 900, margin: '0 0 0.35rem', lineHeight: 1.2 }}>
              Get Your Photos Live!
            </h2>
            <p style={{ fontSize: '0.82rem', color: '#94a3b8', margin: 0 }}>
              Scan with your phone camera to unlock every shot you appear in.
            </p>
          </div>

          {eventInfo.qr_code_data_uri && (
            <div className="live-wall__qr-frame">
              <img src={eventInfo.qr_code_data_uri} alt="Scan to get your event photos" />
            </div>
          )}

          <div className="live-wall__steps">
            <div className="live-wall__step">
              <span className="live-wall__step-num">1</span>
              <span>Scan the QR code above</span>
            </div>
            <div className="live-wall__step">
              <span className="live-wall__step-num">2</span>
              <span>Register &amp; snap a quick selfie</span>
            </div>
            <div className="live-wall__step">
              <span className="live-wall__step-num">3</span>
              <span>Download your AI-matched gallery</span>
            </div>
          </div>

          <div className="live-wall__stats-row">
            <div className="live-wall__stat-box">
              <div className="live-wall__stat-val">{stats.total_photos || 0}</div>
              <div className="live-wall__stat-lbl">Photos</div>
            </div>
            <div className="live-wall__stat-box">
              <div className="live-wall__stat-val">{stats.matched_attendees_count || 0}</div>
              <div className="live-wall__stat-lbl">Guests Matched</div>
            </div>
          </div>

          <div style={{ textAlign: 'center', fontSize: '0.74rem', color: '#64748b', fontWeight: 700, letterSpacing: '0.06em' }}>
            POWERED BY <span style={{ color: '#FFB173' }}>NEOEVENT</span> AI
          </div>
        </aside>
      </div>
    </div>
  );
};

export default LivePhotoWall;
