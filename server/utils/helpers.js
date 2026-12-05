const ApiError = require('./ApiError');

/** Basic RFC-ish email check, good enough for form validation. */
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function isEmail(value) {
  return typeof value === 'string' && EMAIL_RE.test(value.trim());
}

/** Throw a 400 unless every named field has a non-empty value. */
function requireFields(body, fields) {
  const missing = fields.filter((field) => {
    const value = body?.[field];
    return value === undefined || value === null || String(value).trim() === '';
  });

  if (missing.length) {
    throw new ApiError(400, `Missing required field${missing.length > 1 ? 's' : ''}: ${missing.join(', ')}`);
  }
}

/** Ensure an id looks like a Mongo ObjectId before hitting the database. */
function assertObjectId(id, label = 'id') {
  if (!/^[a-f\d]{24}$/i.test(String(id))) {
    throw new ApiError(400, `Invalid ${label}`);
  }
}

function positiveNumber(value, label, { min = 0, max = Number.MAX_SAFE_INTEGER } = {}) {
  const number = Number(value);
  if (!Number.isFinite(number) || number < min || number > max) {
    throw new ApiError(400, `${label} must be a number between ${min} and ${max}`);
  }
  return number;
}

function clampInt(value, fallback, min, max) {
  const number = parseInt(value, 10);
  if (Number.isNaN(number)) return fallback;
  return Math.min(Math.max(number, min), max);
}

function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** Build a consistent money value (2 decimals) without floating point drift. */
function roundMoney(value) {
  return Math.round((Number(value) + Number.EPSILON) * 100) / 100;
}

module.exports = {
  isEmail,
  requireFields,
  assertObjectId,
  positiveNumber,
  clampInt,
  escapeRegex,
  roundMoney,
};
