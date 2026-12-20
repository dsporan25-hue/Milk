import React, { useEffect } from 'react';
import { BRAND_ASSETS } from '../types';
import { MilkKhataLogo } from './BrandAvatar';

export function SplashScreen({ onDone }: { onDone: () => void }) {
  useEffect(() => {
    const timer = setTimeout(onDone, 1100);
    return () => clearTimeout(timer);
  }, [onDone]);

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#063727] text-white overflow-hidden"
      onClick={onDone}
      role="status"
      aria-label="Loading Milk Khata"
    >
      <img
        src={BRAND_ASSETS.splash}
        alt=""
        aria-hidden="true"
        className="absolute inset-0 w-full h-full object-cover opacity-55"
      />
      <div className="relative z-10 flex flex-col items-center text-center px-6">
        <div className="p-2 rounded-3xl bg-white/10 backdrop-blur-sm">
          <MilkKhataLogo size={88} className="rounded-2xl" />
        </div>
        <h1 className="mt-6 text-3xl font-bold tracking-tight text-white">Milk Khata</h1>
        <p className="mt-1.5 text-sm text-emerald-100/90">Poran Studio · Accounting</p>
      </div>
    </div>
  );
}
