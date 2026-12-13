const {
  validateRegisterInput,
  validateLoginInput,
  validateGoogleAuthInput,
} = require('../validators/authValidator');
const {
  registerUser,
  loginUser,
  authenticateWithGoogle,
} = require('../services/authService');

const handleControllerError = (res, error) => {
  const statusCode = error.statusCode || 500;
  const message = statusCode === 500 ? 'Internal server error' : error.message;

  return res.status(statusCode).json({
    success: false,
    message,
  });
};

const register = async (req, res) => {
  try {
    const validation = validateRegisterInput(req.body);
    if (!validation.isValid) {
      return res.status(400).json({
        success: false,
        message: validation.errors[0],
        errors: validation.errors,
      });
    }

    const user = await registerUser(validation.data);

    return res.status(201).json({
      success: true,
      message: 'User registered successfully',
      data: { user },
    });
  } catch (error) {
    return handleControllerError(res, error);
  }
};

const login = async (req, res) => {
  try {
    const validation = validateLoginInput(req.body);
    if (!validation.isValid) {
      return res.status(400).json({
        success: false,
        message: validation.errors[0],
        errors: validation.errors,
      });
    }

    const data = await loginUser(validation.data);

    return res.status(200).json({
      success: true,
      message: 'Login successful',
      data,
    });
  } catch (error) {
    return handleControllerError(res, error);
  }
};

const googleAuth = async (req, res) => {
  try {
    const validation = validateGoogleAuthInput(req.body);
    if (!validation.isValid) {
      return res.status(400).json({
        success: false,
        message: validation.errors[0],
        errors: validation.errors,
      });
    }

    const data = await authenticateWithGoogle(validation.data.credential);

    return res.status(200).json({
      success: true,
      message: 'Login successful',
      data,
    });
  } catch (error) {
    return handleControllerError(res, error);
  }
};

module.exports = {
  register,
  login,
  googleAuth,
};
