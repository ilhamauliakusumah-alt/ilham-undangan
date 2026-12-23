import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = { hasError: false };

  public static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Unhandled UI error:', error, errorInfo);
  }

  public render() {
    if (this.state.hasError) {
      return (
        <main className="min-h-screen bg-[var(--color-canvas)] flex items-center justify-center px-6 py-16">
          <div className="max-w-md text-center border-t border-b border-[var(--color-hairline)] py-10">
            <h1 className="font-serif text-3xl text-[var(--color-ink)] mb-3">
              Terjadi Kendala Sementara
            </h1>
            <p className="text-sm text-[var(--color-ink-muted)] leading-relaxed mb-6">
              Maaf, halaman tidak dapat dimuat dengan benar. Silakan muat ulang halaman ini untuk mencoba kembali.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="bg-[var(--color-sage)] hover:bg-[var(--color-sage-hover)] text-white px-6 py-2.5 text-sm font-medium rounded-sm transition-colors cursor-pointer"
            >
              Muat Ulang Halaman
            </button>
          </div>
        </main>
      );
    }
    return this.props.children;
  }
}
