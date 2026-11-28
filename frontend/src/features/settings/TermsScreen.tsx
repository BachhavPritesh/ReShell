import { StyleSheet, Text, View } from 'react-native';

import { AppHeader, Screen } from '@/components/common';
import { useTheme } from '@/theme';

const LAST_UPDATED = 'November 18, 2026';

type Section = {
  title: string;
  body: string;
};

const SECTIONS: readonly Section[] = [
  {
    title: '1. Using ReSell',
    body: 'ReSell connects local buyers and sellers to give pre-owned items a second life. By browsing or creating listings, you agree to provide accurate item descriptions, honest condition ratings, and clear photos of the actual product.',
  },
  {
    title: '2. Prohibited Items',
    body: 'Listings for counterfeit goods, stolen property, hazardous materials, prescription medications, weapons, or anything restricted by Indian law are strictly prohibited and may be removed without notice.',
  },
  {
    title: '3. Transactions & Safety',
    body: 'ReSell is a peer-to-peer discovery platform and does not process payments or handle shipping. Buyers and sellers arrange meetups and payments directly. Always inspect items in person at a public location before completing payment.',
  },
  {
    title: '4. Local Data & Privacy',
    body: 'This frontend edition stores your profile, listings, favorites, chat messages, notifications, and theme preferences locally on your device using AsyncStorage and SecureStore (or browser storage on web). No personal data is transmitted to external servers.',
  },
  {
    title: '5. Account & Demo Controls',
    body: 'You can update your profile information at any time or restore the default demo catalog from Settings → Reset demo data. Logging out clears your active session token on the device.',
  },
];

export function TermsScreen() {
  const { colors, layout, radii, spacing, typography } = useTheme();

  return (
    <Screen
      scroll
      padded={false}
      edges={['top', 'left', 'right', 'bottom']}
      contentContainerStyle={{ paddingBottom: spacing.xl }}
    >
      <AppHeader variant="back" title="Terms & Privacy" />

      <View
        style={{
          paddingHorizontal: layout.gutter,
          paddingTop: spacing.md,
          gap: spacing.md,
        }}
      >
        <View
          style={[
            styles.banner,
            {
              backgroundColor: colors.primarySoft,
              borderRadius: radii.input,
              padding: spacing.sm,
            },
          ]}
        >
          <Text style={[typography.captionStrong, { color: colors.primary }]}>
            Last updated: {LAST_UPDATED}
          </Text>
          <Text style={[typography.caption, { color: colors.textSecondary }]}>
            Plain-language summary of marketplace rules and how your data is
            handled on this device.
          </Text>
        </View>

        <View
          style={[
            styles.card,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
              borderRadius: radii.card,
              padding: spacing.md,
              gap: spacing.md,
            },
          ]}
        >
          {SECTIONS.map((section) => (
            <View key={section.title} style={{ gap: spacing.xxs }}>
              <Text style={[typography.title, { color: colors.textPrimary }]}>
                {section.title}
              </Text>
              <Text style={[typography.body, { color: colors.textSecondary }]}>
                {section.body}
              </Text>
            </View>
          ))}
        </View>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  banner: { gap: 4 },
  card: { borderWidth: StyleSheet.hairlineWidth },
});
