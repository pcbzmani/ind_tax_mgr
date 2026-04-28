// Netlify Function: create-order
// Creates a Razorpay order on the server (keeps key_secret off the client).
// Endpoint: /api/create-order  (mapped via netlify.toml)

const Razorpay = require('razorpay');

const ALLOWED_METHODS = ['POST', 'OPTIONS'];

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'Content-Type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Content-Type': 'application/json'
};

exports.handler = async (event) => {
  // CORS preflight
  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 204, headers: corsHeaders, body: '' };
  }

  if (!ALLOWED_METHODS.includes(event.httpMethod)) {
    return {
      statusCode: 405,
      headers: corsHeaders,
      body: JSON.stringify({ error: 'Method not allowed' })
    };
  }

  // Validate environment configuration
  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;

  if (!keyId || !keySecret) {
    return {
      statusCode: 500,
      headers: corsHeaders,
      body: JSON.stringify({
        error: 'Razorpay keys are not configured. Set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in Netlify environment variables.'
      })
    };
  }

  // Parse request body
  let body;
  try {
    body = JSON.parse(event.body || '{}');
  } catch (e) {
    return {
      statusCode: 400,
      headers: corsHeaders,
      body: JSON.stringify({ error: 'Invalid JSON body' })
    };
  }

  // Validate amount (in INR rupees, will convert to paise)
  const amountRupees = Number(body.amount);
  if (!Number.isFinite(amountRupees) || amountRupees < 10) {
    return {
      statusCode: 400,
      headers: corsHeaders,
      body: JSON.stringify({ error: 'Minimum donation is Rs 10' })
    };
  }
  if (amountRupees > 100000) {
    return {
      statusCode: 400,
      headers: corsHeaders,
      body: JSON.stringify({ error: 'Amount exceeds maximum (Rs 1,00,000). Use bank transfer for larger contributions.' })
    };
  }

  const amountPaise = Math.round(amountRupees * 100);

  // Optional: capture user-supplied notes (no PII required)
  const notes = {
    purpose: 'ITR Assistant Support',
    name: (body.name || '').toString().slice(0, 100),
    email: (body.email || '').toString().slice(0, 100)
  };

  try {
    const razorpay = new Razorpay({
      key_id: keyId,
      key_secret: keySecret
    });

    const order = await razorpay.orders.create({
      amount: amountPaise,
      currency: 'INR',
      receipt: `donation_${Date.now()}`,
      notes,
      payment_capture: 1
    });

    return {
      statusCode: 200,
      headers: corsHeaders,
      body: JSON.stringify({
        orderId: order.id,
        amount: order.amount,
        currency: order.currency,
        keyId: keyId  // public — safe to send to client
      })
    };
  } catch (err) {
    console.error('Razorpay order creation failed:', err);
    return {
      statusCode: 502,
      headers: corsHeaders,
      body: JSON.stringify({
        error: 'Failed to create payment order',
        details: err && err.error ? err.error.description : (err.message || 'Unknown error')
      })
    };
  }
};
