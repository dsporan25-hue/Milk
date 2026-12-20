import React from 'react';
import { RefreshCw } from 'lucide-react';
import { BRAND_ASSETS } from '../types';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error?.message || 'An unexpected error occurred.',
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('[MilkKhata] UI ErrorBoundary caught:', error, info.componentStack);
  }

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F4F6F5] dark:bg-[#08100D] p-6">
        <div className="w-full max-w-md rounded-2xl border border-[#DCE3DF] dark:border-[#1B2D26] bg-white dark:bg-[#0E1A15] p-8 text-center">
          <img
            src={BRAND_ASSETS.logo}
            alt="Milk Khata"
            className="w-16 h-16 rounded-2xl mx-auto mb-5 object-cover border border-[#DCE3DF]/60 dark:border-[#1B2D26]"
          />
          <h1 className="font-display text-xl font-bold text-[#0E1B16] dark:text-[#EDF4F0]">
            Something went wrong
          </h1>
          <p className="mt-2 text-sm text-[#5A7065] dark:text-[#8CA397] leading-relaxed">
            Your saved entries are safe on this device. Reload the app to continue.
          </p>
          <p className="mt-4 text-xs font-mono text-[#5A7065] dark:text-[#8CA397] bg-[#F4F6F5] dark:bg-[#08100D] rounded-lg p-3 break-words text-left">
            {this.state.message.slice(0, 260)}
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-6 w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#0A4D3C] hover:bg-[#073A2D] text-white font-semibold text-sm transition-colors cursor-pointer"
          >
            <RefreshCw className="w-4 h-4" />
            Reload Milk Khata
          </button>
        </div>
      </div>
    );
  }
}
