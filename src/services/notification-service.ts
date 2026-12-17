import { mockNotifications } from '@/data/mock-appointments';
import type { AppNotification } from '@/types';
import { simulate } from './api';
import { collection } from './storage';

const store = collection<AppNotification>('notifications', mockNotifications);

export const notificationService = {
  forUser: (userId: string) =>
    simulate(() =>
      store
        .all()
        .filter((n) => n.userId === userId)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    ),
  markAllRead: (userId: string) =>
    simulate(() => store.save(store.all().map((n) => (n.userId === userId ? { ...n, read: true } : n)))),
  markRead: (id: string) => simulate(() => store.save(store.all().map((n) => (n.id === id ? { ...n, read: true } : n)))),
  push: (userId: string, text: string, href: string) => {
    store.save([{ id: `n-${Date.now()}`, userId, text, href, createdAt: new Date().toISOString(), read: false }, ...store.all()]);
  },
};
