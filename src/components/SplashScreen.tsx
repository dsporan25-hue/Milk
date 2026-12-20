import React, { useEffect } from 'react';
import { BRAND_ASSETS } from '../types';
import { MilkKhataLogo } from './BrandAvatar';

export function SplashScreen({ onDone }: { onDone: () => void }) {
  useEffect(() => {
    const timer = setTimeout(onDone, 1000);
    return () => clearTimeout(timer);
  }, [onDone]);

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#062B22] text-white overflow-hidden"
      onClick={onDone}
      role="status"
      aria-label="Loading Milk Khata"
    >
      <img
        src={BRAND_ASSETS.splash}
        alt=""
        aria-hidden="true"
        referrerPolicy="no-referrer"
        className="absolute inset-0 w-full h-full object-cover opacity-50"
      />
      <div className="absolute inset-0 ledger-grid-bg opacity-40" />
      <div className="relative z-10 flex flex-col items-center text-center px-6">
        <div className="p-2.5 rounded-[26px] bg-white/10 ring-1 ring-white/20 backdrop-blur-sm">
          <MilkKhataLogo size={84} className="rounded-[18px]" />
        </div>
        <h1 className="font-display mt-7 text-3xl sm:text-4xl font-bold tracking-tight text-white">
          Milk Khata
        </h1>
        <div className="w-10 h-0.5 bg-[#D99126] my-3" />
        <p className="text-sm text-emerald-100/85">Poran Studio · Digital Ledger</p>
      </div>
    </div>
  );
}
