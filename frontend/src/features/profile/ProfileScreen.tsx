import { router } from 'expo-router';
import {
  BadgeCheck,
  Bell,
  CalendarDays,
  Heart,
  HelpCircle,
  LogOut,
  MapPin,
  ShoppingBag,
  Package,
  Pencil,
  Settings,
  Star,
} from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import {
  AppHeader,
  Avatar,
  ConfirmDialog,
  Divider,
  ListRow,
  PrimaryButton,
  Screen,
  SectionHeader,
} from '@/components/common';
import { useMyListingsQuery } from '@/hooks';
import { authService } from '@/services';
import { useAuthStore } from '@/store/authStore';
import { useFavoritesStore } from '@/store/favoritesStore';
import {
  selectUnreadCount,
  useNotificationsStore,
} from '@/store/notificationsStore';
import { useTheme } from '@/theme';
import { formatMemberSince } from '@/utils/format';

type StatItemProps = {
  label: string;
  value: number;
  showDivider?: boolean;
};

function StatItem({ label, value, showDivider = false }: StatItemProps) {
  const { colors, spacing, typography } = useTheme();

  return (
    <>
      {showDivider ? (
        <View style={[styles.statDivider, { backgroundColor: colors.border }]} />
      ) : null}
      <View
        accessible
        accessibilityLabel={`${label}: ${value}`}
        style={[styles.stat, { paddingHorizontal: spacing.xs }]}
      >
        <Text style={[typography.h1, { color: colors.textPrimary }]}>{value}</Text>
        <Text
          numberOfLines={2}
          style={[
            typography.caption,
            styles.statLabel,
            { color: colors.textSecondary },
          ]}
        >
          {label}
        </Text>
      </View>
    </>
  );
}

