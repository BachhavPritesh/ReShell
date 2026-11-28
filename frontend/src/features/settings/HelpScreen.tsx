import {
  ChevronDown,
  ChevronUp,
  Flag,
  Mail,
} from 'lucide-react-native';
import { useState } from 'react';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';

import {
  AppHeader,
  Divider,
  ListRow,
  PrimaryButton,
  Screen,
  SectionHeader,
} from '@/components/common';
import { useToastStore } from '@/store/toastStore';
import { useTheme } from '@/theme';

const SUPPORT_EMAIL = 'support@resell.app';

type FaqItem = {
  id: string;
  question: string;
  answer: string;
};

const FAQS: readonly FaqItem[] = [
  {
    id: 'faq-list',
    question: 'How do I list an item on ReSell?',
    answer:
      'Tap the blue Sell (+) button in the center of the bottom tab bar. Add up to 8 clear photos, fill in the title, description, category, and condition, set your price in INR, pick your city, and preview before publishing.',
  },
  {
    id: 'faq-meet',
    question: 'How should I meet buyers or sellers safely?',
    answer:
      'Always meet during daylight hours in a well-lit public place such as a metro station, café, or mall. Inspect the item thoroughly before paying, and avoid sharing sensitive financial details.',
  },
  {
    id: 'faq-edit',
    question: 'Can I edit or mark my listing as sold?',
    answer:
      'Yes. Open Profile → My Listings or tap your listing and choose Edit listing. From My Listings you can update details, mark an item as Sold, relist it later, or delete it permanently.',
  },
  {
    id: 'faq-chat',
    question: 'Why don’t I see real-time messages from other users?',
    answer:
      'This version of ReSell runs locally with curated mock listings and simulated seller replies so you can test every flow without a backend server. All your edits, favorites, and messages stay saved on your device.',
  },
  {
    id: 'faq-reset',
    question: 'How do I restore the original demo catalog?',
    answer:
      'Go to Profile → Settings → Reset demo data. Confirming restores all seed listings, favorites, chats, notifications, and preferences while keeping your session signed in.',
  },
];

export function HelpScreen() {
  const { colors, layout, radii, spacing, typography } = useTheme();
  const showToast = useToastStore((state) => state.show);
  const [openId, setOpenId] = useState<string | null>(FAQS[0].id);

  const handleContactEmail = () => {
    void Linking.openURL(`mailto:${SUPPORT_EMAIL}?subject=ReSell%20Support`).catch(
      () => {
        showToast({ message: `Reach us at ${SUPPORT_EMAIL}` });
      },
    );
  };

  const handleReportProblem = () => {
    showToast({
      message: 'Thanks! Your problem report has been logged for review.',
    });
  };

  return (
    <Screen
      scroll
      padded={false}
      edges={['top', 'left', 'right', 'bottom']}
      contentContainerStyle={{ paddingBottom: spacing.xl }}
    >
      <AppHeader variant="back" title="Help & Support" />

      <View
        style={{
          paddingHorizontal: layout.gutter,
          paddingTop: spacing.md,
          gap: spacing.lg,
        }}
      >
        <View style={{ gap: spacing.sm }}>
          <SectionHeader
            title="Frequently asked questions"
            subtitle="Quick answers to common marketplace questions"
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
            {FAQS.map((item, index) => {
              const expanded = openId === item.id;
              return (
                <View key={item.id}>
                  {index > 0 ? <Divider /> : null}
                  <Pressable
                    onPress={() => setOpenId(expanded ? null : item.id)}
                    accessibilityRole="button"
                    accessibilityLabel={item.question}
                    accessibilityState={{ expanded }}
                    style={({ pressed }) => [
                      styles.faqHeader,
                      {
                        paddingVertical: spacing.md,
                        opacity: pressed ? 0.75 : 1,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        typography.bodyStrong,
                        styles.faqQuestion,
                        { color: colors.textPrimary },
                      ]}
                    >
                      {item.question}
                    </Text>
                    {expanded ? (
                      <ChevronUp size={18} color={colors.primary} />
                    ) : (
                      <ChevronDown size={18} color={colors.textMuted} />
                    )}
                  </Pressable>
                  {expanded ? (
                    <Text
                      style={[
                        typography.body,
                        {
                          color: colors.textSecondary,
                          paddingBottom: spacing.md,
                        },
                      ]}
                    >
                      {item.answer}
                    </Text>
                  ) : null}
                </View>
              );
            })}
          </View>
        </View>

        <View style={{ gap: spacing.sm }}>
          <SectionHeader title="Contact & feedback" />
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
              title="Email support"
              subtitle={SUPPORT_EMAIL}
              icon={<Mail size={18} color={colors.primary} />}
              onPress={handleContactEmail}
            />
          </View>
        </View>

        <PrimaryButton
          label="Report a problem"
          onPress={handleReportProblem}
          icon={<Flag size={18} color={colors.onPrimary} />}
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: { borderWidth: StyleSheet.hairlineWidth },
  faqHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    minHeight: 48,
  },
  faqQuestion: { flex: 1 },
});
