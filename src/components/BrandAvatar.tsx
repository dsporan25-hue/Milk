import React, { useState } from 'react';
import { BRAND_ASSETS } from '../types';

export function UserAvatar({
  photoUrl,
  name,
  size = 40,
}: {
  photoUrl?: string;
  name: string;
  size?: number;
}) {
  const [failed, setFailed] = useState(false);
  const initials = (name || 'U')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('');

  if (photoUrl && !failed) {
    return (
      <img
        src={photoUrl}
        alt={name}
        width={size}
        height={size}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        style={{ width: size, height: size }}
        className="rounded-full object-cover shrink-0 border border-[#DCE3DF] dark:border-[#1B2D26]"
      />
    );
  }

  return (
    <div
      style={{ width: size, height: size }}
      aria-label={name}
      className="rounded-full shrink-0 flex items-center justify-center bg-[#0A4D3C] text-white font-display font-bold text-sm select-none"
    >
      {initials || 'U'}
    </div>
  );
}

export function MilkKhataLogo({ size = 40, className = '' }: { size?: number; className?: string }) {
  const [failed, setFailed] = useState(false);
  if (failed) {
    return (
      <div
        style={{ width: size, height: size }}
        className={`rounded-xl bg-[#08382B] text-white flex items-center justify-center font-display font-bold text-sm shrink-0 ${className}`}
      >
        MK
      </div>
    );
  }
  return (
    <img
      src={BRAND_ASSETS.logo}
      alt="Milk Khata"
      width={size}
      height={size}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      style={{ width: size, height: size }}
      className={`rounded-xl object-cover shrink-0 ${className}`}
    />
  );
}
