/** Small request/response mocks so API handlers can be called like Vercel does. */
export function mockReqRes({ method = 'GET', url = '/api/test', query = {}, body = undefined, cookie = '' } = {}) {
  const req = {
    method,
    url,
    query,
    body,
    headers: cookie ? { cookie } : {},
  };

  const res = {
    statusCode: 200,
    headers: {},
    body: undefined,
    setHeader(name, value) { this.headers[name.toLowerCase()] = value; },
    getHeader(name) { return this.headers[name.toLowerCase()]; },
    status(code) { this.statusCode = code; return this; },
    json(data) { this.body = data; this.headers['content-type'] = 'application/json'; return this; },
    end() { return this; },
  };

  return { req, res };
}

export async function callHandler(handler, options = {}) {
  const { req, res } = mockReqRes(options);
  await handler(req, res);
  return {
    status: res.statusCode,
    body: res.body,
    setCookie: res.headers['set-cookie'] || '',
  };
}

/** Build a Cookie header from a Set-Cookie header value. */
export function cookieFrom(setCookie) {
  const match = String(setCookie || '').match(/([^=;]+=[^;]+)/);
  return match ? match[1] : '';
}
