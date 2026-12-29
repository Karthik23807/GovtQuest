const ApiError = require('../utils/api-error');
const authRepository = require('../modules/auth/auth.repository');
const { verifyAccessToken } = require('../modules/auth/auth.tokens');
const { getSessionCookieName, parseCookies } = require('../utils/cookies');

module.exports = async function authenticate(req, res, next) {
  const cookies = parseCookies(req.headers.cookie);
  const token = cookies[getSessionCookieName()];
  if (!token) {
    return next(new ApiError(401, 'AUTHENTICATION_REQUIRED', 'Please log in to continue.'));
  }

  let claims;
  try {
    claims = verifyAccessToken(token);
  } catch (error) {
    return next(error);
  }

  try {
    const user = await authRepository.findUserAuthById(claims.userId);
    if (!user || !user.isEmailVerified || claims.tokenVersion !== user.tokenVersion) {
      return next(new ApiError(401, 'INVALID_TOKEN', 'Your session is invalid or has expired.'));
    }
    req.auth = {
      userId: user.id,
      tokenVersion: user.tokenVersion,
      role: user.role ?? 'USER',
    };
    return next();
  } catch (error) {
    if (error?.code === 'P2023') {
      return next(new ApiError(401, 'INVALID_TOKEN', 'Your session is invalid or has expired.'));
    }
    return next(error);
  }
};
