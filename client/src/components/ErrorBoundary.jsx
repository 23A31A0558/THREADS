import React from 'react';

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      errorMessage: error?.message || 'An unexpected rendering error occurred.',
    };
  }

  componentDidCatch(error, errorInfo) {
    console.error('THREADS UI ErrorBoundary caught an error:', error, errorInfo);
  }

  handleRetry = () => {
    this.setState({ hasError: false, errorMessage: '' });
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#FAF9F6] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white border border-[#E9E8E3] rounded-2xl shadow-sm p-8 text-center">
            <div className="w-12 h-12 rounded-full bg-red-50 text-red-600 flex items-center justify-center mx-auto mb-4 text-xl font-bold">
              !
            </div>
            <h2 className="text-xl font-semibold text-[#292B2C]">Something went wrong</h2>
            <p className="text-sm text-[#77736D] mt-2">
              {this.state.errorMessage}
            </p>
            <div className="mt-6 flex items-center justify-center gap-3">
              <button
                onClick={this.handleRetry}
                className="px-4 py-2 rounded-lg bg-[#879078] text-white text-sm font-medium hover:opacity-90 transition"
              >
                Reload Page
              </button>
              <button
                onClick={() => {
                  this.setState({ hasError: false, errorMessage: '' });
                  window.location.href = '/dashboard';
                }}
                className="px-4 py-2 rounded-lg border border-[#E9E8E3] text-[#292B2C] text-sm font-medium hover:bg-[#F5F2EC] transition"
              >
                Go to Dashboard
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

