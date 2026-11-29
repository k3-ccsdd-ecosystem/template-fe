/** BE の URL。設定値 VITE_API_BASE_URL で受け取り、無ければ手元で起動した BE */
export const apiBaseUrl: string = import.meta.env.VITE_API_BASE_URL ?? "http://localhost:3000";
