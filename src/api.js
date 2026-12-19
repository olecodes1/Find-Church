export async function api(endpoint, options = {}) {
  const response = await fetch(`/api/${endpoint}`, options);
  let data = null;
  const text = await response.text();
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = null;
  }
  if (!response.ok) {
    throw new Error((data && data.error) || `HTTP error ${response.status}`);
  }
  return data;
}

export function jsonRequest(method, body) {
  return {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  };
}

export async function getStatistics(type = 'overview', params = {}) {
  let query = `type=${encodeURIComponent(type)}`;
  for (const [key, value] of Object.entries(params)) {
    if (value !== null && value !== undefined && value !== '') {
      query += `&${encodeURIComponent(key)}=${encodeURIComponent(value)}`;
    }
  }
  return await api(`statistics?${query}`);
}
