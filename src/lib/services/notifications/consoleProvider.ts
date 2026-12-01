import type { NotificationProvider, NotificationSendResult } from "./types";

export const consoleProvider: NotificationProvider = {
  async send(to: string, body: string): Promise<NotificationSendResult> {
    console.log(`[consoleProvider] would send to ${to}:\n${body}`);
    return { success: true, providerMessageId: `console-${Date.now()}` };
  },
};
