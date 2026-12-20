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
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#0B1B3C] text-white overflow-hidden"
      onClick={onDone}
      role="status"
      aria-label="Loading Milk Khata"
    >
      <img
        src={BRAND_ASSETS.splash}
        alt=""
        aria-hidden="true"
        referrerPolicy="no-referrer"
        className="absolute inset-0 w-full h-full object-cover opacity-80"
      />
      <div className="absolute inset-0 bg-gradient-to-b from-[#0B1B3C]/55 via-transparent to-[#0B1B3C]/65" />
      <div className="relative z-10 flex flex-col items-center text-center px-6 -mt-12">
        <div className="p-2.5 rounded-[28px] bg-[#122142]/85 ring-1 ring-[#F09A2E]/45 backdrop-blur-md">
          <MilkKhataLogo size={88} className="rounded-[20px]" />
        </div>
        <h1 className="font-display mt-7 text-3xl sm:text-4xl font-bold tracking-tight text-white">
          Milk Khata
        </h1>
        <div className="w-12 h-0.5 bg-[#F09A2E] my-3.5 rounded-full" />
        <p className="text-sm text-indigo-100/85 tracking-wide">Poran Studio · Digital Ledger</p>
      </div>
    </div>
  );
}
