import { useSyncExternalStore } from 'react';
import { platform } from '@platform';
import type { NotificationState } from './platform/types';

export const useNotificationState = (): NotificationState =>
  useSyncExternalStore(platform.notifier.subscribe, platform.notifier.state);
