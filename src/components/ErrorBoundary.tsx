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
      <div className="min-h-screen flex items-center justify-center bg-[#F6F9F7] dark:bg-[#09110E] p-6">
        <div className="w-full max-w-md rounded-2xl border border-[#E0E8E3] dark:border-[#1C2F27] bg-white dark:bg-[#101C17] p-8 text-center">
          <img
            src={BRAND_ASSETS.logo}
            alt="Milk Khata"
            className="w-16 h-16 rounded-2xl mx-auto mb-5 object-cover"
          />
          <h1 className="text-xl font-semibold text-[#111D18] dark:text-[#ECF3EF]">
            Something went wrong
          </h1>
          <p className="mt-2 text-sm text-[#4F6359] dark:text-[#9BB0A5] leading-relaxed">
            Your saved entries are safe on this device. Reload the app to continue.
          </p>
          <p className="mt-4 text-xs font-mono text-[#6B7E74] dark:text-[#7D9488] bg-[#F6F9F7] dark:bg-[#09110E] rounded-lg p-3 break-words text-left">
            {this.state.message.slice(0, 260)}
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-6 w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#0B5E42] hover:bg-[#084732] text-white font-medium text-sm transition-colors cursor-pointer"
          >
            <RefreshCw className="w-4 h-4" />
            Reload Milk Khata
          </button>
        </div>
      </div>
    );
  }
}
