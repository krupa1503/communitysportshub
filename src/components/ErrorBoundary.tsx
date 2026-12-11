import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    let message = error?.message || 'An unexpected interface error occurred.';
    try {
      const parsed = JSON.parse(message) as { error?: string; operationType?: string; path?: string };
      if (parsed && typeof parsed.error === 'string') {
        message = parsed.error.includes('Missing or insufficient permissions')
          ? `Permission denied while trying to ${parsed.operationType || 'access'} ${parsed.path || 'cloud data'}. Please ensure you are signed in with the required role.`
          : parsed.error;
      }
    } catch {
      // plain error string
    }
    return {
      hasError: true,
      message,
    };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-neutral-50 flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white border border-neutral-200 rounded-xl p-6 text-center space-y-4">
            <h1 className="font-display text-3xl font-bold text-neutral-900">
              Something Went Wrong
            </h1>
            <p className="text-sm text-neutral-600">{this.state.message}</p>
            <button
              type="button"
              onClick={() => window.location.assign('/')}
              className="px-5 py-2.5 bg-forest-900 text-white text-sm font-semibold rounded-lg hover:bg-forest-800 cursor-pointer"
            >
              Return Home
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
