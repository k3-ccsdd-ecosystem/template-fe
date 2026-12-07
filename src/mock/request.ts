/**
 * API の呼び出しの結果を、成功と通信の失敗に分ける（画面仕様の「通信のエラー」。core の L158）。
 * 通信の失敗は、応答が無いとき（fetch が失敗した）と、エラー応答を受けたとき（ステータスによらない）。
 * 画面は、失敗なら failureMessage の文を、部品の型「違反時の表示」で契機の要素の近くに出す（CLAUDE.md の「通信のエラー」）。
 * エラー応答の error は応答の本文（be のエラー規約の形式）
 */
export type RequestResult<T> =
  | { ok: true; data: T; status: number }
  | { ok: false; reason: "no-response" }
  | { ok: false; reason: "error-response"; status: number; error: unknown };

/** openapi-fetch の呼び出し（client.GET など）の結果の形 */
type FetchResult<T> = { data?: T; error?: unknown; response: Response };

/**
 * 呼び出しを実行し、結果を返す。例外を投げない。
 * 例: const result = await request(() => client.GET("/todos"));
 */
export async function request<T>(call: () => Promise<FetchResult<T>>): Promise<RequestResult<T>> {
  let result: FetchResult<T>;
  try {
    result = await call();
  } catch {
    return { ok: false, reason: "no-response" };
  }
  const { response } = result;
  if (!response.ok || result.error !== undefined) {
    return { ok: false, reason: "error-response", status: response.status, error: result.error };
  }
  return { ok: true, data: result.data as T, status: response.status };
}

/** 通信のエラーの文（core の既定の表示: 「<操作>できませんでした」。操作は受け入れ条件の語） */
export function failureMessage(operation: string): string {
  return `${operation}できませんでした`;
}
