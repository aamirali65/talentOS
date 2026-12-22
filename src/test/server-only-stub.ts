/**
 * Stand-in for the `server-only` package in the unit suite.
 *
 * `server-only` throws unless it is resolved inside a Server Component bundle,
 * which makes any server module that imports it untestable with Vitest. The
 * alias in `vitest.config.ts` points here; `next build` still enforces the real
 * guard in the application.
 */
export {};
