import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Volume2, VolumeX, X } from 'lucide-react';
import type { Story, StoryCtaAction } from '../../data/stories';
import { triggerHaptic } from '../../telegram';

interface StoryViewerProps {
  stories: Story[];
  seenIds: string[];
  initialStoryId: string | null;
  originRect: DOMRect | null;
  onMarkSeen: (storyId: string) => void;
  onClose: () => void;
  onCtaAction: (action: StoryCtaAction) => void;
}

const DEFAULT_IMAGE_DURATION_MS = 5000;

export const StoryViewer: React.FC<StoryViewerProps> = ({
  stories,
  seenIds,
  initialStoryId,
  originRect,
  onMarkSeen,
  onClose,
  onCtaAction,
}) => {
  const [storyIdx, setStoryIdx] = useState<number>(-1);
  const [slideIdx, setSlideIdx] = useState<number>(0);
  const [progress, setProgress] = useState<number>(0);
  const [paused, setPaused] = useState<boolean>(false);
  const [muted, setMuted] = useState<boolean>(true);
  const [slideDir, setSlideDir] = useState<1 | -1>(1);
  const [dragY, setDragY] = useState<number>(0);
  const [closingToOrigin, setClosingToOrigin] = useState<boolean>(false);
  const [videoDurationMs, setVideoDurationMs] = useState<number>(DEFAULT_IMAGE_DURATION_MS);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const touchRef = useRef<{
    x: number;
    y: number;
    startedAt: number;
    holdTimer: number | null;
    isHolding: boolean;
    axis: 'none' | 'x' | 'y';
  } | null>(null);

  const prefersReducedMotion = useMemo(
    () =>
      typeof window !== 'undefined' &&
      Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches),
    [],
  );

  // Initialize story index when opened
  useEffect(() => {
    if (!initialStoryId) {
      setStoryIdx(-1);
      setClosingToOrigin(false);
      setDragY(0);
      return;
    }
    const idx = stories.findIndex((s) => s.id === initialStoryId);
    setStoryIdx(idx >= 0 ? idx : 0);
    setSlideIdx(0);
    setProgress(0);
    setPaused(false);
    setClosingToOrigin(false);
    setDragY(0);
  }, [initialStoryId, stories]);

  const currentStory = storyIdx >= 0 ? stories[storyIdx] || null : null;
  const currentSlide = currentStory ? currentStory.slides[slideIdx] || currentStory.slides[0] : null;

  // Mark story seen when viewed
  useEffect(() => {
    if (currentStory) {
      onMarkSeen(currentStory.id);
    }
  }, [currentStory, onMarkSeen]);

  // Preload next slide image
  useEffect(() => {
    if (!currentStory) return;
    const nextInStory = currentStory.slides[slideIdx + 1];
    const nextStory = stories[storyIdx + 1];
    const nextSlide = nextInStory || nextStory?.slides[0];
    if (nextSlide && nextSlide.type === 'image' && nextSlide.src) {
      const img = new Image();
      img.src = nextSlide.src;
    }
  }, [currentStory, slideIdx, storyIdx, stories]);

  // Sync video mute / pause state
  useEffect(() => {
    const v = videoRef.current;
    if (!v || currentSlide?.type !== 'video') return;
    v.muted = muted;
    if (paused) {
      v.pause();
    } else {
      void v.play().catch(() => {});
    }
  }, [paused, muted, currentSlide]);

  const requestClose = useCallback(() => {
    if (prefersReducedMotion || !originRect) {
      onClose();
      return;
    }
    setClosingToOrigin(true);
    window.setTimeout(() => {
      onClose();
    }, 240);
  }, [onClose, originRect, prefersReducedMotion]);

  const goToNextStoryOrClose = useCallback(() => {
    // Advance to next unseen story first, or close if none remain
    const afterUnseenIdx = stories.findIndex(
      (s, i) => i > storyIdx && !seenIds.includes(s.id),
    );
    const anyUnseenIdx =
      afterUnseenIdx >= 0
        ? afterUnseenIdx
        : stories.findIndex((s, i) => i !== storyIdx && !seenIds.includes(s.id));

    if (anyUnseenIdx >= 0) {
      setSlideDir(1);
      setStoryIdx(anyUnseenIdx);
      setSlideIdx(0);
      setProgress(0);
      triggerHaptic('step');
      return;
    }
    requestClose();
  }, [requestClose, seenIds, stories, storyIdx]);

  const goNextSlide = useCallback(() => {
    if (!currentStory) return;
    if (slideIdx < currentStory.slides.length - 1) {
      setSlideIdx((s) => s + 1);
      setProgress(0);
      triggerHaptic('step');
    } else {
      goToNextStoryOrClose();
    }
  }, [currentStory, goToNextStoryOrClose, slideIdx]);

  const goPrevSlide = useCallback(() => {
    if (!currentStory) return;
    if (slideIdx > 0) {
      setSlideIdx((s) => s - 1);
      setProgress(0);
      triggerHaptic('step');
    } else if (storyIdx > 0) {
      const prevIdx = storyIdx - 1;
      const prevStory = stories[prevIdx];
      setSlideDir(-1);
      setStoryIdx(prevIdx);
      setSlideIdx(Math.max(0, (prevStory?.slides.length || 1) - 1));
      setProgress(0);
      triggerHaptic('step');
    } else {
      setProgress(0);
    }
  }, [currentStory, slideIdx, stories, storyIdx]);

  const goStoryByDelta = useCallback(
    (delta: 1 | -1) => {
      const nextIdx = storyIdx + delta;
      if (nextIdx >= 0 && nextIdx < stories.length) {
        setSlideDir(delta);
        setStoryIdx(nextIdx);
        setSlideIdx(0);
        setProgress(0);
        triggerHaptic('step');
      } else {
        requestClose();
      }
    },
    [requestClose, stories.length, storyIdx],
  );

  const activeDurationMs = useMemo(() => {
    if (!currentSlide) return DEFAULT_IMAGE_DURATION_MS;
    if (currentSlide.type === 'video') {
      return videoDurationMs > 0 ? videoDurationMs : DEFAULT_IMAGE_DURATION_MS;
    }
    return currentSlide.durationMs || DEFAULT_IMAGE_DURATION_MS;
  }, [currentSlide, videoDurationMs]);

  // Linear progress ticker (continues auto-advance even when prefers-reduced-motion is active)
  useEffect(() => {
    if (!currentStory || !currentSlide || paused || closingToOrigin) return;
    let rafId = 0;
    let lastTime = performance.now();

    const tick = (now: number) => {
      const dt = now - lastTime;
      lastTime = now;
      setProgress((prev) => {
        const next = prev + dt / activeDurationMs;
        if (next >= 1) {
          return 1;
        }
        return next;
      });
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [activeDurationMs, closingToOrigin, currentSlide, currentStory, paused]);

  useEffect(() => {
    if (progress >= 1 && currentStory && currentSlide) {
      goNextSlide();
    }
  }, [progress, currentStory, currentSlide, goNextSlide]);

  // Keyboard Escape / Arrow support
  useEffect(() => {
    if (!initialStoryId) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') requestClose();
      if (e.key === 'ArrowRight') goNextSlide();
      if (e.key === 'ArrowLeft') goPrevSlide();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [goNextSlide, goPrevSlide, initialStoryId, requestClose]);

  if (!initialStoryId || !currentStory || !currentSlide) return null;

  const vw = typeof window !== 'undefined' ? window.innerWidth : 390;
  const vh = typeof window !== 'undefined' ? window.innerHeight : 844;
  const originTranslateX = originRect
    ? originRect.left + originRect.width / 2 - vw / 2
    : 0;
  const originTranslateY = originRect
    ? originRect.top + originRect.height / 2 - vh / 2
    : 0;
  const originScale = originRect ? Math.max(0.12, originRect.width / Math.max(1, vw)) : 0.2;

  const dragScale = dragY > 0 ? Math.max(0.84, 1 - dragY / 600) : 1;
  const backdropOpacity = dragY > 0 ? Math.max(0.35, 1 - dragY / 380) : 1;

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    const touch = e.touches[0];
    if (!touch) return;
    if (touchRef.current?.holdTimer) {
      window.clearTimeout(touchRef.current.holdTimer);
    }
    const holdTimer = window.setTimeout(() => {
      if (touchRef.current) {
        touchRef.current.isHolding = true;
        setPaused(true);
      }
    }, 160);

    touchRef.current = {
      x: touch.clientX,
      y: touch.clientY,
      startedAt: performance.now(),
      holdTimer,
      isHolding: false,
      axis: 'none',
    };
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    const state = touchRef.current;
    const touch = e.touches[0];
    if (!state || !touch) return;
    const dx = touch.clientX - state.x;
    const dy = touch.clientY - state.y;

    if (state.axis === 'none' && (Math.abs(dx) > 10 || Math.abs(dy) > 10)) {
      if (state.holdTimer) {
        window.clearTimeout(state.holdTimer);
        state.holdTimer = null;
      }
      state.axis = Math.abs(dy) > Math.abs(dx) ? 'y' : 'x';
    }

    if (state.axis === 'y' && dy > 0) {
      setDragY(Math.min(260, dy));
    }
  };

  const handleTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    const state = touchRef.current;
    if (!state) return;
    if (state.holdTimer) {
      window.clearTimeout(state.holdTimer);
    }

    const touch = e.changedTouches[0];
    const dx = touch ? touch.clientX - state.x : 0;
    const dy = touch ? touch.clientY - state.y : 0;
    const elapsed = performance.now() - state.startedAt;
    const wasHolding = state.isHolding;
    touchRef.current = null;

    if (wasHolding) {
      setPaused(false);
    }

    if (state.axis === 'y' && dy > 85) {
      requestClose();
      return;
    }
    setDragY(0);

    if (state.axis === 'x' && Math.abs(dx) > 54) {
      goStoryByDelta(dx < 0 ? 1 : -1);
      return;
    }

    if (!wasHolding && state.axis === 'none' && elapsed < 260 && touch) {
      if (touch.clientX < vw / 3) {
        goPrevSlide();
      } else {
        goNextSlide();
      }
    }
  };

  const handleDesktopClick = (e: React.MouseEvent<HTMLDivElement>) => {
    // Support mouse tap navigation without interfering with top buttons or bottom CTA
    const rect = e.currentTarget.getBoundingClientRect();
    const relX = e.clientX - rect.left;
    if (relX < rect.width / 3) {
      goPrevSlide();
    } else {
      goNextSlide();
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={currentStory.title}
      className="fixed inset-0 z-[70] flex items-center justify-center overflow-hidden"
      style={{ backgroundColor: `rgba(0, 0, 0, ${backdropOpacity})` }}
    >
      <motion.div
        initial={
          prefersReducedMotion || !originRect
            ? { opacity: 1 }
            : {
                x: originTranslateX,
                y: originTranslateY,
                scale: originScale,
                borderRadius: 999,
                opacity: 0.75,
              }
        }
        animate={
          closingToOrigin && originRect && !prefersReducedMotion
            ? {
                x: originTranslateX,
                y: originTranslateY,
                scale: originScale,
                borderRadius: 999,
                opacity: 0.4,
              }
            : {
                x: 0,
                y: dragY,
                scale: dragScale,
                borderRadius: dragY > 0 ? 24 : 0,
                opacity: 1,
              }
        }
        transition={
          prefersReducedMotion
            ? { duration: 0 }
            : dragY > 0
              ? { duration: 0 }
              : { duration: 0.28, ease: [0.16, 1, 0.3, 1] }
        }
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        className="relative w-full h-full max-w-md mx-auto bg-black text-white overflow-hidden select-none touch-pan-x"
      >
        {/* Story slide media with cube/slide transition between stories */}
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={`${currentStory.id}-${currentSlide.id}`}
            initial={
              prefersReducedMotion
                ? false
                : { opacity: 0.85, x: slideDir * 24 }
            }
            animate={{ opacity: 1, x: 0 }}
            exit={
              prefersReducedMotion
                ? undefined
                : { opacity: 0.85, x: slideDir * -24 }
            }
            transition={{ duration: prefersReducedMotion ? 0 : 0.2, ease: [0.2, 0, 0, 1] }}
            onClick={handleDesktopClick}
            className="absolute inset-0 cursor-pointer"
          >
            {currentSlide.type === 'video' ? (
              <video
                ref={videoRef}
                src={currentSlide.src}
                muted={muted}
                autoPlay
                playsInline
                onLoadedMetadata={(ev) => {
                  const d = ev.currentTarget.duration;
                  if (Number.isFinite(d) && d > 0) {
                    setVideoDurationMs(d * 1000);
                  }
                }}
                onEnded={() => goNextSlide()}
                className="w-full h-full object-cover"
              />
            ) : (
              <img
                src={currentSlide.src}
                alt={currentStory.title}
                className="w-full h-full object-cover"
              />
            )}
          </motion.div>
        </AnimatePresence>

        {/* Top gradient + progress bars + header (fades out while holding) */}
        <div
          className={`absolute inset-x-0 top-0 z-20 pt-[max(12px,env(safe-area-inset-top))] px-3 pb-8 bg-gradient-to-b from-black/65 via-black/30 to-transparent transition-opacity duration-150 ${
            paused ? 'opacity-0 pointer-events-none' : 'opacity-100'
          }`}
        >
          {/* Segmented 2px progress bars */}
          <div className="flex items-center gap-1.5 mb-3">
            {currentStory.slides.map((sl, idx) => {
              const fillPct =
                idx < slideIdx ? 100 : idx === slideIdx ? Math.min(100, progress * 100) : 0;
              return (
                <div
                  key={sl.id}
                  className="flex-1 h-[2px] rounded-full bg-white/35 overflow-hidden"
                >
                  <div
                    className="h-full bg-white rounded-full"
                    style={{ width: `${fillPct}%` }}
                  />
                </div>
              );
            })}
          </div>

          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <img
                src={currentStory.cover}
                alt=""
                aria-hidden="true"
                className="w-8 h-8 rounded-full object-cover border border-white/30 flex-none"
              />
              <div className="min-w-0">
                <div className="text-[13px] font-semibold text-white truncate leading-tight">
                  {currentStory.title}
                </div>
                {currentStory.meta && (
                  <div className="text-[11px] text-white/75 truncate leading-tight">
                    {currentStory.meta}
                  </div>
                )}
              </div>
            </div>

            <div className="flex items-center gap-1 flex-none" onClick={(e) => e.stopPropagation()}>
              {currentSlide.type === 'video' && (
                <button
                  type="button"
                  aria-label={muted ? 'Ovozni yoqish' : "Ovozni o'chirish"}
                  onClick={() => setMuted((m) => !m)}
                  className="w-11 h-11 rounded-full bg-black/35 text-white flex items-center justify-center"
                >
                  {muted ? (
                    <VolumeX className="w-[18px] h-[18px]" strokeWidth={1.75} />
                  ) : (
                    <Volume2 className="w-[18px] h-[18px]" strokeWidth={1.75} />
                  )}
                </button>
              )}
              <button
                type="button"
                aria-label="Yopish"
                onClick={requestClose}
                className="w-11 h-11 rounded-full bg-black/35 text-white flex items-center justify-center"
              >
                <X className="w-5 h-5" strokeWidth={1.75} />
              </button>
            </div>
          </div>
        </div>

        {/* Bottom caption scrim + white pill CTA */}
        {(currentSlide.caption || currentSlide.cta) && (
          <div
            onClick={(e) => e.stopPropagation()}
            className={`absolute inset-x-0 bottom-0 z-20 px-4 pt-16 pb-[max(20px,env(safe-area-inset-bottom))] bg-gradient-to-t from-black/85 via-black/50 to-transparent space-y-3 transition-opacity duration-150 ${
              paused ? 'opacity-0 pointer-events-none' : 'opacity-100'
            }`}
          >
            {currentSlide.caption && (
              <p className="text-[15px] font-medium text-white leading-snug">
                {currentSlide.caption}
              </p>
            )}
            {currentSlide.cta && (
              <button
                type="button"
                onClick={() => {
                  const action = currentSlide.cta!.action;
                  onClose();
                  onCtaAction(action);
                }}
                className="v4-press w-full min-h-[48px] px-5 rounded-full bg-white text-[#171717] text-[15px] font-semibold flex items-center justify-center"
              >
                {currentSlide.cta.label}
              </button>
            )}
          </div>
        )}
      </motion.div>
    </div>
  );
};
