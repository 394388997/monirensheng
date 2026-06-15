interface Env {
  BACKEND_URL: string;
}

const API_PREFIXES = ['/game', '/replay', '/admin', '/health'];

export const onRequest: PagesFunction<Env> = async (context) => {
  const { request, env } = context;
  const url = new URL(request.url);

  // 非 API 路径 → 交给 Pages 处理静态文件
  if (!API_PREFIXES.some(p => url.pathname.startsWith(p))) {
    return context.next();
  }

  const backendUrl = env.BACKEND_URL || 'http://localhost:8000';
  const backendReq = new Request(`${backendUrl}${url.pathname}${url.search}`, {
    method: request.method,
    headers: request.headers,
    body: request.method !== 'GET' && request.method !== 'HEAD' ? request.body : undefined,
  });
  backendReq.headers.delete('host');
  return fetch(backendReq);
};
