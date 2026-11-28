import {
  Info,
  ShoppingBag,
  Tag,
  TrendingDown,
  type LucideIcon,
} from 'lucide-react-native';
import { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useTheme, type ThemeColors } from '@/theme';
import type { AppNotification, NotificationType } from '@/types';
import { timeAgo } from '@/utils/format';

export type NotificationItemProps = {
  notification: AppNotification;
  onPress: (notification: AppNotification) => void;
};

const TYPE_LABELS: Record<NotificationType, string> = {
  order: 'Order',
  listing: 'Listing',
  price: 'Price drop',
  system: 'System',
};

type NotificationVisual = {
  icon: LucideIcon;
  color: string;
};

function visualFor(
  type: NotificationType,
  colors: ThemeColors,
): NotificationVisual {
  switch (type) {
    case 'order':
      return { icon: ShoppingBag, color: colors.primary };
    case 'listing':
      return { icon: Tag, color: colors.success };
    case 'price':
      return { icon: TrendingDown, color: colors.warning };
    case 'system':
      return { icon: Info, color: colors.textSecondary };
    default: {
      const exhaustive: never = type;
      throw new Error(`Unhandled notification type: ${String(exhaustive)}`);
    }
  }
}

export const NotificationItem = memo(function NotificationItem({
  notification,
  onPress,
}: NotificationItemProps) {
  const { colors, radii, spacing, typography } = useTheme();
  const { icon: Icon, color } = visualFor(notification.type, colors);
  const isUnread = !notification.read;
  const relativeTime = timeAgo(notification.createdAt);
  const accessibilityLabel = `${isUnread ? 'Unread' : 'Read'} ${
    TYPE_LABELS[notification.type]
  } notification. ${notification.title}. ${notification.body}. ${relativeTime}`;

  return (
    <Pressable
      onPress={() => onPress(notification)}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      style={({ pressed }) => [
        styles.row,
        {
          gap: spacing.sm,
          padding: spacing.sm,
          borderRadius: radii.card,
          borderColor: isUnread ? colors.primary : colors.border,
          backgroundColor: isUnread ? colors.primarySoft : colors.surface,
          opacity: pressed ? 0.75 : 1,
        },
      ]}
    >
      <View
        style={[
          styles.iconTile,
          {
            borderRadius: radii.sm,
            borderColor: colors.border,
            backgroundColor: colors.surfaceElevated,
          },
        ]}
      >
        <Icon size={20} color={color} strokeWidth={1.9} />
      </View>

      <View style={[styles.content, { gap: spacing.xxs }]}>
        <View style={[styles.titleRow, { gap: spacing.xs }]}>
          <Text
            numberOfLines={2}
            style={[
              typography.bodyStrong,
              styles.title,
              { color: colors.textPrimary },
            ]}
          >
            {notification.title}
          </Text>
          {isUnread ? (
            <View
              style={[
                styles.dot,
                { backgroundColor: colors.primary, borderRadius: radii.full },
              ]}
            />
          ) : null}
        </View>

        <Text
          numberOfLines={2}
          style={[typography.caption, { color: colors.textSecondary }]}
        >
          {notification.body}
        </Text>

        <Text style={[typography.micro, { color: colors.textMuted }]}>
          {relativeTime}
        </Text>
      </View>
    </Pressable>
  );
});

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    borderWidth: StyleSheet.hairlineWidth,
  },
  iconTile: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: StyleSheet.hairlineWidth,
  },
  content: { flex: 1 },
  titleRow: { flexDirection: 'row', alignItems: 'flex-start' },
  title: { flex: 1 },
  dot: { width: 8, height: 8, marginTop: 6 },
});
