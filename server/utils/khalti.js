const { Agent, request } = require('undici');

const khaltiAgent = new Agent({ connect: { timeout: 30000 } });
const CONNECT_ERROR_CODES = new Set([
  'UND_ERR_CONNECT_TIMEOUT',
  'ETIMEDOUT',
  'EAI_AGAIN',
  'ENOTFOUND',
  'ECONNREFUSED',
  'ENETUNREACH',
  'EHOSTUNREACH',
]);

function getErrorCode(error) {
  let current = error;
  while (current) {
    if (typeof current.code === 'string') return current.code;
    current = current.cause;
  }
  return '';
}

function getKhaltiErrorResponse(error, unreachableMessage = 'Khalti is currently unreachable. Please try again in a moment.') {
  const unreachable = CONNECT_ERROR_CODES.has(getErrorCode(error));
  return {
    error: unreachable ? unreachableMessage : 'Payment gateway error. Please try again.',
    code: unreachable ? 'KHALTI_UNREACHABLE' : 'KHALTI_ERROR',
  };
}

async function requestKhalti(url, options = {}, attempts = 3) {
  for (let attempt = 0; attempt < attempts; attempt++) {
    try {
      const { statusCode, body } = await request(url, {
        method: options.method || 'GET',
        headers: options.headers || {},
        body: options.body,
        dispatcher: khaltiAgent,
        headersTimeout: 30000,
        bodyTimeout: 30000,
      });
      const data = await body.json().catch(() => ({}));
      return {
        ok: statusCode >= 200 && statusCode < 300,
        status: statusCode,
        json: async () => data,
      };
    } catch (error) {
      if (!CONNECT_ERROR_CODES.has(getErrorCode(error)) || attempt === attempts - 1) {
        throw error;
      }
      await new Promise((resolve) => setTimeout(resolve, 2000 * (attempt + 1)));
    }
  }
  throw new Error('Khalti request failed after retries');
}

module.exports = { requestKhalti, getKhaltiErrorResponse };
