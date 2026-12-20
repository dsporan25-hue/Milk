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
      <div className="min-h-screen flex items-center justify-center bg-[#F5F6FA] dark:bg-[#0B0F1E] p-6">
        <div className="w-full max-w-md rounded-2xl border border-[#DFE3EE] dark:border-[#222B4A] bg-white dark:bg-[#12182D] p-8 text-center">
          <img
            src={BRAND_ASSETS.logo}
            alt="Milk Khata"
            className="w-16 h-16 rounded-2xl mx-auto mb-5 object-cover border border-[#DFE3EE]/60 dark:border-[#222B4A]"
          />
          <h1 className="font-display text-xl font-bold text-[#11182E] dark:text-[#EEF0F7]">
            Something went wrong
          </h1>
          <p className="mt-2 text-sm text-[#5C6782] dark:text-[#93A0C2] leading-relaxed">
            Your saved entries are safe on this device. Reload the app to continue.
          </p>
          <p className="mt-4 text-xs font-mono text-[#5C6782] dark:text-[#93A0C2] bg-[#F5F6FA] dark:bg-[#0B0F1E] rounded-lg p-3 break-words text-left">
            {this.state.message.slice(0, 260)}
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-6 w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#1B2A59] hover:bg-[#142147] text-white font-semibold text-sm transition-colors cursor-pointer"
          >
            <RefreshCw className="w-4 h-4" />
            Reload Milk Khata
          </button>
        </div>
      </div>
    );
  }
}