export function ProfileScreen() {
  const { colors, layout, radii, shadows, spacing, typography } = useTheme();
  const user = useAuthStore((state) => state.user);
  const signOut = useAuthStore((state) => state.signOut);
  const listingsQuery = useMyListingsQuery();
  const listings = useMemo(() => listingsQuery.data ?? [], [listingsQuery.data]);
  const favoriteCount = useFavoritesStore((state) => state.ids.length);
  const unreadCount = useNotificationsStore(selectUnreadCount);
  const [logoutOpen, setLogoutOpen] = useState(false);

  const stats = useMemo(
    () => ({
      active: listings.filter((listing) => listing.status === 'active').length,
      sold: listings.filter((listing) => listing.status === 'sold').length,
    }),
    [listings],
  );

  if (!user) return null;

  const reviewLabel = `${user.reviewCount} ${
    user.reviewCount === 1 ? 'review' : 'reviews'
  }`;

  const handleLogout = () => {
    void authService.logout().finally(() => {
      signOut();
      router.replace('/login');
    });
  };

  return (
    <>
      <Screen
        scroll
        padded={false}
        contentContainerStyle={{ paddingBottom: spacing.xl }}
      >
        <AppHeader title="Profile" variant="title" />

        <View
          style={{
            paddingHorizontal: layout.gutter,
            paddingTop: spacing.md,
            gap: spacing.lg,
          }}
        >
          <View
            style={[
              styles.card,
              shadows.card,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
                borderRadius: radii.card,
                padding: spacing.md,
              },
            ]}
          >
            <View style={[styles.identityRow, { gap: spacing.sm }]}>
              <Avatar
                uri={user.avatarUrl}
                name={user.name}
                size={84}
                verified={user.verified}
              />
              <View style={[styles.identityText, { gap: spacing.xxs }]}>
                <View style={[styles.nameRow, { gap: spacing.xs }]}>
                  <Text
                    numberOfLines={1}
                    style={[
                      typography.h2,
                      styles.name,
                      { color: colors.textPrimary },
                    ]}
                  >
                    {user.name}
                  </Text>
                  {user.verified ? (
                    <View
                      style={[
                        styles.verifiedChip,
                        {
                          backgroundColor: colors.primarySoft,
                          borderRadius: radii.full,
                          paddingHorizontal: spacing.xs,
                          gap: spacing.xxs,
                        },
                      ]}
                    >
                      <BadgeCheck size={13} color={colors.primary} />
                      <Text style={[typography.micro, { color: colors.primary }]}>
                        Verified
                      </Text>
                    </View>
                  ) : null}
                </View>

                <View style={[styles.metaRow, { gap: spacing.xxs }]}>
                  <Star
                    size={15}
                    color={colors.star}
                    fill={colors.star}
                    strokeWidth={0}
                  />
                  <Text
                    style={[
                      typography.captionStrong,
                      { color: colors.textPrimary },
                    ]}
                  >
                    {user.rating.toFixed(1)}
                  </Text>
                  <Text style={[typography.caption, { color: colors.textSecondary }]}>
                    ({reviewLabel})
                  </Text>
                </View>

                <View style={[styles.metaRow, { gap: spacing.xxs }]}>
                  <MapPin size={14} color={colors.textMuted} />
                  <Text
                    numberOfLines={1}
                    style={[typography.caption, { color: colors.textSecondary }]}
                  >
                    {user.city}
                  </Text>
                </View>

                <View style={[styles.metaRow, { gap: spacing.xxs }]}>
                  <CalendarDays size={14} color={colors.textMuted} />
                  <Text style={[typography.caption, { color: colors.textSecondary }]}>
                    {formatMemberSince(user.memberSince)}
                  </Text>
                </View>
              </View>
            </View>

            <PrimaryButton
              label="Edit Profile"
              onPress={() => router.push('/profile/edit')}
              icon={<Pencil size={17} color={colors.onPrimary} />}
              style={{ marginTop: spacing.md }}
            />
          </View>

          <View
            style={[
              styles.statsCard,
              shadows.card,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
                borderRadius: radii.card,
                paddingVertical: spacing.sm,
              },
            ]}
          >
            <StatItem label="Active listings" value={stats.active} />
            <StatItem label="Items sold" value={stats.sold} showDivider />
            <StatItem label="Saved items" value={favoriteCount} showDivider />
          </View>

          <View style={{ gap: spacing.sm }}>
            <SectionHeader
              title="Selling"
              subtitle="Manage what you have listed"
            />
            <View
              style={[
                styles.card,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                  borderRadius: radii.card,
                  paddingHorizontal: spacing.md,
                },
              ]}
            >
              <ListRow
                title="My Listings"
                subtitle={`${stats.active} active · ${stats.sold} sold`}
                icon={<Package size={19} color={colors.primary} />}
                onPress={() => router.push('/profile/listings')}
              />
              <Divider inset={48} />
              <ListRow
                title="Favorites"
                subtitle={`${favoriteCount} saved ${
                  favoriteCount === 1 ? 'item' : 'items'
                }`}
                icon={<Heart size={19} color={colors.primary} />}
                onPress={() => router.push('/favorites')}
              />
              <Divider inset={48} />
              <ListRow
                title="Orders"
                subtitle="Your cart, requests, and sales"
                icon={<ShoppingBag size={19} color={colors.primary} />}
                onPress={() => router.push('/(tabs)/orders')}
              />
            </View>
          </View>

          <View style={{ gap: spacing.sm }}>
            <SectionHeader title="Account" />
            <View
              style={[
                styles.card,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                  borderRadius: radii.card,
                  paddingHorizontal: spacing.md,
                },
              ]}
            >
              <ListRow
                title="Notifications"
                subtitle={
                  unreadCount > 0
                    ? `${unreadCount} unread`
                    : 'You’re all caught up'
                }
                icon={<Bell size={19} color={colors.primary} />}
                onPress={() => router.push('/profile/notifications')}
              />
              <Divider inset={48} />
              <ListRow
                title="Settings"
                subtitle="Preferences, privacy, and appearance"
                icon={<Settings size={19} color={colors.primary} />}
                onPress={() => router.push('/profile/settings')}
              />
              <Divider inset={48} />
              <ListRow
                title="Help & Support"
                subtitle="FAQs and contact options"
                icon={<HelpCircle size={19} color={colors.primary} />}
                onPress={() => router.push('/profile/help')}
              />
            </View>
          </View>

          <View
            style={[
              styles.card,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
                borderRadius: radii.card,
                paddingHorizontal: spacing.md,
              },
            ]}
          >
            <ListRow
              title="Log out"
              icon={<LogOut size={19} color={colors.danger} />}
              destructive
              showChevron={false}
              onPress={() => setLogoutOpen(true)}
            />
          </View>
        </View>
      </Screen>

      <ConfirmDialog
        visible={logoutOpen}
        title="Log out?"
        message="You will need to sign in again to access your listings, chats, and saved items."
        confirmLabel="Log out"
        cancelLabel="Stay signed in"
        destructive
        onConfirm={handleLogout}
        onClose={() => setLogoutOpen(false)}
      />
    </>
  );
}

const styles = StyleSheet.create({
  card: { borderWidth: StyleSheet.hairlineWidth },
  identityRow: { flexDirection: 'row', alignItems: 'center' },
  identityText: { flex: 1 },
  nameRow: { flexDirection: 'row', alignItems: 'center' },
  name: { flexShrink: 1 },
  verifiedChip: { flexDirection: 'row', alignItems: 'center' },
  metaRow: { flexDirection: 'row', alignItems: 'center' },
  statsCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: StyleSheet.hairlineWidth,
  },
  stat: { flex: 1, alignItems: 'center', gap: 2 },
  statLabel: { textAlign: 'center' },
  statDivider: { width: StyleSheet.hairlineWidth, alignSelf: 'stretch' },
});
