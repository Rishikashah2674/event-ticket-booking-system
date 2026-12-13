const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const normalizeEmail = (email) =>
  typeof email === 'string' ? email.trim().toLowerCase() : '';

const validateRegisterInput = (body = {}) => {
  const errors = [];

  const name = typeof body.name === 'string' ? body.name.trim() : '';
  const email = normalizeEmail(body.email);
  const password = typeof body.password === 'string' ? body.password : '';

  if (!name) {
    errors.push('Name is required');
  }

  if (!email) {
    errors.push('Email is required');
  } else if (!EMAIL_REGEX.test(email)) {
    errors.push('Invalid email format');
  }

  if (!password) {
    errors.push('Password is required');
  } else if (password.length < 8) {
    errors.push('Password must be at least 8 characters long');
  }

  return {
    isValid: errors.length === 0,
    errors,
    data: { name, email, password },
  };
};

const validateLoginInput = (body = {}) => {
  const errors = [];

  const email = normalizeEmail(body.email);
  const password = typeof body.password === 'string' ? body.password : '';

  if (!email) {
    errors.push('Email is required');
  } else if (!EMAIL_REGEX.test(email)) {
    errors.push('Invalid email format');
  }

  if (!password) {
    errors.push('Password is required');
  }

  return {
    isValid: errors.length === 0,
    errors,
    data: { email, password },
  };
};

const validateGoogleAuthInput = (body = {}) => {
  const credential =
    typeof body.credential === 'string'
      ? body.credential.trim()
      : typeof body.idToken === 'string'
        ? body.idToken.trim()
        : '';

  if (!credential) {
    return {
      isValid: false,
      errors: ['Google ID token is required'],
      data: { credential: '' },
    };
  }

  return {
    isValid: true,
    errors: [],
    data: { credential },
  };
};

module.exports = {
  validateRegisterInput,
  validateLoginInput,
  validateGoogleAuthInput,
};
