import { Component, type ErrorInfo, type ReactNode } from 'react';

interface AppErrorBoundaryProps {
  children: ReactNode;
}

interface AppErrorBoundaryState {
  error: Error | null;
}

export class AppErrorBoundary extends Component<AppErrorBoundaryProps, AppErrorBoundaryState> {
  state: AppErrorBoundaryState = { error: null };

  static getDerivedStateFromError(error: Error): AppErrorBoundaryState {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('[miao] 界面渲染失败', error, info);
  }

  render() {
    if (this.state.error) {
      return (
        <main className="flex min-h-screen flex-col items-center justify-center gap-3 px-6 text-center">
          <p className="text-2xl font-extrabold text-ink">喵时界面走神了</p>
          <p className="max-w-md text-sm font-semibold text-muted">
            这个页面暂时没能正常显示，请重新加载；如果仍然失败，可以关闭窗口后重新打开应用。
          </p>
          <button
            type="button"
            className="rounded-full border-2 border-ink bg-orange px-4 py-2 text-sm font-extrabold text-ink shadow-sticker-sm"
            onClick={() => {
              window.location.reload();
            }}
          >
            重新加载
          </button>
        </main>
      );
    }
    return this.props.children;
  }
}
