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
    return {
      hasError: true,
      message: error.message || 'Đã xảy ra lỗi ngoài ý muốn.',
    };
  }

  override render() {
    if (this.state.hasError) {
      return (
        <main className="flex h-full w-full items-center justify-center bg-[#0b0e14] p-4 text-[#f4ede0]">
          <div className="gothic-panel max-w-md space-y-3 rounded-2xl p-6 text-center">
            <h1 className="font-display text-2xl font-bold text-[#d8a657]">
              Sự cố trò chơi
            </h1>
            <p className="text-xs leading-relaxed text-[#b9c1d1]">
              Ứng dụng gặp lỗi bất ngờ. Bạn có thể tải lại trang để bắt đầu ván mới.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="rounded-xl bg-[#c93138] px-5 py-2 text-xs font-bold text-white hover:bg-[#dc3c43]"
            >
              Tải lại trò chơi
            </button>
          </div>
        </main>
      );
    }

    return this.props.children;
  }
}
