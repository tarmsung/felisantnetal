export interface NotificationProvider {
  send(to: string, body: string): Promise<NotificationSendResult>;
}

export interface NotificationSendResult {
  success: boolean;
  providerMessageId?: string;
  error?: string;
}
