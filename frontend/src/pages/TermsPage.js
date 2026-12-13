import React from 'react';
import { Link } from 'react-router-dom';

function TermsPage() {
  return (
    <div className="legal-card">
      <h1 className="page-title">User Agreement</h1>
      <p className="page-subtitle">Last updated: December 2026</p>

      <section className="legal-section">
        <h3>1. Account Responsibility</h3>
        <p>
          By registering an account, you agree to provide accurate contact and delivery details
          and to keep your password confidential. To protect your account, repeated failed sign-in
          attempts automatically trigger a temporary security lockout.
        </p>
      </section>

      <section className="legal-section">
        <h3>2. Orders, Pricing, and Availability</h3>
        <p>
          Product availability and final order totals are verified at the time of checkout. If an
          item becomes unavailable before confirmation, your order will not be charged or placed
          until stock is confirmed.
        </p>
      </section>

      <section className="legal-section">
        <h3>3. Acceptable Use</h3>
        <p>
          Customers agree not to misuse store forms, submit automated scraping or flooding
          requests, attempt unauthorized access to other customer accounts, or interfere with
          normal store operations.
        </p>
      </section>

      <section className="legal-section">
        <h3>4. Shipping and Cancellations</h3>
        <p>
          Orders move through pending, processing, shipped, and delivered stages. Cancellation
          requests can be processed while an order remains in pending status prior to dispatch.
        </p>
      </section>

      <div style={{ marginTop: '24px' }}>
        <Link to="/products" className="btn btn-secondary btn-sm">
          &larr; Return to Store
        </Link>
      </div>
    </div>
  );
}

export default TermsPage;
