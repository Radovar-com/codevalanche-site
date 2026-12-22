import { AccountError } from "./accountContract.ts";
// Supabase recovery uses OTP, not a reliably distinct recovery claim. Conservatively restrict
// OTP/invite/signup/magiclink sessions until a fresh primary password/OAuth sign-in is proven.
export function isRestrictedRecovery(claims: any) {
  const methods = Array.isArray(claims?.amr) ? claims.amr : [];
  return !methods.some((m: any) =>
    ["password", "oauth", "sso/saml"].includes(m.method)
  );
}
// A session the installed app got by signing in through the browser. Auth marks
// it with its own method, never "password" or "oauth", so without this it reads
// as a recovery session and the app cannot save a name or send feedback.
export function isAppSession(claims: any) {
  const methods = Array.isArray(claims?.amr) ? claims.amr : [];
  return typeof claims?.client_id === "string" && claims.client_id.length > 0 &&
    methods.some((m: any) => m.method === "oauth_provider/authorization_code") &&
    methods.every((m: any) =>
      ["oauth_provider/authorization_code", "totp"].includes(m.method)
    );
}
export function assertRecoveryOperation(claims: any, operation: string) {
  if (
    isRestrictedRecovery(claims) &&
    ![
      "account.overview",
      "get-account",
      "security.activity",
      "sign-out-current",
    ].includes(operation)
  ) throw new AccountError("recovery_restricted", 403);
}
