export class StaticHostError extends Error {
  constructor() {
    super('STATIC_HOSTING');
    this.name = 'StaticHostError';
  }
}

export class ApiHttpError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiHttpError';
    this.status = status;
  }
}

export function isStaticHostResponse(res: Response): boolean {
  if (res.status === 404 || res.status === 405) return true;
  const ct = (res.headers.get('content-type') || '').toLowerCase();
  return !ct.includes('application/json');
}

export function isStaticHostFallback(err: unknown): boolean {
  if (err instanceof StaticHostError) return true;
  if (err instanceof TypeError) return true;
  if (err instanceof Error) {
    return err.message === 'STATIC_HOSTING' || err.message.includes('Failed to fetch');
  }
  return false;
}

export async function fetchApiJson<T>(
  input: string,
  init?: RequestInit
): Promise<T> {
  let res: Response;
  try {
    res = await fetch(input, init);
  } catch {
    throw new StaticHostError();
  }
  if (isStaticHostResponse(res)) {
    throw new StaticHostError();
  }
  const data = (await res.json()) as T & { error?: string };
  if (!res.ok) {
    throw new ApiHttpError(data.error || `Request failed (${res.status})`, res.status);
  }
  return data;
}
