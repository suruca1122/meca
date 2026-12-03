// Cliente mínimo, sin dependencias, de las APIs de Supabase (Auth y PostgREST) con la clave maestra.
// Solo para las funciones del servidor.

export type DbError = { code?: string; message: string };
export type Result<T> = { data: T | null; error: DbError | null };

export class Db {
  private url: string;
  private key: string;

  constructor(url: string, key: string) {
    this.url = url;
    this.key = key;
  }

  private headers(extra: Record<string, string> = {}): Record<string, string> {
    return { apikey: this.key, Authorization: `Bearer ${this.key}`, 'Content-Type': 'application/json', ...extra };
  }

  private async call<T>(path: string, init: RequestInit = {}): Promise<Result<T>> {
    const res = await fetch(`${this.url}${path}`, init);
    const text = await res.text();
    let body = null;
    try {
      body = text ? JSON.parse(text) : null;
    } catch {
      // Respuesta que no es JSON (p. ej. una página de error de un proxy).
      if (res.ok) return { data: null, error: { message: 'Respuesta no válida del servidor' } };
    }
    if (!res.ok) return { data: null, error: { code: body?.code ?? body?.error_code, message: body?.message ?? body?.msg ?? res.statusText } };
    return { data: body as T, error: null };
  }

  /** GET /rest/v1/<table>?<query> */
  select<T = Record<string, unknown>>(table: string, query: string): Promise<Result<T[]>> {
    return this.call<T[]>(`/rest/v1/${table}?${query}`, { headers: this.headers() });
  }

  async selectOne<T = Record<string, unknown>>(table: string, query: string): Promise<T | null> {
    const { data } = await this.select<T>(table, query);
    return data && data.length > 0 ? data[0] : null;
  }

  insert(table: string, row: Record<string, unknown>): Promise<Result<unknown>> {
    return this.call(`/rest/v1/${table}`, { method: 'POST', headers: this.headers({ Prefer: 'return=minimal' }), body: JSON.stringify(row) });
  }

  update(table: string, filter: string, patch: Record<string, unknown>): Promise<Result<unknown>> {
    return this.call(`/rest/v1/${table}?${filter}`, { method: 'PATCH', headers: this.headers({ Prefer: 'return=minimal' }), body: JSON.stringify(patch) });
  }

  remove(table: string, filter: string): Promise<Result<unknown>> {
    return this.call(`/rest/v1/${table}?${filter}`, { method: 'DELETE', headers: this.headers() });
  }

  /** Usuario de Auth al que pertenece un token de sesión. */
  async userFromToken(token: string): Promise<{ id: string } | null> {
    const res = await fetch(`${this.url}/auth/v1/user`, { headers: { apikey: this.key, Authorization: `Bearer ${token}` } });
    if (!res.ok) return null;
    const body = await res.json();
    return body?.id ? { id: body.id } : null;
  }

  createAuthUser(email: string, password: string): Promise<Result<{ id: string }>> {
    return this.call('/auth/v1/admin/users', { method: 'POST', headers: this.headers(), body: JSON.stringify({ email, password, email_confirm: true }) });
  }

  updateAuthUser(id: string, attrs: { password?: string; ban_duration?: string }): Promise<Result<unknown>> {
    return this.call(`/auth/v1/admin/users/${id}`, { method: 'PUT', headers: this.headers(), body: JSON.stringify(attrs) });
  }

  deleteAuthUser(id: string): Promise<Result<unknown>> {
    return this.call(`/auth/v1/admin/users/${id}`, { method: 'DELETE', headers: this.headers() });
  }
}
