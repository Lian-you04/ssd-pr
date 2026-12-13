export function isSafeImageUrl(url) {
  if (!url || typeof url !== 'string') {
    return false;
  }
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function getPasswordChecks(password = '') {
  return [
    {
      key: 'length',
      label: '8+ characters',
      valid: password.length >= 8 && password.length <= 128,
    },
    {
      key: 'upper',
      label: 'Uppercase letter',
      valid: /[A-Z]/.test(password),
    },
    {
      key: 'lower',
      label: 'Lowercase letter',
      valid: /[a-z]/.test(password),
    },
    {
      key: 'digit',
      label: 'Number',
      valid: /\d/.test(password),
    },
    {
      key: 'special',
      label: 'Special (@$!%*?&)',
      valid: /[@$!%*?&]/.test(password),
    },
  ];
}

export function validatePasswordStrength(password) {
  if (!password || password.length < 8 || password.length > 128) {
    return 'Password must be between 8 and 128 characters.';
  }
  const checks = getPasswordChecks(password);
  const allValid = checks.every((item) => item.valid);

  if (!allValid) {
    return 'Password must include uppercase, lowercase, number, and special character (@$!%*?&).';
  }
  return null;
}

export function extractErrorMessage(error, fallbackMessage = 'Something went wrong. Please try again.') {
  const data = error?.response?.data;
  if (!data) {
    return fallbackMessage;
  }
  if (Array.isArray(data.details) && data.details.length > 0) {
    return data.details.join(' ');
  }
  if (typeof data.error === 'string') {
    return data.error;
  }
  if (typeof data.error?.message === 'string') {
    return data.error.message;
  }
  if (typeof data.message === 'string') {
    return data.message;
  }
  return fallbackMessage;
}

export function isStubOrOfflineError(error) {
  if (!error?.response) {
    return true;
  }
  return error.response.status === 501;
}

export function formatCurrency(amount) {
  const numeric = Number(amount);
  if (Number.isNaN(numeric)) {
    return '$0.00';
  }
  return `$${numeric.toFixed(2)}`;
}
