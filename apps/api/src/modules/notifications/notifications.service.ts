import crypto from 'node:crypto';
import type { NotificationDTO } from '@railverse/shared';

class NotificationsService {
  private readonly items: NotificationDTO[] = [
    {
      id: 'ntf-welcome',
      userId: 'usr-demo-traveler',
      channel: 'IN_APP',
      title: 'Welcome to Thar Heritage Express',
      message: 'Explore Coaches C3, E1 & H1 in real-time 3D before choosing your seat or cabin.',
      read: false,
      createdAt: new Date().toISOString(),
    },
  ];

  public addNotification(input: Omit<NotificationDTO, 'id' | 'read' | 'createdAt'>): NotificationDTO {
    const item: NotificationDTO = {
      ...input,
      id: `ntf-${crypto.randomUUID().slice(0, 8)}`,
      read: false,
      createdAt: new Date().toISOString(),
    };
    this.items.unshift(item);
    return item;
  }

  public listForUser(userId: string): NotificationDTO[] {
    return this.items.filter((i) => i.userId === userId || i.userId === 'guest');
  }

  public markRead(id: string): NotificationDTO | null {
    const target = this.items.find((i) => i.id === id);
    if (!target) return null;
    target.read = true;
    return target;
  }
}

export const notificationsService = new NotificationsService();
