import React from 'react';

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  handleReload = () => {
    this.setState({ hasError: false });
    window.location.assign('/');
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="main-container">
          <div className="empty-state">
            <h2 style={{ marginTop: 0 }}>Something went wrong</h2>
            <p>An unexpected display error occurred. Your account and cart remain safe.</p>
            <button type="button" className="btn btn-primary" onClick={this.handleReload}>
              Return to Home
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
