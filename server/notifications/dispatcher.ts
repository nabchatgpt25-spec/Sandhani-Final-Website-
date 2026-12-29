import type { InternalNotification, NotificationChannel, NotificationChannelStatus } from '../../src/types.ts';

export interface NotificationDispatchPayload {
  userId: string;
  type: InternalNotification['type'];
  title: string;
  message: string;
  actionUrl?: string;
  entityId?: string;
  channels?: NotificationChannel[];
}

export interface NotificationDispatchOutcome {
  channel: NotificationChannel;
  delivered: boolean;
  configured: boolean;
  reason?: string;
}

export interface NotificationChannelAdapter {
  readonly channel: NotificationChannel;
  readonly label: string;
  isConfigured(): boolean;
  getStatusDetail(): string;
  send(payload: NotificationDispatchPayload): Promise<NotificationDispatchOutcome>;
}

/**
 * Returns honest runtime availability of each delivery channel.
 * External channels (Web Push, SMS, WhatsApp) are only marked active
 * once real provider credentials AND a live transport adapter are wired.
 */
export function getNotificationChannelStatuses(): NotificationChannelStatus[] {
  const webPushConfigured = Boolean(
    process.env.VAPID_PUBLIC_KEY?.trim() && process.env.VAPID_PRIVATE_KEY?.trim()
  );
  const smsConfigured = Boolean(
    process.env.SMS_API_URL?.trim() && process.env.SMS_API_KEY?.trim()
  );
  const whatsappConfigured = Boolean(
    process.env.WHATSAPP_PHONE_NUMBER_ID?.trim() && process.env.WHATSAPP_ACCESS_TOKEN?.trim()
  );

  return [
    {
      channel: 'in_app',
      label: 'In-App Alerts',
      configured: true,
      active: true,
      detail: 'Active — delivered directly to Sondhani inbox notifications.',
    },
    {
      channel: 'web_push',
      label: 'Web Push',
      configured: webPushConfigured,
      active: false,
      detail: webPushConfigured
        ? 'Credentials detected; push subscription transport not enabled yet.'
        : 'Not configured — planned for browser emergency alerts.',
    },
    {
      channel: 'sms',
      label: 'SMS Gateway',
      configured: smsConfigured,
      active: false,
      detail: smsConfigured
        ? 'Credentials detected; SMS transport adapter not enabled yet.'
        : 'Not configured — SMS alerts are not currently active.',
    },
    {
      channel: 'whatsapp',
      label: 'WhatsApp Business',
      configured: whatsappConfigured,
      active: false,
      detail: whatsappConfigured
        ? 'Credentials detected; WhatsApp template adapter not enabled yet.'
        : 'Not configured — WhatsApp alerts are not currently active.',
    },
  ];
}

export function createNotificationDispatcher(
  inAppSink: (payload: NotificationDispatchPayload) => Promise<void>
) {
  const adapters: NotificationChannelAdapter[] = [
    {
      channel: 'in_app',
      label: 'In-App Alerts',
      isConfigured: () => true,
      getStatusDetail: () => 'Active — delivered directly to Sondhani inbox notifications.',
      async send(payload) {
        await inAppSink(payload);
        return { channel: 'in_app', delivered: true, configured: true };
      },
    },
    {
      channel: 'web_push',
      label: 'Web Push',
      isConfigured: () =>
        Boolean(process.env.VAPID_PUBLIC_KEY?.trim() && process.env.VAPID_PRIVATE_KEY?.trim()),
      getStatusDetail: () => 'Web Push adapter ready to connect.',
      async send() {
        return {
          channel: 'web_push',
          delivered: false,
          configured: this.isConfigured(),
          reason: 'transport_not_enabled',
        };
      },
    },
    {
      channel: 'sms',
      label: 'SMS Gateway',
      isConfigured: () => Boolean(process.env.SMS_API_URL?.trim() && process.env.SMS_API_KEY?.trim()),
      getStatusDetail: () => 'SMS gateway adapter ready to connect.',
      async send() {
        return {
          channel: 'sms',
          delivered: false,
          configured: this.isConfigured(),
          reason: 'transport_not_enabled',
        };
      },
    },
    {
      channel: 'whatsapp',
      label: 'WhatsApp Business',
      isConfigured: () =>
        Boolean(
          process.env.WHATSAPP_PHONE_NUMBER_ID?.trim() && process.env.WHATSAPP_ACCESS_TOKEN?.trim()
        ),
      getStatusDetail: () => 'WhatsApp Business adapter ready to connect.',
      async send() {
        return {
          channel: 'whatsapp',
          delivered: false,
          configured: this.isConfigured(),
          reason: 'transport_not_enabled',
        };
      },
    },
  ];

  const adapterMap = new Map<NotificationChannel, NotificationChannelAdapter>(
    adapters.map((a) => [a.channel, a])
  );

  return {
    getStatuses: getNotificationChannelStatuses,
    async dispatch(payload: NotificationDispatchPayload): Promise<NotificationDispatchOutcome[]> {
      const requested: NotificationChannel[] =
        payload.channels && payload.channels.length > 0 ? payload.channels : ['in_app'];
      const outcomes: NotificationDispatchOutcome[] = [];

      for (const ch of requested) {
        const adapter = adapterMap.get(ch);
        if (!adapter) continue;
        try {
          outcomes.push(await adapter.send(payload));
        } catch (err) {
          outcomes.push({
            channel: ch,
            delivered: false,
            configured: adapter.isConfigured(),
            reason: err instanceof Error ? err.message : 'dispatch_failed',
          });
        }
      }
      return outcomes;
    },
  };
}
