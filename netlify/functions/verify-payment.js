// Netlify Function: verify-payment
// Verifies the Razorpay payment signature using HMAC SHA256 (key_secret kept on server).
// Endpoint: /api/verify-payment

const crypto = require('crypto');

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'Content-Type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Content-Type': 'application/json'
};

exports.handler = async (event) => {
  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 204, headers: corsHeaders, body: '' };
  }

  if (event.httpMethod !== 'POST') {
    return {
      statusCode: 405,
      headers: corsHeaders,
      body: JSON.stringify({ error: 'Method not allowed' })
    };
  }

  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  if (!keySecret) {
    return {
      statusCode: 500,
      headers: corsHeaders,
      body: JSON.stringify({ error: 'Server not configured' })
    };
  }

  let body;
  try {
    body = JSON.parse(event.body || '{}');
  } catch (e) {
    return {
      statusCode: 400,
      headers: corsHeaders,
      body: JSON.stringify({ error: 'Invalid JSON' })
    };
  }

  const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = body;

  if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
    return {
      statusCode: 400,
      headers: corsHeaders,
      body: JSON.stringify({ error: 'Missing payment fields' })
    };
  }

  // Razorpay signature verification:
  //   expected = HMAC_SHA256(order_id + "|" + payment_id, key_secret)
  const payload = `${razorpay_order_id}|${razorpay_payment_id}`;
  const expectedSignature = crypto
    .createHmac('sha256', keySecret)
    .update(payload)
    .digest('hex');

  // Use timing-safe comparison
  const sigBuffer = Buffer.from(razorpay_signature, 'utf8');
  const expBuffer = Buffer.from(expectedSignature, 'utf8');

  let valid = false;
  if (sigBuffer.length === expBuffer.length) {
    valid = crypto.timingSafeEqual(sigBuffer, expBuffer);
  }

  if (!valid) {
    console.warn('Signature mismatch for order', razorpay_order_id);
    return {
      statusCode: 400,
      headers: corsHeaders,
      body: JSON.stringify({ verified: false, error: 'Invalid signature' })
    };
  }

  // Optionally: log the successful payment, send confirmation email, etc.
  // For a donation flow, just acknowledge.
  return {
    statusCode: 200,
    headers: corsHeaders,
    body: JSON.stringify({
      verified: true,
      paymentId: razorpay_payment_id,
      orderId: razorpay_order_id,
      message: 'Thank you for your support!'
    })
  };
};
