const crypto = require('crypto');

function generateIdempotencyKey(prefix = 'tx') {
  return `${prefix}_${crypto.randomUUID()}`;
}

function generateReferenceId(prefix = 'REF') {
  const stamp = Date.now().toString(36).toUpperCase();
  const rand = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `${prefix}-${stamp}-${rand}`;
}

module.exports = { generateIdempotencyKey, generateReferenceId };
