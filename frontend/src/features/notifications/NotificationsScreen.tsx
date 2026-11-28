import { router } from 'expo-router';
import { Bell } from 'lucide-react-native';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  FlatList,
  Platform,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
  type ListRenderItem,
} from 'react-native';

import { AppHeader } from '@/components/common/AppHeader';
import { EmptyState } from '@/components/common/EmptyState';
import { FilterChip } from '@/components/common/FilterChip';
import { Screen } from '@/components/common/Screen';
import { NotificationItem } from '@/components/notifications/NotificationItem';
import { useNotificationsStore, selectUnreadCount } from '@/store/notificationsStore';
import { notificationsService } from '@/services/notificationsService';
import { useToastStore } from '@/store/toastStore';
import { useTheme } from '@/theme';
import { getErrorMessage } from '@/utils/errors';
import type {
  AppNotification,
  NotificationTarget,
  NotificationType,
} from '@/types';

type NotificationFilter = 'all' | 'order' | 'listing';

type FilterOption = {
  label: string;
  value: NotificationFilter;
};

type EmptyStateCopy = {
  title: string;
  description: string;
  actionLabel: string;
  onAction: () => void;
};

const FILTERS: readonly FilterOption[] = [
  { label: 'All', value: 'all' },
  { label: 'Orders', value: 'order' },
  { label: 'Listings', value: 'listing' },
];

const LISTING_TYPES: readonly NotificationType[] = ['listing', 'price'];

const EMPTY_STATES: Record<NotificationFilter, EmptyStateCopy> = {
  all: {
    title: 'No notifications yet',
    description:
      'Updates about your orders, listings, and price drops will appear here.',
    actionLabel: 'Browse listings',
    onAction: () => router.push('/listing'),
  },
  order: {
    title: 'No order updates yet',
    description:
      'Updates about your buy requests and sales will show up here.',
    actionLabel: 'Browse listings',
    onAction: () => router.push('/listing'),
  },
  listing: {
    title: 'No listing updates',
    description: 'Price drops and activity on your listings will appear here.',
    actionLabel: 'View my listings',
    onAction: () => router.push('/profile/listings'),
  },
};

function matchesFilter(
  notification: AppNotification,
  filter: NotificationFilter,
): boolean {
  if (filter === 'all') return true;
  if (filter === 'order') return notification.type === 'order';
  return LISTING_TYPES.includes(notification.type);
}

function navigateToTarget(target: NotificationTarget): void {
  switch (target.type) {
    case 'orders':
      router.push('/(tabs)/orders');
      return;
    case 'product':
      router.push({ pathname: '/product/[id]', params: { id: target.id } });
      return;
    case 'listings':
      router.push('/profile/listings');
      return;
    case 'settings':
      router.push('/profile/settings');
      return;
    default: {
      const exhaustive: never = target;
      throw new Error(`Unhandled notification target: ${String(exhaustive)}`);
    }
  }
}

function keyExtractor(item: AppNotification): string {
  return item.id;
}

function NotificationSeparator() {
  const { spacing } = useTheme();
  return <View style={{ height: spacing.xs }} />;
}

export function NotificationsScreen() {
  const { colors, layout, spacing, typography } = useTheme();
  const notifications = useNotificationsStore((state) => state.notifications);
  const markRead = useNotificationsStore((state) => state.markRead);
  const markAllRead = useNotificationsStore((state) => state.markAllRead);
  const unreadCount = useNotificationsStore(selectUnreadCount);
  const showToast = useToastStore((state) => state.show);
  const [filter, setFilter] = useState<NotificationFilter>('all');
  const [refreshing, setRefreshing] = useState(false);

  const syncNotifications = useCallback(async () => {
    try {
      await notificationsService.sync();
    } catch {
      // Ignore transient sync errors; store keeps last known notifications.
    }
  }, []);

  useEffect(() => {
    void syncNotifications();
  }, [syncNotifications]);

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await syncNotifications();
    } finally {
      setRefreshing(false);
    }
  }, [syncNotifications]);

  const filteredNotifications = useMemo(
    () =>
      notifications.filter((notification) =>
        matchesFilter(notification, filter),
      ),
    [filter, notifications],
  );

  const handlePress = useCallback(
    (notification: AppNotification) => {
      markRead(notification.id);
      void notificationsService.markRead(notification.id).catch(() => undefined);
      if (notification.target) navigateToTarget(notification.target);
    },
    [markRead],
  );

  const handleMarkAllRead = useCallback(async () => {
    if (unreadCount === 0) return;
    markAllRead();
    try {
      await notificationsService.markAllRead();
      showToast({ message: 'All notifications marked as read' });
    } catch (error) {
      await syncNotifications();
      showToast({ message: getErrorMessage(error) });
    }
  }, [markAllRead, showToast, syncNotifications, unreadCount]);

  const renderItem = useCallback<ListRenderItem<AppNotification>>(
    ({ item }) => <NotificationItem notification={item} onPress={handlePress} />,
    [handlePress],
  );

  const emptyState = EMPTY_STATES[filter];

  return (
    <Screen padded={false} edges={['top', 'left', 'right', 'bottom']}>
      <AppHeader
        variant="back"
        title="Notifications"
        subtitle={
          unreadCount > 0 ? `${unreadCount} unread` : 'You’re all caught up'
        }
        right={
          <Pressable
            onPress={() => {
              void handleMarkAllRead();
            }}
            disabled={unreadCount === 0}
            accessibilityRole="button"
            accessibilityLabel="Mark all notifications as read"
            accessibilityState={{ disabled: unreadCount === 0 }}
            hitSlop={8}
            style={({ pressed }) => ({
              minHeight: 44,
              paddingHorizontal: spacing.xxs,
              justifyContent: 'center',
              opacity: pressed && unreadCount > 0 ? 0.6 : 1,
            })}
          >
            <Text
              numberOfLines={1}
              style={[
                typography.captionStrong,
                { color: unreadCount === 0 ? colors.textMuted : colors.primary },
              ]}
            >
              Mark all read
            </Text>
          </Pressable>
        }
      />

      <View
        style={[
          styles.filterRow,
          {
            paddingHorizontal: layout.gutter,
            paddingVertical: spacing.sm,
            gap: spacing.xs,
          },
        ]}
      >
        {FILTERS.map((option) => (
          <FilterChip
            key={option.value}
            label={option.label}
            selected={filter === option.value}
            onPress={() => setFilter(option.value)}
          />
        ))}
      </View>

      <FlatList
        data={filteredNotifications}
        keyExtractor={keyExtractor}
        renderItem={renderItem}
        ItemSeparatorComponent={NotificationSeparator}
        ListEmptyComponent={
          <EmptyState
            icon={Bell}
            title={emptyState.title}
            description={emptyState.description}
            actionLabel={emptyState.actionLabel}
            onAction={emptyState.onAction}
          />
        }
        contentContainerStyle={[
          {
            paddingTop: spacing.xxs,
            paddingHorizontal: layout.gutter,
            paddingBottom: spacing.xl,
          },
          filteredNotifications.length === 0 ? styles.emptyContent : null,
        ]}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              void handleRefresh();
            }}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
        initialNumToRender={8}
        windowSize={7}
        removeClippedSubviews={Platform.OS === 'android'}
        style={styles.list}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  filterRow: { flexDirection: 'row', alignItems: 'center' },
  list: { flex: 1 },
  emptyContent: { flexGrow: 1, justifyContent: 'center' },
});
