import React from 'react';

interface AirlineLogoSvgProps {
  airline: string;
  className?: string;
}

/**
 * Unboxed, uncropped inline SVG brand marks for airlines in the filter sidebar.
 * Transparent background with generous viewBox margins (no square badge box).
 */
export const AirlineLogoSvg: React.FC<AirlineLogoSvgProps> = ({
  airline,
  className = 'w-5 h-5 shrink-0',
}) => {
  const lower = airline.toLowerCase();

  if (lower.includes('emirates')) {
    return (
      <svg viewBox="0 0 28 28" fill="none" className={className} aria-hidden="true">
        <path
          d="M5 18.5C9.2 15.8 14.5 11.4 20.8 5.2C18.6 9.8 14.8 14.2 10.6 17.6"
          stroke="#D71921"
          strokeWidth="2.3"
          strokeLinecap="round"
        />
        <path
          d="M7.5 21.5C12.2 18.8 17.4 14.6 22.8 9.2C20.5 13.4 16.9 17.4 12.6 20.6"
          stroke="#D71921"
          strokeWidth="2.1"
          strokeLinecap="round"
        />
        <path
          d="M12.5 23C16.3 20.9 19.9 18.1 23.4 14.4"
          stroke="#B91C1C"
          strokeWidth="1.9"
          strokeLinecap="round"
        />
      </svg>
    );
  }

  if (lower.includes('lufthansa')) {
    return (
      <svg viewBox="0 0 28 28" fill="none" className={className} aria-hidden="true">
        <circle cx="14" cy="14" r="10.2" stroke="#05164D" strokeWidth="2.1" />
        <path
          d="M6.8 13.6L16.4 12.4L21.5 9.2L17.9 13.9L21 15.4L15.4 15.1L9.5 17.2L12.1 14.6L6.8 13.6Z"
          fill="#05164D"
        />
        <circle cx="14" cy="14" r="7.9" stroke="#F59E0B" strokeWidth="0.9" strokeOpacity="0.65" />
      </svg>
    );
  }

  if (lower.includes('british')) {
    return (
      <svg viewBox="0 0 28 28" fill="none" className={className} aria-hidden="true">
        <path
          d="M3.5 15.2C8.2 11.4 13.8 10.2 24.5 10.4C20.2 12.5 15.4 13.8 10.6 16.4C7.9 17.8 5.4 17.1 3.5 15.2Z"
          fill="#EB2226"
        />
        <path
          d="M6.8 17.5C11.4 14.8 16.7 13.6 24.5 13.1C20.1 15.7 15.8 17.7 10.9 19.2C8.7 19.8 7.5 18.9 6.8 17.5Z"
          fill="#075AAA"
        />
      </svg>
    );
  }

  if (lower.includes('virgin')) {
    return (
      <svg viewBox="0 0 28 28" fill="none" className={className} aria-hidden="true">
        <path
          d="M5.5 8.5C8.2 7.6 10.1 9.2 11.4 13.2L13.1 18.8C15.5 13.8 18.4 9.5 22.8 6.8C20.5 10.6 17.6 15.4 14.2 21.8C13.3 23.3 11.7 23.2 11.1 21.5L7.9 12.3C7.3 10.6 6.4 9.6 5.5 8.5Z"
          fill="#E10A0A"
        />
        <path
          d="M17.2 10.5C19.2 9.1 21.3 8.1 23.5 7.4"
          stroke="#9F1239"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
      </svg>
    );
  }

  if (lower.includes('delta')) {
    return (
      <svg viewBox="0 0 28 28" fill="none" className={className} aria-hidden="true">
        <path d="M14 4.2L4.5 22.2H14V4.2Z" fill="#E31837" />
        <path d="M14 4.2L23.5 22.2H14V4.2Z" fill="#9B0A22" />
        <path d="M4.5 22.2L14 16.6L23.5 22.2H4.5Z" fill="#C8102E" />
      </svg>
    );
  }

  if (lower.includes('norse')) {
    return (
      <svg viewBox="0 0 28 28" fill="none" className={className} aria-hidden="true">
        <path
          d="M4.5 18.8C8.5 14.2 13.2 10.5 19.8 6.8C17.8 10.8 16.6 14.3 16.2 18.8H4.5Z"
          fill="#0284C7"
        />
        <path
          d="M4 20.8C9.2 19.2 14.8 19.1 24 20.6C19.5 22.1 13.8 22.6 4 20.8Z"
          fill="#0F172A"
        />
      </svg>
    );
  }

  if (lower.includes('indigo')) {
    return (
      <svg viewBox="0 0 28 28" fill="none" className={className} aria-hidden="true">
        {/* IndiGo dotted aircraft constellation */}
        <circle cx="14" cy="6.2" r="1.7" fill="#001B94" />
        <circle cx="14" cy="10.4" r="1.7" fill="#001B94" />
        <circle cx="14" cy="14.6" r="1.8" fill="#001B94" />
        <circle cx="14" cy="18.8" r="1.6" fill="#001B94" />
        <circle cx="14" cy="22.6" r="1.35" fill="#1D4ED8" />
        <circle cx="9.8" cy="12.5" r="1.55" fill="#001B94" />
        <circle cx="18.2" cy="12.5" r="1.55" fill="#001B94" />
        <circle cx="6.2" cy="14.6" r="1.35" fill="#1D4ED8" />
        <circle cx="21.8" cy="14.6" r="1.35" fill="#1D4ED8" />
        <circle cx="10.6" cy="21" r="1.25" fill="#1D4ED8" />
        <circle cx="17.4" cy="21" r="1.25" fill="#1D4ED8" />
      </svg>
    );
  }

  if (lower.includes('air india')) {
    return (
      <svg viewBox="0 0 28 28" fill="none" className={className} aria-hidden="true">
        {/* Air India "The Vista" modern arch */}
        <path
          d="M8 22V12.5C8 8.4 10.7 5.5 14 5.5C17.3 5.5 20 8.4 20 12.5V22"
          stroke="#DA0E29"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
        <path
          d="M10.8 22V13.2C10.8 10.6 12.2 8.7 14 8.7C15.8 8.7 17.2 10.6 17.2 13.2V22"
          stroke="#F59E0B"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <path
          d="M14 11.8V22"
          stroke="#6B21A8"
          strokeWidth="2"
          strokeLinecap="round"
        />
      </svg>
    );
  }

  if (lower.includes('vistara')) {
    return (
      <svg viewBox="0 0 28 28" fill="none" className={className} aria-hidden="true">
        <path
          d="M14 4L16.6 11.4L24 14L16.6 16.6L14 24L11.4 16.6L4 14L11.4 11.4L14 4Z"
          stroke="#581C87"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <path
          d="M7.2 7.2L13.2 12L14 14L12 13.2L7.2 7.2ZM20.8 7.2L16 13.2L14 14L14.8 12L20.8 7.2ZM20.8 20.8L14.8 16L14 14L16 14.8L20.8 20.8ZM7.2 20.8L12 14.8L14 14L13.2 16L7.2 20.8Z"
          fill="#B45309"
        />
      </svg>
    );
  }

  if (lower.includes('akasa')) {
    return (
      <svg viewBox="0 0 28 28" fill="none" className={className} aria-hidden="true">
        <path
          d="M5.5 21.5L13.8 5.2L22.5 21.5H18.4L13.8 12.2L9.4 21.5H5.5Z"
          fill="#FF6B00"
        />
        <path
          d="M10.5 18.2C12.7 16.5 15.8 16.1 19.6 17.1"
          stroke="#5B21B6"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
      </svg>
    );
  }

  if (lower.includes('spicejet')) {
    return (
      <svg viewBox="0 0 28 28" fill="none" className={className} aria-hidden="true">
        <path
          d="M5.5 19.5C9.5 12.5 15.2 8.2 22.8 7.2"
          stroke="#DC2626"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        <circle cx="9.5" cy="18.5" r="1.6" fill="#DC2626" />
        <circle cx="14.5" cy="15.2" r="1.8" fill="#DC2626" />
        <circle cx="19.5" cy="12.2" r="2" fill="#EF4444" />
      </svg>
    );
  }

  if (lower.includes('qatar')) {
    return (
      <svg viewBox="0 0 28 28" fill="none" className={className} aria-hidden="true">
        <path
          d="M15.5 22C11.5 20.5 9.2 17.4 9.5 13.5C9.8 10.6 12.5 8.5 15.2 6.2C14.2 8.8 14.4 10.6 16.4 12.2C17.8 13.3 18.4 15.4 17.5 17.5C16.8 19.2 16 20.7 15.5 22Z"
          fill="#5C0632"
        />
        <path d="M14.2 8.8L18.5 5.2" stroke="#5C0632" strokeWidth="1.9" strokeLinecap="round" />
      </svg>
    );
  }

  if (lower.includes('singapore')) {
    return (
      <svg viewBox="0 0 28 28" fill="none" className={className} aria-hidden="true">
        <path
          d="M5 18.5C10.5 16.8 14.5 12.6 19.5 6.5C19.2 11.4 17.5 15.8 13.8 19.6L21.5 19.6L10.5 22.5L5 18.5Z"
          fill="#D97706"
        />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 28 28" fill="none" className={className} aria-hidden="true">
      <path
        d="M5 15.5L22.5 8.5L17 21L13.5 16.5L5 15.5Z"
        stroke="#2563EB"
        strokeWidth="2"
        strokeLinejoin="round"
      />
    </svg>
  );
};
