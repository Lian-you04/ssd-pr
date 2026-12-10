import React from 'react';
import { Link } from 'react-router-dom';

function PrivacyPolicyPage() {
  return (
    <div className="legal-card">
      <h1 className="page-title">Privacy Policy</h1>
      <p className="page-subtitle">Last updated: December 2026</p>

      <section className="legal-section">
        <h3>1. Information We Collect</h3>
        <p>
          When you create an account or place an order, we collect only the information required
          to fulfill your purchase: your full name, email address, encrypted password credentials,
          and delivery address.
        </p>
      </section>

      <section className="legal-section">
        <h3>2. How Your Credentials Are Protected</h3>
        <p>
          We never store plaintext passwords. Account passwords are protected using salted one-way
          cryptographic hashing before storage, and all account communications are designed to run
          over encrypted connections.
        </p>
      </section>

      <section className="legal-section">
        <h3>3. Cookies and Local Storage</h3>
        <p>
          We use strictly necessary HTTP-only session cookies to keep you signed in safely without
          exposing session tokens to third-party scripts. Browser local storage is used solely to
          remember your non-sensitive display theme preference. We do not use advertising or
          cross-site tracking cookies.
        </p>
      </section>

      <section className="legal-section">
        <h3>4. Order Data and Security Logs</h3>
        <p>
          Order history is accessible only to the account owner and authorized store staff for
          fulfillment and customer support. Failed sign-in attempts and administrative actions are
          logged without sensitive personal data to protect accounts against unauthorized access.
        </p>
      </section>

      <section className="legal-section">
        <h3>5. Your Rights</h3>
        <p>
          You may review your profile and order records at any time by signing into your account,
          or request account assistance and data removal through customer support.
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

export default PrivacyPolicyPage;
