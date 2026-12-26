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
} from 'lucide-react';
import api from '../api/axios';
import { Button, Tabs, Modal, Skeleton, EmptyState, useToast } from '../components/ui';
import './PhotoGallery.css';

const PhotoGallery = () => {
  const { eventId: routeEventId } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const toast = useToast();

  const eventId = routeEventId || searchParams.get('event_id') || '';
  const initialCategory = searchParams.get('category') === 'public' ? 'public' : 'personal';

  const [activeCategory, setActiveCategory] = useState(initialCategory);
  const [photos, setPhotos] = useState([]);
  const [loading, setLoading] = useState(Boolean(eventId));
  const [error, setError] = useState('');
  const [selectedIds, setSelectedIds] = useState([]);
  const [downloading, setDownloading] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState(null);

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

  const handleCategoryChange = (nextCategory) => {
    setActiveCategory(nextCategory);
    const nextParams = new URLSearchParams(searchParams);
    nextParams.set('category', nextCategory);
    setSearchParams(nextParams, { replace: true });
  };

  const toggleSelect = (id) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]));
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
      link.setAttribute('download', `neoevents_gallery_${eventId}.zip`);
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
    photo.raw_media_file_url || photo.media_file_url || photo.thumbnail_url || photo.media_file || photo.raw_media_file || '';

  const activePhoto = lightboxIndex !== null ? photos[lightboxIndex] : null;

  const tabs = [
    { key: 'personal', label: 'Personal Folder', icon: <User size={16} aria-hidden="true" /> },
    { key: 'public', label: 'Public Gallery', icon: <Globe size={16} aria-hidden="true" /> },
  ];

  return (
    <div className="gallery-page">
      <header className="gallery-header">
        <div>
          <h1 className="gallery-header__title">
            Event <span className="gallery-header__accent">Gallery</span>
          </h1>
          <p className="gallery-header__subtitle">
            {activeCategory === 'personal'
              ? 'Photos of you, automatically matched via AI facial recognition.'
              : 'Public event highlights shared by the organizer and photographers.'}
          </p>
        </div>

        {eventId && photos.length > 0 && (
          <div className="gallery-header__actions">
            {selectedIds.length > 0 && (
              <Button
                variant="primary"
                loading={downloading}
                leftIcon={<Download size={16} />}
                onClick={() => handleDownloadZip(selectedIds)}
              >
                Download Selected ({selectedIds.length})
              </Button>
            )}
            <Button
              variant="glass"
              loading={downloading}
              leftIcon={<Download size={16} />}
              onClick={() => handleDownloadZip(null)}
            >
              Download All
            </Button>
          </div>
        )}
      </header>

      {!eventId ? (
        <EmptyState
          icon={<ImageIcon size={26} />}
          title="Select an event to view photos"
          description="Open an event from your Tickets dashboard or click the link in your gallery-ready email."
          action={
            <Link to="/tickets" style={{ textDecoration: 'none' }}>
              <Button variant="primary">Go to My Tickets</Button>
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
              <span className="home-result-count">
                {photos.length} {photos.length === 1 ? 'photo' : 'photos'}
              </span>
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
            <div className="gallery-grid">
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
                      <span>{photo.uploader_name || photo.uploader?.username || 'Photographer'}</span>
                      <button
                        type="button"
                        className="ui-btn ui-btn--ghost ui-btn--sm"
                        onClick={() => handleDownloadZip([photo.id])}
                        aria-label={`Download photo ${idx + 1}`}
                      >
                        <Download size={15} />
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </>
      )}

      <Modal
        open={activePhoto !== null}
        onClose={() => setLightboxIndex(null)}
        title={activePhoto?.caption || `Photo ${(lightboxIndex ?? 0) + 1} of ${photos.length}`}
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
    </div>
  );
};

export default PhotoGallery;
