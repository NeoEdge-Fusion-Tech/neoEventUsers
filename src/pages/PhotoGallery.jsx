import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useSearchParams, Link } from 'react-router-dom';
import {
  Download,
  Camera,
  User,
  Globe,
  Check,
  ChevronLeft,
  ChevronRight,
  Image as ImageIcon,
  RefreshCw,
  AlertCircle,
  ArrowLeft,
  Calendar,
  MapPin,
  Sparkles,
  LayoutGrid,
  Columns3,
  X,
  Share2,
} from 'lucide-react';
import api from '../api/axios';
import { formatDateRange } from '../utils/dateUtils';
import { Badge, Button, Tabs, Modal, Skeleton, EmptyState, useToast } from '../components/ui';
import ShareCardModal from '../components/ShareCardModal';
import './PhotoGallery.css';

const PhotoGallery = () => {
  const { eventId: routeEventId } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const toast = useToast();

  const eventId = routeEventId || searchParams.get('event_id') || '';
  const initialCategory = searchParams.get('category') === 'public' ? 'public' : 'personal';

  const [activeCategory, setActiveCategory] = useState(initialCategory);
  const [layoutMode, setLayoutMode] = useState('masonry'); // 'masonry' | 'grid'
  const [eventInfo, setEventInfo] = useState(null);
  const [photos, setPhotos] = useState([]);
  const [loading, setLoading] = useState(Boolean(eventId));
  const [error, setError] = useState('');
  const [selectedIds, setSelectedIds] = useState([]);
  const [downloading, setDownloading] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState(null);
  const [sharePhoto, setSharePhoto] = useState(null);

  useEffect(() => {
    if (!eventId) return;
    let active = true;
    api
      .get(`/events/${eventId}/`)
      .then((res) => {
        if (active) setEventInfo(res.data || null);
      })
      .catch(() => {
        if (active) setEventInfo(null);
      });
    return () => {
      active = false;
    };
  }, [eventId]);

  const fetchPhotos = useCallback(async () => {
    if (!eventId) {
      setPhotos([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError('');
    setSelectedIds([]);
    try {
      const res = await api.get('/photos/gallery/', {
        params: { event_id: eventId, category: activeCategory },
      });
      const list = res.data?.results || res.data || [];
      setPhotos(Array.isArray(list) ? list : []);
    } catch (err) {
      console.error('Failed to load gallery', err);
      setPhotos([]);
      setError('Could not load photos for this event. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [eventId, activeCategory]);

  useEffect(() => {
    fetchPhotos();
  }, [fetchPhotos]);

  // Keyboard navigation in lightbox
  useEffect(() => {
    if (lightboxIndex === null) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'ArrowRight') {
        setLightboxIndex((i) => (i === null ? null : Math.min(photos.length - 1, i + 1)));
      } else if (e.key === 'ArrowLeft') {
        setLightboxIndex((i) => (i === null ? null : Math.max(0, i - 1)));
      } else if (e.key === 'Escape') {
        setLightboxIndex(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightboxIndex, photos.length]);

  const handleCategoryChange = (nextCategory) => {
    setActiveCategory(nextCategory);
    const nextParams = new URLSearchParams(searchParams);
    nextParams.set('category', nextCategory);
    setSearchParams(nextParams, { replace: true });
  };

  const toggleSelect = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleToggleSelectAll = () => {
    if (selectedIds.length === photos.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(photos.map((p) => p.id));
    }
  };

  const handleDownloadZip = async (idsToDownload = null) => {
    if (!eventId) return;
    setDownloading(true);
    try {
      const params = idsToDownload?.length ? { photo_ids: idsToDownload.join(',') } : {};
      const res = await api.get(`/photos/events/${eventId}/download-personal-zip/`, {
        params,
        responseType: 'blob',
      });
      const blobUrl = window.URL.createObjectURL(new Blob([res.data], { type: 'application/zip' }));
      const link = document.createElement('a');
      link.href = blobUrl;
      const safeTitle = (eventInfo?.title || eventId).toLowerCase().replace(/[^a-z0-9]+/g, '_');
      link.setAttribute('download', `neoevents_${safeTitle}_gallery.zip`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(blobUrl);
      toast.success('Gallery ZIP download started.');
    } catch (err) {
      toast.error(err.response?.data?.detail || 'No downloadable photos found for your selection.');
    } finally {
      setDownloading(false);
    }
  };

  const getPhotoUrl = (photo) =>
    photo.raw_media_file_url ||
    photo.media_file_url ||
    photo.thumbnail_url ||
    photo.media_file ||
    photo.raw_media_file ||
    '';

  const activePhoto = lightboxIndex !== null ? photos[lightboxIndex] : null;
  const heroBackdrop = eventInfo?.banner_image || (photos[0] ? getPhotoUrl(photos[0]) : '');

  const tabs = [
    { key: 'personal', label: 'Personal Folder', icon: <User size={16} aria-hidden="true" /> },
    { key: 'public', label: 'Public Gallery', icon: <Globe size={16} aria-hidden="true" /> },
  ];

  return (
    <div className="gallery-page">
      <section className="gallery-hero">
        {heroBackdrop && (
          <img src={heroBackdrop} alt="" aria-hidden="true" className="gallery-hero__backdrop" />
        )}
        <div className="gallery-hero__inner">
          <Link to="/tickets" className="gallery-back-link">
            <ArrowLeft size={14} aria-hidden="true" /> Back to My Memories
          </Link>

          <header className="gallery-header">
            <div>
              <Badge variant="primary" size="sm">
                {activeCategory === 'personal' ? 'AI-Curated Personal Vault' : 'Public Event Highlights'}
              </Badge>
              <h1 className="gallery-header__title">
                {eventInfo?.title ? (
                  <>
                    {eventInfo.title} <span className="gallery-header__accent">Gallery</span>
                  </>
                ) : (
                  <>
                    Event <span className="gallery-header__accent">Gallery</span>
                  </>
                )}
              </h1>
              {eventInfo && (
                <div className="gallery-header__meta">
                  {eventInfo.start_date && (
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
                      <Calendar size={14} color="var(--primary)" aria-hidden="true" />
                      {formatDateRange(eventInfo.start_date, eventInfo.end_date)}
                    </span>
                  )}
                  {eventInfo.venue_name && (
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
                      <MapPin size={14} color="var(--primary)" aria-hidden="true" />
                      {eventInfo.venue_name}
                    </span>
                  )}
                </div>
              )}
              <p className="gallery-header__subtitle">
                {activeCategory === 'personal'
                  ? 'Every moment you appeared in, automatically matched via AI facial recognition.'
                  : 'Curated event highlights shared by the organizer and event photographers.'}
              </p>
            </div>

            {eventId && photos.length > 0 && (
              <div className="gallery-header__actions">
                <Button
                  variant="primary"
                  loading={downloading}
                  leftIcon={<Download size={16} />}
                  onClick={() => handleDownloadZip(null)}
                >
                  Download All ({photos.length})
                </Button>
              </div>
            )}
          </header>
        </div>
      </section>

      {!eventId ? (
        <EmptyState
          icon={<ImageIcon size={26} />}
          title="Select an event to view photos"
          description="Open an event from your Tickets dashboard or click the link in your gallery-ready email."
          action={
            <Link to="/tickets" style={{ textDecoration: 'none' }}>
              <Button variant="primary">Go to My Memories</Button>
            </Link>
          }
        />
      ) : (
        <>
          <div className="gallery-toolbar">
            <Tabs
              tabs={tabs}
              activeKey={activeCategory}
              onChange={handleCategoryChange}
              ariaLabel="Gallery category"
            />
            {!loading && photos.length > 0 && (
              <div className="gallery-toolbar__right">
                <span className="home-result-count">
                  {photos.length} {photos.length === 1 ? 'photo' : 'photos'}
                </span>
                <Button variant="ghost" size="sm" onClick={handleToggleSelectAll}>
                  {selectedIds.length === photos.length ? 'Deselect All' : 'Select All'}
                </Button>
                <div className="gallery-layout-toggle" role="group" aria-label="Layout view">
                  <button
                    type="button"
                    className={`gallery-layout-toggle__btn ${
                      layoutMode === 'masonry' ? 'gallery-layout-toggle__btn--active' : ''
                    }`.trim()}
                    onClick={() => setLayoutMode('masonry')}
                    aria-pressed={layoutMode === 'masonry'}
                  >
                    <Columns3 size={14} aria-hidden="true" /> Masonry
                  </button>
                  <button
                    type="button"
                    className={`gallery-layout-toggle__btn ${
                      layoutMode === 'grid' ? 'gallery-layout-toggle__btn--active' : ''
                    }`.trim()}
                    onClick={() => setLayoutMode('grid')}
                    aria-pressed={layoutMode === 'grid'}
                  >
                    <LayoutGrid size={14} aria-hidden="true" /> Grid
                  </button>
                </div>
              </div>
            )}
          </div>

          {loading ? (
            <div className="gallery-grid" aria-label="Loading gallery">
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <Skeleton key={n} height="220px" borderRadius="14px" />
              ))}
            </div>
          ) : error ? (
            <EmptyState
              icon={<AlertCircle size={26} />}
              title="Couldn't load gallery"
              description={error}
              action={
                <Button variant="primary" leftIcon={<RefreshCw size={16} />} onClick={fetchPhotos}>
                  Retry
                </Button>
              }
            />
          ) : photos.length === 0 ? (
            <EmptyState
              icon={<Camera size={26} />}
              title={
                activeCategory === 'personal'
                  ? 'No matched photos yet'
                  : 'Public gallery is empty or disabled'
              }
              description={
                activeCategory === 'personal'
                  ? 'Once event photographers upload photos and AI matching finishes, your personal folder will appear here.'
                  : 'The organizer has not published public photos for this event yet.'
              }
            />
          ) : (
            <div className={layoutMode === 'masonry' ? 'gallery-masonry' : 'gallery-grid'}>
              {photos.map((photo, idx) => {
                const isSelected = selectedIds.includes(photo.id);
                const imgUrl = getPhotoUrl(photo);
                return (
                  <article
                    key={photo.id}
                    className={`gallery-card ${isSelected ? 'gallery-card--selected' : ''}`.trim()}
                  >
                    <button
                      type="button"
                      className={`gallery-card__select ${
                        isSelected ? 'gallery-card__select--active' : ''
                      }`.trim()}
                      onClick={() => toggleSelect(photo.id)}
                      aria-label={isSelected ? 'Deselect photo' : 'Select photo'}
                      aria-pressed={isSelected}
                    >
                      {isSelected && <Check size={15} strokeWidth={3} />}
                    </button>

                    {activeCategory === 'personal' && (
                      <span className="gallery-card__ai-tag">
                        <Sparkles size={11} aria-hidden="true" /> AI Match
                      </span>
                    )}

                    <button
                      type="button"
                      className="gallery-card__trigger"
                      onClick={() => setLightboxIndex(idx)}
                      aria-label={`View photo ${idx + 1}`}
                    >
                      <img
                        src={imgUrl}
                        alt={photo.caption || `Event photo ${idx + 1}`}
                        loading="lazy"
                        decoding="async"
                        className="gallery-card__img"
                      />
                    </button>

                    <div className="gallery-card__bar">
                      <span>{photo.uploader_full_name || photo.uploader_name || photo.uploader?.username || 'Photographer'}</span>
                      <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.2rem' }}>
                        <button
                          type="button"
                          className="ui-btn ui-btn--ghost ui-btn--sm"
                          onClick={() => setSharePhoto(photo)}
                          aria-label={`Create share card for photo ${idx + 1}`}
                          title="Create branded share card"
                        >
                          <Share2 size={14} />
                        </button>
                        <button
                          type="button"
                          className="ui-btn ui-btn--ghost ui-btn--sm"
                          onClick={() => handleDownloadZip([photo.id])}
                          aria-label={`Download photo ${idx + 1}`}
                        >
                          <Download size={15} />
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </>
      )}

      {selectedIds.length > 0 && (
        <div className="gallery-selection-dock" role="region" aria-label="Selected photos actions">
          <span className="gallery-selection-dock__count">
            {selectedIds.length} selected
          </span>
          <Button
            variant="primary"
            size="sm"
            loading={downloading}
            leftIcon={<Download size={15} />}
            onClick={() => handleDownloadZip(selectedIds)}
          >
            Download ZIP
          </Button>
          <Button
            variant="ghost"
            size="sm"
            leftIcon={<X size={14} />}
            onClick={() => setSelectedIds([])}
          >
            Clear
          </Button>
        </div>
      )}

      <Modal
        open={activePhoto !== null}
        onClose={() => setLightboxIndex(null)}
        title={activePhoto?.caption || `Photo ${(lightboxIndex ?? 0) + 1} of ${photos.length}`}
        description={
          activePhoto
            ? `Captured by ${
                activePhoto.uploader_full_name || activePhoto.uploader_name || 'Event Photographer'
              } · Use ← / → arrow keys to browse`
            : undefined
        }
        size="lg"
        footer={
          activePhoto && (
            <div className="gallery-lightbox__nav">
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={lightboxIndex <= 0}
                  leftIcon={<ChevronLeft size={16} />}
                  onClick={() => setLightboxIndex((i) => Math.max(0, i - 1))}
                >
                  Prev
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={lightboxIndex >= photos.length - 1}
                  rightIcon={<ChevronRight size={16} />}
                  onClick={() => setLightboxIndex((i) => Math.min(photos.length - 1, i + 1))}
                >
                  Next
                </Button>
              </div>
              <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                <Button
                  variant="secondary"
                  size="sm"
                  leftIcon={<Share2 size={15} />}
                  onClick={() => setSharePhoto(activePhoto)}
                >
                  Share Card
                </Button>
                <Button
                  variant="primary"
                  size="sm"
                  loading={downloading}
                  leftIcon={<Download size={15} />}
                  onClick={() => handleDownloadZip([activePhoto.id])}
                >
                  Download Original
                </Button>
              </div>
            </div>
          )
        }
      >
        {activePhoto && (
          <img
            src={getPhotoUrl(activePhoto)}
            alt={activePhoto.caption || 'Event photo preview'}
            className="gallery-lightbox__img"
          />
        )}
      </Modal>

      <ShareCardModal
        open={Boolean(sharePhoto)}
        onClose={() => setSharePhoto(null)}
        photoUrl={sharePhoto ? getPhotoUrl(sharePhoto) : ''}
        eventTitle={eventInfo?.title || 'NeoEvent'}
        eventDate={eventInfo?.start_date ? formatDateRange(eventInfo.start_date, eventInfo.end_date) : ''}
        venueName={eventInfo?.venue_name || ''}
        photographerName={
          sharePhoto?.uploader_full_name || sharePhoto?.uploader_name || sharePhoto?.uploader?.username || ''
        }
      />
    </div>
  );
};

export default PhotoGallery;
