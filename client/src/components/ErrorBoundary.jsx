import { Component } from 'react';

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    console.error('Route error:', error, info);
  }

  render() {
    if (this.state.error) {
      return (
        <div className="min-h-screen flex flex-col items-center justify-center bg-[#F4F7FE] p-6 text-center">
          <h1 className="text-lg font-bold text-gray-900 mb-2">Something went wrong</h1>
          <p className="text-sm text-gray-500 mb-4 max-w-sm">
            This page failed to load. Please refresh or go back home.
          </p>
          <a
            href="/home"
            className="px-4 py-2 rounded-xl text-sm font-bold text-white bg-[#00A3FF]"
          >
            Go Home
          </a>
        </div>
      );
    }
    return this.props.children;
  }
}