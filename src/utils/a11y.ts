import type React from 'react';

/** Enter / Space on a clickable non-button element behaves like a click. */
export const keyActivate = (e: React.KeyboardEvent<HTMLElement>) => {
  if (e.key === 'Enter' || e.key === ' ') {
    e.preventDefault();
    e.currentTarget.click();
  }
};
