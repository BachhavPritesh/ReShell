import Constants from 'expo-constants';
import {
  ExternalLink,
  HeartHandshake,
  ShieldCheck,
  Sparkles,
} from 'lucide-react-native';
import { Linking, StyleSheet, Text, View } from 'react-native';

import {
  AppHeader,
  AppLogo,
  Divider,
  ListRow,
  Screen,
} from '@/components/common';
import { useToastStore } from '@/store/toastStore';
import { useTheme } from '@/theme';

const LICENSES_URL = 'https://docs.expo.dev/about/';

export function AboutScreen() {
  const { colors, layout, radii, spacing, typography } = useTheme();
  const showToast = useToastStore((state) => state.show);
  const version = Constants.expoConfig?.version ?? '1.0.0';

  const openLicenses = () => {
    void Linking.openURL(LICENSES_URL).catch(() => {
      showToast({ message: 'Unable to open browser link right now.' });
    });
  };

  return (
    <Screen
      scroll
      padded={false}
      edges={['top', 'left', 'right', 'bottom']}
      contentContainerStyle={{ paddingBottom: spacing.xl }}
    >
      <AppHeader variant="back" title="About ReSell" />

      <View
        style={{
          paddingHorizontal: layout.gutter,
          paddingTop: spacing.lg,
          gap: spacing.lg,
        }}
      >
        <View
          style={[
            styles.heroCard,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
              borderRadius: radii.card,
              padding: spacing.lg,
              gap: spacing.sm,
            },
          ]}
        >
          <AppLogo size={44} />
          <Text style={[typography.captionStrong, { color: colors.textSecondary }]}>
            Version {version}
          </Text>
          <Text
            style={[
              typography.body,
              { color: colors.textSecondary, textAlign: 'center' },
            ]}
          >
            ReSell is a modern peer-to-peer marketplace built to help great
            products find their next owner across Indian cities.
          </Text>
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
            title="Circular commerce"
            subtitle="Keep quality electronics, books, and furniture in use"
            icon={<HeartHandshake size={18} color={colors.primary} />}
            showChevron={false}
          />
          <Divider inset={48} />
          <ListRow
            title="Verified community"
            subtitle="Transparent seller ratings and response times"
            icon={<ShieldCheck size={18} color={colors.primary} />}
            showChevron={false}
          />
          <Divider inset={48} />
          <ListRow
            title="Open-source licenses"
            subtitle="Built with Expo, React Native, and open libraries"
            icon={<Sparkles size={18} color={colors.primary} />}
            right={<ExternalLink size={17} color={colors.textMuted} />}
            onPress={openLicenses}
          />
        </View>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  heroCard: {
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
  },
  card: { borderWidth: StyleSheet.hairlineWidth },
});
