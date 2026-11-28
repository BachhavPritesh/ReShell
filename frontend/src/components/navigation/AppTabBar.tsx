import { router, type Href } from 'expo-router';
import {
  Heart,
  House,
  Plus,
  ShoppingBag,
  User,
  type LucideIcon,
} from 'lucide-react-native';
import { useEffect } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  interpolate,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { useOrdersQuery } from '@/hooks';
import { useAuthStore } from '@/store/authStore';
import { useTheme } from '@/theme';
import type { BottomTabBarProps } from 'expo-router/build/react-navigation/bottom-tabs/types';

const TAB_CONFIG: Record<string, { label: string; icon: LucideIcon }> = {
  index: { label: 'Home', icon: House },
  favorites: { label: 'Favorites', icon: Heart },
  sell: { label: 'Sell', icon: Plus },
  orders: { label: 'Orders', icon: ShoppingBag },
  profile: { label: 'Profile', icon: User },
};

const SPRING_CONFIG = {
  damping: 16,
  stiffness: 260,
  mass: 0.75,
};

type TabBarItemProps = {
  label: string;
  icon: LucideIcon;
  focused: boolean;
  badgeCount?: number;
  onPress: () => void;
  reducedMotion: boolean;
};

function TabBarItem({
  label,
  icon: Icon,
  focused,
  badgeCount = 0,
  onPress,
  reducedMotion,
}: TabBarItemProps) {
  const { colors, typography, spacing } = useTheme();
  const activeProgress = useSharedValue(focused ? 1 : 0);
  const iconBounce = useSharedValue(1);
  const pressScale = useSharedValue(1);

  useEffect(() => {
    if (reducedMotion) {
      activeProgress.value = focused ? 1 : 0;
      iconBounce.value = 1;
      return;
    }

    activeProgress.value = withSpring(focused ? 1 : 0, SPRING_CONFIG);

    if (focused) {
      iconBounce.value = withSequence(
        withSpring(1.16, { damping: 11, stiffness: 320 }),
        withSpring(1.04, SPRING_CONFIG),
      );
    } else {
      iconBounce.value = withSpring(1, SPRING_CONFIG);
    }
  }, [activeProgress, focused, iconBounce, reducedMotion]);

  const handlePressIn = () => {
    if (reducedMotion) return;
    pressScale.value = withTiming(0.92, { duration: 90 });
  };

  const handlePressOut = () => {
    if (reducedMotion) return;
    pressScale.value = withSpring(1, SPRING_CONFIG);
  };

  const containerAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pressScale.value }],
  }));

  const pillAnimatedStyle = useAnimatedStyle(() => ({
    opacity: activeProgress.value,
    transform: [
      { scaleX: interpolate(activeProgress.value, [0, 1], [0.55, 1]) },
      { scaleY: interpolate(activeProgress.value, [0, 1], [0.8, 1]) },
    ],
  }));

  const iconAnimatedStyle = useAnimatedStyle(() => ({
    transform: [
      { translateY: interpolate(activeProgress.value, [0, 1], [0, -1.5]) },
      { scale: iconBounce.value },
    ],
  }));

  const labelAnimatedStyle = useAnimatedStyle(() => ({
    opacity: interpolate(activeProgress.value, [0, 1], [0.78, 1]),
    transform: [
      { translateY: interpolate(activeProgress.value, [0, 1], [0, -0.5]) },
    ],
  }));

  const indicatorAnimatedStyle = useAnimatedStyle(() => ({
    opacity: activeProgress.value,
    width: interpolate(activeProgress.value, [0, 1], [4, 16]),
    transform: [{ scale: interpolate(activeProgress.value, [0, 1], [0.4, 1]) }],
  }));

  return (
    <Pressable
      accessibilityRole="tab"
      accessibilityLabel={label}
      accessibilityState={{ selected: focused }}
      onPress={onPress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      style={styles.tab}
    >
      <Animated.View style={[styles.tabInner, containerAnimatedStyle]}>
        <View style={styles.iconWrap}>
          <Animated.View
            pointerEvents="none"
            style={[
              styles.activePill,
              { backgroundColor: colors.primarySoft },
              pillAnimatedStyle,
            ]}
          />
          <Animated.View style={iconAnimatedStyle}>
            <Icon
              size={21}
              color={focused ? colors.primary : colors.textMuted}
              strokeWidth={focused ? 2.3 : 1.8}
            />
          </Animated.View>
          {badgeCount > 0 ? (
            <View
              style={[
                styles.badge,
                {
                  backgroundColor: colors.danger,
                  borderColor: colors.surface,
                },
              ]}
            >
              <Text style={[styles.badgeText, { color: colors.onPrimary }]}>
                {badgeCount > 9 ? '9+' : badgeCount}
              </Text>
            </View>
          ) : null}
        </View>
        <Animated.Text
          style={[
            typography.tabLabel,
            {
              color: focused ? colors.primary : colors.textMuted,
              fontFamily: focused ? 'Inter_600SemiBold' : 'Inter_500Medium',
              marginTop: spacing.xxs,
            },
            labelAnimatedStyle,
          ]}
        >
          {label}
        </Animated.Text>
        <Animated.View
          style={[
            styles.indicator,
            { backgroundColor: colors.primary },
            indicatorAnimatedStyle,
          ]}
        />
      </Animated.View>
    </Pressable>
  );
}

