import React from 'react';

interface BrandLogoProps {
  className?: string;
  size?: number;
}

export function BrandLogo({ className = 'text-primary', size = 36 }: BrandLogoProps) {
  // Geometric 8-petal radial sunburst matching reference image
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="currentColor"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <circle cx="24" cy="24" r="3.5" />
      {/* 8 rounded radiating capsules */}
      <rect x="22" y="4" width="4" height="11" rx="2" />
      <rect x="22" y="33" width="4" height="11" rx="2" />
      <rect x="4" y="22" width="11" height="4" rx="2" />
      <rect x="33" y="22" width="11" height="4" rx="2" />
      
      {/* 4 Diagonal capsules */}
      <rect
        x="22"
        y="4"
        width="4"
        height="11"
        rx="2"
        transform="rotate(45 24 24)"
      />
      <rect
        x="22"
        y="4"
        width="4"
        height="11"
        rx="2"
        transform="rotate(-45 24 24)"
      />
      <rect
        x="22"
        y="33"
        width="4"
        height="11"
        rx="2"
        transform="rotate(45 24 24)"
      />
      <rect
        x="22"
        y="33"
        width="4"
        height="11"
        rx="2"
        transform="rotate(-45 24 24)"
      />
    </svg>
  );
}
