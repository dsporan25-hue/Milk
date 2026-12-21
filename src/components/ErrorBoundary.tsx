import React, { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    errorMessage: '',
  };

  public static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      errorMessage: error.message || 'অ্যাপ্লিকেশনে একটি অপ্রত্যাশিত সমস্যা হয়েছে।',
    };
  }

  public componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('[PoranGolpoAI] Uncaught UI error:', error, info);
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-[#09090B] p-6 text-[#FAFAFA]">
          <div className="w-full max-w-md rounded-xl border border-[#27272F] bg-[#111115] p-6 text-center">
            <h1 className="font-display text-2xl font-bold tracking-wide text-[#EF4444]">
              PORAN GOLPO AI
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-[#A1A1AA]">
              একটি অপ্রত্যাশিত ত্রুটি দেখা দিয়েছে। আপনার সংরক্ষিত গল্প ও মাঙ্গা বই নিরাপদ আছে।
            </p>
            <p className="mt-2 rounded bg-[#09090B] p-2.5 text-xs text-[#FCA5A5]">
              {this.state.errorMessage}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-5 min-h-[42px] rounded-lg bg-[#EF4444] px-6 text-sm font-semibold text-white hover:bg-[#DC2626]"
            >
              পুনরায় চালু করুন
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
