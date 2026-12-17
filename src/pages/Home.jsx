import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Search,
  MapPin,
  Calendar,
  ArrowRight,
  Play,
  Sparkles,
  X,
  RefreshCw,
  AlertCircle,
} from 'lucide-react';
import api from '../api/axios';
import { formatDateRange } from '../utils/dateUtils';
import { formatCurrency } from '../utils/currency';
import { Button, Badge, Tabs, EventCardSkeleton, EmptyState } from '../components/ui';
import './Home.css';

const getRegistrationStatus = (event) => {
  const now = new Date();
  if (event.registration_start && new Date(event.registration_start) > now) return 'Yet to Start';
  if (event.end_date && new Date(event.end_date) < now) return 'Past';
  if (event.registration_deadline && new Date(event.registration_deadline) < now) return 'Past';
  return 'In Progress';
};

const toFilterKey = (status) => status.toUpperCase().replace(/ /g, '_');

const Home = () => {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  const fetchEvents = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await api.get('/events/');
      const data = response.data?.results || response.data;
      setEvents(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error('Failed to fetch events', err);
      setEvents([]);
      setError('Unable to load events right now. Please check your connection and try again.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchEvents();
  }, [fetchEvents]);

  const statusCounts = useMemo(() => {
    const counts = { ALL: events.length, IN_PROGRESS: 0, YET_TO_START: 0, PAST: 0 };
    for (const ev of events) {
      const key = toFilterKey(getRegistrationStatus(ev));
      if (counts[key] !== undefined) counts[key] += 1;
    }
    return counts;
  }, [events]);

  const filteredEvents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return events.filter((ev) => {
      const matchesStatus =
        statusFilter === 'ALL' || toFilterKey(getRegistrationStatus(ev)) === statusFilter;
      if (!matchesStatus) return false;
      if (!q) return true;
      const haystack = [ev.title, ev.venue_name, ev.location, ev.description]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [events, statusFilter, searchQuery]);

  const filterTabs = useMemo(
    () => [
      { key: 'ALL', label: 'All Events', count: statusCounts.ALL },
      { key: 'IN_PROGRESS', label: 'In Progress', count: statusCounts.IN_PROGRESS },
      { key: 'YET_TO_START', label: 'Yet to Start', count: statusCounts.YET_TO_START },
      { key: 'PAST', label: 'Past', count: statusCounts.PAST },
    ],
    [statusCounts]
  );

  const scrollToEvents = () => {
    document.getElementById('events-catalog')?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    scrollToEvents();
  };

  const handleResetFilters = () => {
    setSearchQuery('');
    setStatusFilter('ALL');
  };

  return (
    <div className="home-page">
      {/* Hero Section */}
      <section className="home-hero">
        <div className="home-hero__glow" aria-hidden="true" />
        <div className="home-hero__inner">
          <span className="home-hero__eyebrow">
            <Sparkles size={14} aria-hidden="true" /> Elite Event Discovery
          </span>
          <h1 className="home-hero__title">
            Unveiling <span className="home-hero__title-outline">Artistry</span> in Every{' '}
            <span className="home-hero__title-accent">Moment</span>
          </h1>
          <p className="home-hero__subtitle">
            The definitive ecosystem for secure ticketing, seamless vendor coordination, and
            AI-powered memory distribution.
          </p>

          <form className="home-search" onSubmit={handleSearchSubmit} role="search">
            <span className="home-search__icon" aria-hidden="true">
              <Search size={20} strokeWidth={2.4} />
            </span>
            <input
              type="text"
              className="home-search__input"
              aria-label="Search events"
              placeholder="Search galas, summits, venues..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            {searchQuery && (
              <button
                type="button"
                className="home-search__clear"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
              >
                <X size={15} />
              </button>
            )}
            <Button type="submit" variant="primary" size="md">
              Explore
            </Button>
          </form>
        </div>
      </section>

      {/* Featured Events Catalog */}
      <section id="events-catalog" className="home-section">
        <div className="home-section__header">
          <div>
            <h2 className="home-section__title">
              Curated <span className="home-hero__title-accent">Masterpieces</span>
            </h2>
            <p className="home-section__subtitle">
              Rare experiences happening across our ecosystem right now.
            </p>
          </div>
          <Button
            variant="glass"
            size="md"
            rightIcon={<ArrowRight size={16} aria-hidden="true" />}
            onClick={() => {
              handleResetFilters();
              scrollToEvents();
            }}
          >
            View All Events
          </Button>
        </div>

        <div className="home-toolbar">
          <Tabs
            tabs={filterTabs}
            activeKey={statusFilter}
            onChange={setStatusFilter}
            ariaLabel="Filter events by registration status"
          />
          {!loading && !error && (
            <span className="home-result-count">
              Showing {filteredEvents.length} {filteredEvents.length === 1 ? 'event' : 'events'}
            </span>
          )}
        </div>

        {loading ? (
          <div className="home-event-grid" aria-label="Loading events">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <EventCardSkeleton key={n} />
            ))}
          </div>
        ) : error ? (
          <EmptyState
            icon={<AlertCircle size={26} />}
            title="Couldn't load events"
            description={error}
            action={
              <Button variant="primary" leftIcon={<RefreshCw size={16} />} onClick={fetchEvents}>
                Try Again
              </Button>
            }
          />
        ) : filteredEvents.length === 0 ? (
          <EmptyState
            icon={<Calendar size={26} />}
            title={searchQuery || statusFilter !== 'ALL' ? 'No matching events' : 'No events published yet'}
            description={
              searchQuery || statusFilter !== 'ALL'
                ? 'Try clearing your search or switching to another status filter.'
                : 'Check back soon for upcoming experiences on NeoEvent.'
            }
            action={
              (searchQuery || statusFilter !== 'ALL') && (
                <Button variant="secondary" onClick={handleResetFilters}>
                  Reset Filters
                </Button>
              )
            }
          />
        ) : (
          <div className="home-event-grid">
            {filteredEvents.map((event) => {
              const regStatus = getRegistrationStatus(event);
              const isClickable = regStatus === 'In Progress';

              const cardContent = (
                <>
                  <div className="home-event-card__media">
                    {event.banner_image ? (
                      <img
                        src={event.banner_image}
                        alt={event.title}
                        loading="lazy"
                        decoding="async"
                        className="home-event-card__img"
                      />
                    ) : (
                      <div className="home-event-card__fallback" aria-hidden="true">
                        <Sparkles size={28} />
                      </div>
                    )}
                    <div className="home-event-card__badges">
                      {event.is_currently_holding && (
                        <Badge variant="primary" size="sm" dot>
                          LIVE
                        </Badge>
                      )}
                      <Badge variant="neutral" size="sm">
                        {event.is_paid ? 'PREMIUM' : 'OPEN ACCESS'}
                      </Badge>
                    </div>
                  </div>

                  <div className="home-event-card__body">
                    <div className="home-event-card__status">
                      <Play size={10} fill="currentColor" aria-hidden="true" />
                      <span>{regStatus}</span>
                    </div>
                    <h3 className="home-event-card__title">{event.title}</h3>
                    <div className="home-event-card__meta">
                      <div className="home-event-card__meta-row">
                        <Calendar size={14} color="var(--primary)" aria-hidden="true" />
                        <span className="home-event-card__meta-text">
                          {formatDateRange(event.start_date, event.end_date)}
                        </span>
                      </div>
                      <div className="home-event-card__meta-row">
                        <MapPin size={14} color="var(--primary)" aria-hidden="true" />
                        <span className="home-event-card__meta-text">
                          {event.venue_name || event.location || 'Online / TBA'}
                        </span>
                      </div>
                    </div>

                    <div className="home-event-card__footer">
                      <div>
                        <span className="home-event-card__price-label">Starting At</span>
                        <span className="home-event-card__price">
                          {event.is_paid ? formatCurrency(event.price, event.currency) : 'Free'}
                        </span>
                      </div>
                      <span
                        className={`home-event-card__cta ${
                          isClickable ? '' : 'home-event-card__cta--muted'
                        }`.trim()}
                      >
                        {isClickable ? 'Obtain Access' : regStatus}
                        {isClickable && <ArrowRight size={14} aria-hidden="true" />}
                      </span>
                    </div>
                  </div>
                </>
              );

              return isClickable ? (
                <Link
                  to={`/register/${event.id}`}
                  key={event.id}
                  className="home-event-card home-event-card--interactive"
                >
                  {cardContent}
                </Link>
              ) : (
                <article
                  key={event.id}
                  className="home-event-card home-event-card--disabled"
                  aria-disabled="true"
                >
                  {cardContent}
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};

export default Home;
