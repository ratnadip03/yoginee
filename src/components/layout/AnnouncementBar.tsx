import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { useAnnouncements, useSettings } from '../../hooks';

export const AnnouncementBar: React.FC = () => {
  const { data: announcements = [] } = useAnnouncements();
  const { data: settings } = useSettings();
  const [index, setIndex] = useState(0);
  const [dismissed, setDismissed] = useState(false);

  const enabled = settings?.announcementEnabled ?? true;

  useEffect(() => {
    if (announcements.length <= 1) return;
    const timer = setInterval(() => {
      setIndex((i) => (i + 1) % announcements.length);
    }, 5000);
    return () => clearInterval(timer);
  }, [announcements.length]);

  if (!enabled || dismissed || announcements.length === 0) return null;

  const current = announcements[index % announcements.length];

  return (
    <div className="bg-primary-dark text-cream relative">
      <div className="max-w-7xl mx-auto px-8 py-2 flex items-center justify-center gap-3 text-xs sm:text-sm min-h-9">
        {announcements.length > 1 && (
          <button
            type="button"
            onClick={() => setIndex((i) => (i - 1 + announcements.length) % announcements.length)}
            aria-label="Previous announcement"
            className="text-cream/70 hover:text-gold transition-colors cursor-pointer"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
          </button>
        )}

        <div className="overflow-hidden text-center flex-1 max-w-3xl">
          <AnimatePresence mode="wait">
            <motion.p
              key={current.id}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.2 }}
              className="font-medium tracking-wide truncate"
            >
              {current.text}
            </motion.p>
          </AnimatePresence>
        </div>

        {announcements.length > 1 && (
          <button
            type="button"
            onClick={() => setIndex((i) => (i + 1) % announcements.length)}
            aria-label="Next announcement"
            className="text-cream/70 hover:text-gold transition-colors cursor-pointer"
          >
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      <button
        type="button"
        onClick={() => setDismissed(true)}
        aria-label="Dismiss announcement"
        className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-cream/60 hover:text-white cursor-pointer"
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  );
};
