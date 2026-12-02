export async function requestTodos(path = '', options = {}) {
  let response;
  try {
    response = await fetch('/api/todos' + path, {
      ...options,
      ...(options.body ? { headers: { 'Content-Type': 'application/json' } } : {}),
    });
  } catch {
    throw new Error('无法连接服务器，请稍后重试。');
  }
  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new Error(error.message || '请求失败（' + response.status + '），请重试。');
  }
  return response.status === 204 ? undefined : response.json();
}
