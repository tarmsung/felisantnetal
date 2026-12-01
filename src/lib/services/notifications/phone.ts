export function formatPhoneForWhatsapp(
  rawPhone: string,
  defaultCountryCode: string,
): string | null {
  const digitsOnly = rawPhone.replace(/\D/g, "");
  if (!digitsOnly) return null;

  let normalized: string;
  if (digitsOnly.startsWith(defaultCountryCode)) {
    normalized = digitsOnly;
  } else if (digitsOnly.startsWith("0")) {
    normalized = `${defaultCountryCode}${digitsOnly.slice(1)}`;
  } else {
    normalized = `${defaultCountryCode}${digitsOnly}`;
  }

  if (normalized.length < 9 || normalized.length > 15) return null;

  return `${normalized}@s.whatsapp.net`;
}
