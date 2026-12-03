export async function printVersion() {
  console.info('[todo101] 前端提交：' + (import.meta.env.VITE_FRONTEND_COMMIT || 'local'));
  try {
    const response = await fetch('/api/version', { cache: 'no-store' });
    if (!response.ok) throw new Error('版本接口请求失败');
    const { version, commit } = await response.json();
    if (typeof version !== 'string' || typeof commit !== 'string') {
      throw new Error('版本信息格式无效');
    }
    console.info(`[todo101] 后端版本：${version}，提交：${commit}`);
  } catch {
    console.warn('[todo101] 后端版本获取失败，不影响待办功能。');
  }
}
