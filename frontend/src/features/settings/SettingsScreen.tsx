import { router } from 'expo-router';
import {
  Bell,
  Eye,
  FileText,
  HelpCircle,
  Info,
  LogOut,
  RefreshCw,
  Shield,
  Tag,
  Trash2,
  User,
} from 'lucide-react-native';
import { useState, type ReactNode } from 'react';
import { StyleSheet, Switch, Text, View } from 'react-native';

import {
  AppHeader,
  ConfirmDialog,
  Divider,
  ListRow,
  Screen,
  SectionHeader,
  SegmentedControl,
} from '@/components/common';
import { queryClient } from '@/providers/AppProviders';
import { authService, profileService } from '@/services';
import { favoritesService } from '@/services/favoritesService';
import { notificationsService } from '@/services/notificationsService';
import { useAuthStore } from '@/store/authStore';
import { usePreferencesStore } from '@/store/preferencesStore';
import { useToastStore } from '@/store/toastStore';
import { useTheme } from '@/theme';
import { getErrorMessage } from '@/utils/errors';
import type { ThemePreference } from '@/utils/theme';

const THEME_OPTIONS: readonly { label: string; value: ThemePreference }[] = [
  { label: 'System', value: 'system' },
  { label: 'Light', value: 'light' },
  { label: 'Dark', value: 'dark' },
];

type SwitchRowProps = {
  title: string;
  subtitle?: string;
  icon: ReactNode;
  value: boolean;
  onValueChange: (value: boolean) => void;
};

function SwitchRow({
  title,
  subtitle,
  icon,
  value,
  onValueChange,
}: SwitchRowProps) {
  const { colors } = useTheme();
  return (
    <ListRow
      title={title}
      subtitle={subtitle}
      icon={icon}
      showChevron={false}
      right={
        <Switch
          value={value}
          onValueChange={onValueChange}
          accessibilityLabel={title}
          trackColor={{ false: colors.borderStrong, true: colors.primary }}
          thumbColor={colors.surface}
        />
      }
    />
  );
}

