import { Component, type ErrorInfo, type ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  errorMessage: string | null;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { errorMessage: null };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { errorMessage: error.message || 'Unexpected rendering error.' };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('Clipadi UI error:', error, info);
  }

  private handleResetAndReload = () => {
    try {
      window.localStorage.removeItem('clipadi_funnel_config_v3');
      window.localStorage.removeItem('clipadi_funnel_progress_v2');
      window.sessionStorage.removeItem('clipadi_admin_unlocked_v1');
      window.sessionStorage.removeItem('clipadi_admin_passcode_v1');
    } catch {
      // Ignore storage errors
    }
    window.location.reload();
  };

  render() {
    if (this.state.errorMessage) {
      return (
        <div className="crimson-stage flex min-h-screen items-center justify-center px-4 text-white">
          <div className="max-w-md rounded-2xl border border-rose-400/35 bg-[#120407] p-6 text-center shadow-xl">
            <h1 className="text-lg font-bold text-white">Something went wrong</h1>
            <p className="mt-2 text-xs leading-relaxed text-rose-100/75">
              {this.state.errorMessage}
            </p>
            <button
              type="button"
              onClick={this.handleResetAndReload}
              className="mt-5 rounded-full bg-gradient-to-b from-white to-rose-200 px-5 py-2 text-xs font-bold text-neutral-950 transition hover:brightness-105"
            >
              Reset Cache &amp; Reload
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
