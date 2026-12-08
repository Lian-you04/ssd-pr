import React from 'react';
import { Link } from 'react-router-dom';

function NotFoundPage() {
  return (
    <div className="empty-state">
      <h1 style={{ marginTop: 0 }}>404 — Page Not Found</h1>
      <p>The page you requested does not exist or may have moved.</p>
      <Link to="/" className="btn btn-primary">
        Back to Home
      </Link>
    </div>
  );
}

export default NotFoundPage;