type SellTabButtonProps = {
  onPress: () => void;
  reducedMotion: boolean;
};

function SellTabButton({ onPress, reducedMotion }: SellTabButtonProps) {
  const { colors, typography, shadows } = useTheme();
  const pressScale = useSharedValue(1);

  const handlePressIn = () => {
    if (reducedMotion) return;
    pressScale.value = withTiming(0.9, { duration: 90 });
  };

  const handlePressOut = () => {
    if (reducedMotion) return;
    pressScale.value = withSpring(1, SPRING_CONFIG);
  };

  const buttonAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pressScale.value }],
  }));

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Sell an item"
      onPress={onPress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      style={styles.sellSlot}
    >
      <Animated.View
        style={[
          styles.sellButton,
          shadows.floating,
          { backgroundColor: colors.primary },
          buttonAnimatedStyle,
        ]}
      >
        <Plus size={26} color={colors.onPrimary} strokeWidth={2.4} />
      </Animated.View>
      <Text
        style={[
          typography.tabLabel,
          { color: colors.textSecondary, marginTop: 2 },
        ]}
      >
        Sell
      </Text>
    </Pressable>
  );
}

export function AppTabBar({
  state,
  navigateToTab,
  insets,
}: BottomTabBarProps) {
  const { colors } = useTheme();
  const reducedMotion = useReducedMotion();
  const userId = useAuthStore((s) => s.user?.id);
  const ordersQuery = useOrdersQuery();
  const ordersBadge =
    ordersQuery.data?.filter(
      (order) =>
        (order.seller.id === userId && order.status === 'pending') ||
        (order.buyer.id === userId && order.status === 'accepted'),
    ).length ?? 0;

  return (
    <View
      style={[
        styles.bar,
        {
          backgroundColor: colors.surface,
          borderTopColor: colors.border,
          paddingBottom: Math.max(insets.bottom, 8),
        },
      ]}
    >
      {state.routes.map((route, index) => {
        const config = TAB_CONFIG[route.name] ?? TAB_CONFIG.index;
        const focused = state.index === index;

        if (route.name === 'sell') {
          return (
            <SellTabButton
              key={route.key}
              onPress={() => router.push('/listing/new' as Href)}
              reducedMotion={reducedMotion}
            />
          );
        }

        return (
          <TabBarItem
            key={route.key}
            label={config.label}
            icon={config.icon}
            focused={focused}
            badgeCount={route.name === 'orders' ? ordersBadge : 0}
            onPress={() => navigateToTab(route.key)}
            reducedMotion={reducedMotion}
          />
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: 8,
    overflow: 'visible',
  },
  tab: { flex: 1, alignItems: 'center', justifyContent: 'flex-end' },
  tabInner: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  iconWrap: {
    width: 48,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  activePill: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    borderRadius: 15,
  },
  badge: {
    position: 'absolute',
    top: -4,
    right: -2,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    paddingHorizontal: 3,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: { fontSize: 9, fontWeight: '700' },
  indicator: {
    height: 3,
    borderRadius: 2,
    marginTop: 3,
  },
  sellSlot: { flex: 1, alignItems: 'center', justifyContent: 'flex-end' },
  sellButton: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: -28,
    marginBottom: 0,
  },
});
