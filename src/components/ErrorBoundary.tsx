import React from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';

interface State {
  hasError: boolean;
  errorMessage: string;
  operationContext?: string;
}

interface Props {
  children: React.ReactNode;
}

export class ErrorBoundary extends React.Component<Props, State> {
  state: State = { hasError: false, errorMessage: '' };
  declare props: Readonly<Props>;

  constructor(props: Props) {
    super(props);
  }

  static getDerivedStateFromError(error: Error): State {
    let message = error.message || 'An unexpected application error occurred.';
    let operationContext: string | undefined;
    try {
      const parsed = JSON.parse(error.message);
      if (parsed && parsed.error) {
        message = parsed.error;
        operationContext = `${parsed.operationType?.toUpperCase() || 'OP'} on ${parsed.path || 'Firestore'}`;
      }
    } catch {
      // Plain error message
    }
    return { hasError: true, errorMessage: message, operationContext };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error('ERP ErrorBoundary caught:', error, info.componentStack);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#F4F6FA] flex items-center justify-center p-6">
          <div className="max-w-lg w-full bg-white border border-slate-200 rounded-xl p-6 shadow-sm space-y-4">
            <div className="flex items-center gap-3 text-rose-600">
              <AlertTriangle className="w-6 h-6 shrink-0" />
              <h2 className="text-lg font-bold font-display text-slate-900">
                Database Access or Runtime Issue
              </h2>
            </div>
            <p className="text-sm text-slate-600 leading-relaxed">
              {this.state.errorMessage}
            </p>
            {this.state.operationContext && (
              <p className="text-xs font-mono text-slate-500 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2">
                Context: {this.state.operationContext}
              </p>
            )}
            <div className="pt-2 flex items-center gap-3">
              <button
                onClick={() => window.location.reload()}
                className="inline-flex items-center gap-2 px-4 py-2 bg-[#3651D4] hover:bg-[#2B43B8] text-white text-sm font-medium rounded-lg transition-colors cursor-pointer"
              >
                <RefreshCw className="w-4 h-4" />
                Reload Workspace
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
