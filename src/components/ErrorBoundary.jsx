import { Component } from "react";
import { RefreshCw } from "lucide-react";

/**
 * Last line of defence. A render error anywhere below this shows a recoverable
 * screen instead of a blank white page — which is what a student would
 * otherwise see, with no idea whether it was them or us.
 */
export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    console.error("[Elevate] Unhandled render error:", error, info?.componentStack);
  }

  render() {
    if (!this.state.error) return this.props.children;

    return (
      <div className="min-h-screen grid place-items-center p-6 bg-paper">
        <div className="max-w-md text-center">
          <div className="text-5xl mb-5">🛠️</div>
          <h1 className="text-2xl mb-3">Something went wrong on our side</h1>
          <p className="text-sm text-ink-500 leading-relaxed mb-6">
            Sorry about that. Reloading usually fixes it. If it keeps happening, email us and we'll get straight on it.
          </p>
          <div className="flex gap-2.5 justify-center">
            <button
              onClick={() => window.location.reload()}
              className="inline-flex items-center gap-2 h-11 px-5 rounded-[var(--radius-md)] bg-brand-600 text-white text-sm font-semibold hover:bg-brand-700"
            >
              <RefreshCw size={16} /> Reload the page
            </button>
            <a
              href="/"
              className="inline-flex items-center h-11 px-5 rounded-[var(--radius-md)] border border-line text-sm font-semibold text-ink-600 hover:bg-white"
            >
              Back to home
            </a>
          </div>
          {import.meta.env.DEV && (
            <pre className="mt-8 text-left text-[11px] bg-ink-900 text-ink-100 p-4 rounded-[var(--radius-md)] overflow-auto max-h-60">
              {String(this.state.error?.stack || this.state.error)}
            </pre>
          )}
        </div>
      </div>
    );
  }
}
