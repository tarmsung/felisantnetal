import "server-only";
import type { NotificationProvider } from "./types";
import { consoleProvider } from "./consoleProvider";
import { baileysProvider } from "./baileysProvider";

export type { NotificationProvider, NotificationSendResult } from "./types";
export { renderTemplate } from "./template";
export { formatPhoneForWhatsapp } from "./phone";

export function getNotificationProvider(providerName: string | null | undefined): NotificationProvider {
  switch (providerName) {
    case "baileys":
      return baileysProvider;
    case "console":
    default:
      return consoleProvider;
  }
}
