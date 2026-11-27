const FALLBACK_GAS_URL =
  process.env.VITE_GAS_WEB_APP_URL ||
  process.env.GAS_WEB_APP_URL ||
  'https://script.google.com/macros/s/AKfycbzzwKCUpI06spA86rLRU0JAg4jCX7vt7YGfm42UbRV5V59K-gnEjDywjmNSNrkPG3xk/exec';

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  try {
    let params = {};
    let targetUrl = FALLBACK_GAS_URL;

    if (req.method === 'POST') {
      const body =
        typeof req.body === 'string'
          ? JSON.parse(req.body || '{}')
          : (req.body || {});
      const { webAppUrl, ...rest } = body;
      params = rest;
      if (webAppUrl && String(webAppUrl).trim()) {
        targetUrl = String(webAppUrl).trim();
      }
    } else if (req.method === 'GET') {
      const { webAppUrl, ...rest } = req.query || {};
      params = rest;
      if (webAppUrl && String(webAppUrl).trim()) {
        targetUrl = String(webAppUrl).trim();
      }
    } else {
      return res.status(405).json({
        success: false,
        message: 'Method not allowed.'
      });
    }

    const searchParams = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        searchParams.append(key, String(value));
      }
    });

    const queryString = searchParams.toString();
    const requestUrl = queryString
      ? `${targetUrl}${targetUrl.includes('?') ? '&' : '?'}${queryString}`
      : targetUrl;

    const gasResponse = await fetch(requestUrl, {
      method: 'GET',
      redirect: 'follow'
    });

    const responseText = await gasResponse.text();

    try {
      const jsonData = JSON.parse(responseText);
      return res.status(200).json(jsonData);
    } catch {
      return res.status(200).json({
        success: false,
        message: 'Invalid JSON response from Google Apps Script.',
        rawPreview: responseText.slice(0, 300)
      });
    }
  } catch (error) {
    return res.status(502).json({
      success: false,
      message: error?.message || 'Proxy failed to reach Google Apps Script.'
    });
  }
}