export function SettingsScreen() {
  const { colors, layout, radii, spacing, typography } = useTheme();
  const themePreference = usePreferencesStore((state) => state.theme);
  const setTheme = usePreferencesStore((state) => state.setTheme);
  const notifications = usePreferencesStore((state) => state.notifications);
  const privacy = usePreferencesStore((state) => state.privacy);
  const setNotificationPref = usePreferencesStore(
    (state) => state.setNotificationPref,
  );
  const setPrivacyPref = usePreferencesStore((state) => state.setPrivacyPref);
  const resetPreferences = usePreferencesStore(
    (state) => state.resetPreferences,
  );

  const user = useAuthStore((state) => state.user);
  const updateUser = useAuthStore((state) => state.updateUser);
  const signOut = useAuthStore((state) => state.signOut);
  const showToast = useToastStore((state) => state.show);

  const [syncing, setSyncing] = useState(false);
  const [deactivateOpen, setDeactivateOpen] = useState(false);
  const [deactivating, setDeactivating] = useState(false);
  const [logoutOpen, setLogoutOpen] = useState(false);

  const handleSyncData = async () => {
    if (syncing) return;
    setSyncing(true);
    try {
      const [profile] = await Promise.all([
        authService.me(),
        favoritesService.sync(),
        notificationsService.sync(),
        queryClient.invalidateQueries(),
      ]);
      updateUser(profile);
      showToast({ message: 'Synced with server' });
    } catch (error) {
      showToast({ message: getErrorMessage(error) });
    } finally {
      setSyncing(false);
    }
  };

  const handleDeactivateAccount = () => {
    if (deactivating) return;
    setDeactivating(true);
    void profileService
      .deactivate()
      .then(() => {
        setDeactivateOpen(false);
        return authService.logout().finally(() => {
          signOut();
          router.replace('/login');
        });
      })
      .catch((error) => {
        setDeactivateOpen(false);
        showToast({ message: getErrorMessage(error) });
      })
      .finally(() => {
        setDeactivating(false);
      });
  };

  const handleLogout = () => {
    setLogoutOpen(false);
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
        edges={['top', 'left', 'right', 'bottom']}
        contentContainerStyle={{ paddingBottom: spacing.xl }}
      >
        <AppHeader variant="back" title="Settings" />

        <View
          style={{
            paddingHorizontal: layout.gutter,
            paddingTop: spacing.md,
            gap: spacing.lg,
          }}
        >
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
                title="Edit Profile"
                subtitle={user ? `${user.name} · ${user.city}` : 'Update details'}
                icon={<User size={18} color={colors.primary} />}
                onPress={() => router.push('/profile/edit')}
              />
            </View>
          </View>

          <View style={{ gap: spacing.sm }}>
            <SectionHeader
              title="Appearance"
              subtitle="Choose how ReSell looks on this device"
            />
            <View
              style={[
                styles.card,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                  borderRadius: radii.card,
                  padding: spacing.md,
                  gap: spacing.sm,
                },
              ]}
            >
              <Text style={[typography.captionStrong, { color: colors.textSecondary }]}>
                Theme
              </Text>
              <SegmentedControl
                options={THEME_OPTIONS}
                value={themePreference}
                onChange={setTheme}
              />
            </View>
          </View>

          <View style={{ gap: spacing.sm }}>
            <SectionHeader title="Notifications" />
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
              <SwitchRow
                title="Chat messages"
                subtitle="New replies from buyers and sellers"
                icon={<Bell size={18} color={colors.primary} />}
                value={notifications.messages}
                onValueChange={(value) => setNotificationPref('messages', value)}
              />
              <Divider inset={48} />
              <SwitchRow
                title="Listing activity"
                subtitle="Views, inquiries, and status updates"
                icon={<Tag size={18} color={colors.primary} />}
                value={notifications.listingActivity}
                onValueChange={(value) =>
                  setNotificationPref('listingActivity', value)
                }
              />
              <Divider inset={48} />
              <SwitchRow
                title="Price drops"
                subtitle="Alerts on saved items that get cheaper"
                icon={<Bell size={18} color={colors.primary} />}
                value={notifications.priceDrops}
                onValueChange={(value) =>
                  setNotificationPref('priceDrops', value)
                }
              />
              <Divider inset={48} />
              <SwitchRow
                title="Product updates"
                subtitle="Tips and new marketplace features"
                icon={<Info size={18} color={colors.primary} />}
                value={notifications.productUpdates}
                onValueChange={(value) =>
                  setNotificationPref('productUpdates', value)
                }
              />
            </View>
          </View>

          <View style={{ gap: spacing.sm }}>
            <SectionHeader title="Privacy" />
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
              <SwitchRow
                title="Show online status"
                subtitle="Let buyers see when you are active"
                icon={<Eye size={18} color={colors.primary} />}
                value={privacy.showOnlineStatus}
                onValueChange={(value) =>
                  setPrivacyPref('showOnlineStatus', value)
                }
              />
              <Divider inset={48} />
              <SwitchRow
                title="Show phone number"
                subtitle="Visible only in active conversations"
                icon={<Shield size={18} color={colors.primary} />}
                value={privacy.showPhoneNumber}
                onValueChange={(value) =>
                  setPrivacyPref('showPhoneNumber', value)
                }
              />
              <Divider inset={48} />
              <SwitchRow
                title="Personalized recommendations"
                subtitle="Tailor home picks from your favorites"
                icon={<Shield size={18} color={colors.primary} />}
                value={privacy.personalizedRecommendations}
                onValueChange={(value) =>
                  setPrivacyPref('personalizedRecommendations', value)
                }
              />
            </View>
          </View>

          <View style={{ gap: spacing.sm }}>
            <SectionHeader title="Support & Legal" />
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
                title="Help Center"
                subtitle="FAQs and report a problem"
                icon={<HelpCircle size={18} color={colors.primary} />}
                onPress={() => router.push('/profile/help')}
              />
              <Divider inset={48} />
              <ListRow
                title="Terms & Privacy"
                subtitle="Marketplace rules and local storage policy"
                icon={<FileText size={18} color={colors.primary} />}
                onPress={() => router.push('/profile/terms')}
              />
              <Divider inset={48} />
              <ListRow
                title="About ReSell"
                subtitle="App version and open-source licenses"
                icon={<Info size={18} color={colors.primary} />}
                onPress={() => router.push('/profile/about')}
              />
            </View>
          </View>

          <View style={{ gap: spacing.sm }}>
            <SectionHeader title="Data & Session" />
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
                title={syncing ? 'Syncing…' : 'Sync with server'}
                subtitle="Refresh listings, favorites, chats, and notifications"
                icon={<RefreshCw size={18} color={colors.primary} />}
                showChevron={false}
                onPress={() => {
                  void handleSyncData();
                }}
              />
              <Divider inset={48} />
              <ListRow
                title="Reset local preferences"
                subtitle="Restore default theme and notification toggles"
                icon={<Shield size={18} color={colors.warning} />}
                showChevron={false}
                onPress={() => {
                  resetPreferences();
                  showToast({ message: 'Preferences reset to defaults' });
                }}
              />
              <Divider inset={48} />
              <ListRow
                title="Deactivate account"
                subtitle="Disable your account and sign out"
                icon={<Trash2 size={18} color={colors.danger} />}
                destructive
                showChevron={false}
                onPress={() => setDeactivateOpen(true)}
              />
              <Divider inset={48} />
              <ListRow
                title="Log out"
                icon={<LogOut size={18} color={colors.danger} />}
                destructive
                showChevron={false}
                onPress={() => setLogoutOpen(true)}
              />
            </View>
          </View>
        </View>
      </Screen>

      <ConfirmDialog
        visible={deactivateOpen}
        title="Deactivate account?"
        message="Your profile and listings will be hidden and you will be signed out."
        confirmLabel="Deactivate"
        cancelLabel="Cancel"
        destructive
        loading={deactivating}
        onConfirm={handleDeactivateAccount}
        onClose={() => setDeactivateOpen(false)}
      />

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
});
