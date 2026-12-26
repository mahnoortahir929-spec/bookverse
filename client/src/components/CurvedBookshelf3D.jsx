import React, { useRef, useEffect, useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronLeft, ChevronRight, BookOpen, Heart, Info, Star, Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';
import BookCover from './BookCover.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { formatYear, getAvailabilityMeta } from '../services/api.js';

const WINDOW_RADIUS = 6; // Renders at most 13 books simultaneously (center ± 6)

function computeSlotGeometry(offset, stageWidth) {
  const abs = Math.abs(offset);
  const sign = offset < 0 ? -1 : 1;
  const xs = stageWidth < 460;
  const compact = stageWidth < 680;
  const tablet = stageWidth < 1024;

  if (abs === 0) {
    return {
      x: 0,
      y: compact ? -4 : -10,
      z: xs ? 56 : compact ? 80 : 128,
      rotateY: 0,
      scale: xs ? 1.04 : compact ? 1.08 : 1.14,
      opacity: 1,
      zIndex: 50
    };
  }

  // Smooth parabolic arc sweeping gently backward and curving inward
  const baseStep = xs ? 80 : compact ? 102 : tablet ? 148 : 186;
  const xDist =
    abs === 1
      ? baseStep * 1.28
      : abs === 2
        ? baseStep * 2.26
        : abs === 3
          ? baseStep * 3.04
          : abs === 4
            ? baseStep * 3.68
            : abs === 5
              ? baseStep * 4.2
              : baseStep * 4.65;

  const z = -Math.pow(abs, 1.38) * (xs ? 52 : compact ? 68 : 88);
  const y = Math.pow(abs, 1.25) * (compact ? 4 : 6);
  const rotateY = -sign * Math.min(56, 17 + (abs - 1) * 9);
  const scale = Math.max(0.58, 1 - abs * 0.082);
  const opacity = abs <= 2 ? 1 - abs * 0.06 : Math.max(0, 0.92 - abs * 0.16);

  return {
    x: sign * xDist,
    y,
    z,
    rotateY,
    scale,
    opacity,
    zIndex: 50 - abs
  };
}

export default function CurvedBookshelf3D({
  books = [],
  totalCount = 0,
  indexOffset = 0,
  activeIndex = 0,
  onChangeIndex,
  onSelectBook,
  onRequestMore,
  loadingMore = false,
  loading = false,
  emptyMessage = 'No books match your current selection.',
  enableKeyboard = true,
  onVerticalPrev,
  onVerticalNext,
  showCategoryBadge = true
}) {
  const stageRef = useRef(null);
  const wheelAccumRef = useRef(0);
  const wheelLockRef = useRef(0);
  const dragStateRef = useRef({ active: false, startX: 0, startY: 0, moved: false, startIndex: 0 });
  const [stageWidth, setStageWidth] = useState(typeof window !== 'undefined' ? window.innerWidth : 1280);
  const [dragOffsetPx, setDragOffsetPx] = useState(0);
  const [scrubberPreview, setScrubberPreview] = useState(null);

  const { libraryIds, toggleLibraryBook } = useAuth();

  const effectiveTotal = Math.max(totalCount || 0, books.length);
  const clampedIndex = books.length > 0 ? Math.min(Math.max(0, activeIndex), books.length - 1) : 0;
  const activeBook = books[clampedIndex] || null;

  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        if (entry.contentRect.width > 0) setStageWidth(entry.contentRect.width);
      }
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Automatically prefetch next page from backend as user nears end of loaded slice
  useEffect(() => {
    if (!onRequestMore || loadingMore || loading) return;
    if (books.length > 0 && books.length < effectiveTotal && clampedIndex >= books.length - 14) {
      onRequestMore();
    }
  }, [clampedIndex, books.length, effectiveTotal, onRequestMore, loadingMore, loading]);

  const stepTo = useCallback(
    (nextIdx) => {
      if (books.length === 0) return;
      const bounded = Math.min(Math.max(0, nextIdx), books.length - 1);
      if (bounded !== clampedIndex) {
        onChangeIndex?.(bounded);
      }
    },
    [books.length, clampedIndex, onChangeIndex]
  );

  // Smooth mouse wheel navigation (both horizontal deltaX and vertical deltaY)
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const onWheel = (e) => {
      if (books.length <= 1) return;
      const absX = Math.abs(e.deltaX);
      const absY = Math.abs(e.deltaY);
      if (absX < 2 && absY < 2) return;

      e.preventDefault();
      const now = Date.now();
      if (now < wheelLockRef.current) return;

      const delta = absX >= absY ? e.deltaX : e.deltaY;
      wheelAccumRef.current += delta;

      const threshold = 48;
      if (Math.abs(wheelAccumRef.current) >= threshold) {
        const dir = wheelAccumRef.current > 0 ? 1 : -1;
        wheelAccumRef.current = 0;
        wheelLockRef.current = now + 95;
        stepTo(clampedIndex + dir);
      }
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [books.length, clampedIndex, stepTo]);

  // Keyboard navigation
  useEffect(() => {
    if (!enableKeyboard) return;
    const onKeyDown = (e) => {
      const tag = e.target?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || e.metaKey || e.ctrlKey) return;
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        stepTo(clampedIndex + 1);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        stepTo(clampedIndex - 1);
      } else if (e.key === 'ArrowUp' && onVerticalPrev) {
        e.preventDefault();
        onVerticalPrev();
      } else if (e.key === 'ArrowDown' && onVerticalNext) {
        e.preventDefault();
        onVerticalNext();
      } else if (e.key === 'Enter' && activeBook && document.activeElement === document.body) {
        onSelectBook?.(activeBook);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [enableKeyboard, clampedIndex, stepTo, onVerticalPrev, onVerticalNext, activeBook, onSelectBook]);

  // Pointer drag / swipe navigation
  const handlePointerDown = (e) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    dragStateRef.current = {
      active: true,
      startX: e.clientX,
      startY: e.clientY,
      moved: false,
      startIndex: clampedIndex
    };
  };

  const handlePointerMove = (e) => {
    const st = dragStateRef.current;
    if (!st.active) return;
    const dx = e.clientX - st.startX;
    const dy = e.clientY - st.startY;
    if (!st.moved && Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy)) {
      st.moved = true;
    }
    if (st.moved) {
      setDragOffsetPx(Math.max(-160, Math.min(160, dx)));
    }
  };

  const handlePointerEnd = () => {
    const st = dragStateRef.current;
    if (!st.active) return;
    st.active = false;
    const dx = dragOffsetPx;
    setDragOffsetPx(0);
    const swipeThreshold = stageWidth < 640 ? 30 : 42;
    if (Math.abs(dx) > swipeThreshold) {
      const steps = Math.max(1, Math.min(3, Math.round(Math.abs(dx) / (stageWidth < 640 ? 75 : 90))));
      stepTo(clampedIndex + (dx < 0 ? steps : -steps));
    }
    // Clear moved flag on next tick so click handler sees it
    if (st.moved) {
      setTimeout(() => {
        dragStateRef.current.moved = false;
      }, 60);
    }
  };

  if (loading && books.length === 0) {
    return (
      <div className="shelf-section">
        <div className="shelf-stage-wrapper" style={{ cursor: 'default' }}>
          <div className="shelf-aura" />
          <div style={{ display: 'flex', alignItems: 'center', gap: '1.6rem', opacity: 0.55 }}>
            {[-2, -1, 0, 1, 2].map((d) => (
              <div
                key={d}
                style={{
                  width: d === 0 ? 222 : 166,
                  height: d === 0 ? 334 : 250,
                  borderRadius: 6,
                  background: 'linear-gradient(145deg, #e7dfd0, #d9cfbe)',
                  boxShadow: '0 18px 36px -18px rgba(34,24,15,0.22)',
                  transform: `scale(${1 - Math.abs(d) * 0.08})`
                }}
              />
            ))}
          </div>
        </div>
        <div className="shelf-caption">
          <p className="shelf-caption-author">Arranging volumes on the curved shelf…</p>
        </div>
      </div>
    );
  }

  if (!loading && books.length === 0) {
    return (
      <div className="shelf-section">
        <div
          className="shelf-stage-wrapper"
          style={{ height: 320, cursor: 'default', flexDirection: 'column', gap: '0.75rem' }}
        >
          <Sparkles size={28} color="#967247" strokeWidth={1.5} />
          <p className="serif" style={{ fontSize: '1.6rem', margin: 0, color: 'var(--ink-primary)' }}>
            {emptyMessage}
          </p>
        </div>
      </div>
    );
  }

  const start = Math.max(0, clampedIndex - WINDOW_RADIUS);
  const end = Math.min(books.length - 1, clampedIndex + WINDOW_RADIUS);
  const visibleSlice = [];
  for (let i = start; i <= end; i++) {
    visibleSlice.push({ book: books[i], index: i, offset: i - clampedIndex });
  }

  const availability = activeBook ? getAvailabilityMeta(activeBook.reading_availability) : null;
  const isSaved = activeBook ? libraryIds.has(activeBook.id) : false;

  const displayIndex = scrubberPreview !== null ? scrubberPreview : clampedIndex;

  return (
    <div className="shelf-section">
      <div
        ref={stageRef}
        className="shelf-stage-wrapper"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerEnd}
        onPointerLeave={handlePointerEnd}
        onPointerCancel={handlePointerEnd}
        aria-label="Interactive 3D curved bookshelf"
      >
        <div className="shelf-aura" />
        <div className="shelf-pedestal-line" />
        <div className="shelf-floor-shadow" />

        {/* Left / Right Minimal Editorial Controls */}
        <button
          type="button"
          className="shelf-nav-btn prev"
          aria-label="Previous book"
          disabled={clampedIndex <= 0}
          onClick={(e) => {
            e.stopPropagation();
            stepTo(clampedIndex - 1);
          }}
        >
          <ChevronLeft size={22} strokeWidth={1.5} />
        </button>

        <button
          type="button"
          className="shelf-nav-btn next"
          aria-label="Next book"
          disabled={clampedIndex >= books.length - 1}
          onClick={(e) => {
            e.stopPropagation();
            stepTo(clampedIndex + 1);
          }}
        >
          <ChevronRight size={22} strokeWidth={1.5} />
        </button>

        {/* Curved 3D Stage */}
        <div className="shelf-perspective">
          {visibleSlice.map(({ book, index, offset }) => {
            const geom = computeSlotGeometry(offset, stageWidth);
            const isCenter = offset === 0;
            const dragShift = dragOffsetPx * 0.42;

            return (
              <motion.button
                key={book.id}
                type="button"
                className={`shelf-book-slot ${isCenter ? 'is-center' : ''}`}
                aria-label={`${book.title} by ${book.author}`}
                initial={false}
                animate={{
                  x: geom.x + dragShift,
                  y: geom.y,
                  z: geom.z,
                  rotateY: geom.rotateY,
                  scale: geom.scale,
                  opacity: geom.opacity
                }}
                transition={{
                  type: 'spring',
                  stiffness: 230,
                  damping: 29,
                  mass: 0.9
                }}
                style={{
                  zIndex: geom.zIndex,
                  transformOrigin: '50% 50%'
                }}
                onClick={() => {
                  if (dragStateRef.current.moved) return;
                  if (isCenter) {
                    onSelectBook?.(book);
                  } else {
                    stepTo(index);
                  }
                }}
              >
                <BookCover
                  book={book}
                  size={isCenter ? 'L' : 'M'}
                  showRibbon={Math.abs(offset) <= 1}
                  priority={Math.abs(offset) <= 2}
                />
                {Math.abs(offset) <= 2 && <div className="shelf-book-reflection" />}
              </motion.button>
            );
          })}
        </div>
      </div>

      {/* Active Book Editorial Caption */}
      <AnimatePresence mode="wait">
        {activeBook && (
          <motion.div
            key={activeBook.id}
            className="shelf-caption"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.24, ease: 'easeOut' }}
          >
            <div className="shelf-caption-meta">
              {showCategoryBadge && activeBook.category_name && (
                <span style={{ color: activeBook.category_color || 'var(--accent-bronze)', fontWeight: 600 }}>
                  {activeBook.category_name}
                </span>
              )}
              {activeBook.genre && <span>{activeBook.genre}</span>}
              {activeBook.publication_year && <span>{formatYear(activeBook.publication_year)}</span>}
              {activeBook.rating !== null && activeBook.rating !== undefined && (
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem', color: 'var(--ink-primary)' }}>
                  <Star size={11} fill="#967247" color="#967247" />
                  {Number(activeBook.rating).toFixed(2)}
                </span>
              )}
              {availability && <span className={availability.className}>{availability.shortLabel}</span>}
            </div>

            <h2 className="shelf-caption-title">{activeBook.title}</h2>
            <p className="shelf-caption-author">by {activeBook.author}</p>

            <div className="shelf-caption-actions">
              <Link to={`/read/${activeBook.id}`} className="btn btn-primary">
                <BookOpen size={15} strokeWidth={1.7} />
                {activeBook.reading_availability === 'full_public_domain' ? 'Read Now' : 'Read Preview'}
              </Link>
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => onSelectBook?.(activeBook)}
              >
                <Info size={15} strokeWidth={1.7} />
                Details
              </button>
              <button
                type="button"
                className={`btn ${isSaved ? 'btn-bronze' : 'btn-outline'}`}
                onClick={() => toggleLibraryBook(activeBook.id)}
                title={isSaved ? 'Remove from My Library' : 'Save to My Library'}
              >
                <Heart size={15} fill={isSaved ? 'currentColor' : 'none'} strokeWidth={1.7} />
                {isSaved ? 'Saved' : 'Save'}
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Scrubber Slider for Rapid Gliding */}
      {books.length > 1 && (
        <>
          <div className="shelf-scrubber">
            <input
              type="range"
              min={0}
              max={books.length - 1}
              value={displayIndex}
              aria-label="Scrub across books on shelf"
              onChange={(e) => {
                const idx = Number(e.target.value);
                setScrubberPreview(idx);
                stepTo(idx);
              }}
              onMouseUp={() => setScrubberPreview(null)}
              onTouchEnd={() => setScrubberPreview(null)}
              onBlur={() => setScrubberPreview(null)}
            />
            <span className="shelf-counter">
              {(indexOffset + clampedIndex + 1).toLocaleString()} / {effectiveTotal.toLocaleString()}
              {loadingMore ? '…' : ''}
            </span>
          </div>
          <p className="shelf-hint">Drag · Scroll · Arrow Keys · Click center book for details</p>
        </>
      )}
    </div>
  );
}
