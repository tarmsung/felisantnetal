export const supabaseCookieOptions = {
  secure: (process.env.NEXT_PUBLIC_APP_URL ?? "").startsWith("https://"),
};
