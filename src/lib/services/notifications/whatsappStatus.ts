import "server-only";

export interface WhatsAppConnectionStatus {
  reachable: boolean;
  connected: boolean;
  qr: string | null;
  error?: string;
}

export async function getWhatsAppConnectionStatus(): Promise<WhatsAppConnectionStatus> {
  const baseUrl = process.env.WHATSAPP_SERVICE_URL;
  const apiKey = process.env.WHATSAPP_SERVICE_API_KEY;
  if (!baseUrl || !apiKey) {
    return { reachable: false, connected: false, qr: null, error: "WhatsApp service is not configured." };
  }

  try {
    const response = await fetch(`${baseUrl}/status`, {
      headers: { Authorization: `Bearer ${apiKey}` },
      cache: "no-store",
    });
    if (!response.ok) {
      return { reachable: false, connected: false, qr: null, error: `whatsapp-service returned ${response.status}.` };
    }
    const data = (await response.json()) as { connected: boolean; qr: string | null };
    return { reachable: true, connected: data.connected, qr: data.qr };
  } catch (err) {
    return {
      reachable: false,
      connected: false,
      qr: null,
      error: err instanceof Error ? `Could not reach whatsapp-service: ${err.message}` : "Could not reach whatsapp-service.",
    };
  }
}

export async function logoutWhatsAppConnection(): Promise<{ success: boolean; error?: string }> {
  const baseUrl = process.env.WHATSAPP_SERVICE_URL;
  const apiKey = process.env.WHATSAPP_SERVICE_API_KEY;
  if (!baseUrl || !apiKey) {
    return { success: false, error: "WhatsApp service is not configured." };
  }

  try {
    const response = await fetch(`${baseUrl}/logout`, {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}` },
    });
    if (!response.ok) {
      return { success: false, error: `whatsapp-service returned ${response.status}.` };
    }
    return { success: true };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? `Could not reach whatsapp-service: ${err.message}` : "Could not reach whatsapp-service.",
    };
  }
}
