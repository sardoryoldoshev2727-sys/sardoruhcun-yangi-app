import React from 'react';
import type { Story } from '../../data/stories';

interface StoriesRowProps {
  stories: Story[];
  seenIds: string[];
  onOpenStory: (story: Story, rect: DOMRect) => void;
}

export const StoriesRow: React.FC<StoriesRowProps> = ({
  stories,
  seenIds,
  onOpenStory,
}) => {
  const orderedStories = [
    ...stories.filter((s) => !seenIds.includes(s.id)),
    ...stories.filter((s) => seenIds.includes(s.id)),
  ];

  return (
    <section aria-label="Yangiliklar va hikoyalar" className="-mx-4 md:mx-0">
      <div className="flex items-start gap-3 overflow-x-auto no-scrollbar snap-x snap-mandatory px-4 md:px-0 py-0.5 scroll-pl-4">
        {orderedStories.map((story) => {
          const isSeen = seenIds.includes(story.id);
          return (
            <button
              key={story.id}
              type="button"
              onClick={(e) => {
                const circle = e.currentTarget.querySelector<HTMLElement>('[data-story-circle]');
                const rect = (circle || e.currentTarget).getBoundingClientRect();
                onOpenStory(story, rect);
              }}
              className="v4-press snap-start flex-none w-[76px] flex flex-col items-center gap-1.5 text-center focus-visible:outline-none"
            >
              <div
                data-story-circle
                className={`w-[77px] h-[77px] rounded-full p-[2.5px] transition-colors duration-200 ${
                  isSeen ? 'bg-[var(--border-hairline)]' : 'bg-[var(--anor)]'
                }`}
              >
                <div className="w-full h-full rounded-full p-[2px] bg-[var(--bg-app)] flex items-center justify-center overflow-hidden">
                  <img
                    src={story.cover}
                    alt={story.title}
                    loading="lazy"
                    decoding="async"
                    className="w-[68px] h-[68px] rounded-full object-cover bg-[var(--bg-raised)]"
                  />
                </div>
              </div>
              <span
                className={`text-[12px] leading-tight line-clamp-2 break-words w-full ${
                  isSeen
                    ? 'font-normal text-[var(--text-muted)]'
                    : 'font-medium text-[var(--text-primary)]'
                }`}
              >
                {story.title}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
};
