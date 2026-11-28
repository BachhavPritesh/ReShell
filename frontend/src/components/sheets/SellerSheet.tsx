import {
  CalendarDays,
  Clock3,
  MapPin,
  ShieldCheck,
  Star,
} from 'lucide-react-native';
import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Avatar } from '@/components/common/Avatar';
import { BottomSheet } from '@/components/sheets/BottomSheet';
import { useTheme } from '@/theme';
import type { Seller } from '@/types';
import { formatCount, formatMemberSince } from '@/utils/format';

type SellerSheetProps = {
  seller: Seller;
  visible: boolean;
  onClose: () => void;
};

type InfoRowProps = {
  icon: ReactNode;
  children: ReactNode;
};

function InfoRow({ icon, children }: InfoRowProps) {
  const { colors, typography } = useTheme();
  return (
    <View style={styles.infoRow}>
      {icon}
      <Text
        style={[
          typography.body,
          styles.infoText,
          { color: colors.textSecondary },
        ]}
      >
        {children}
      </Text>
    </View>
  );
}

export function SellerSheet({ seller, visible, onClose }: SellerSheetProps) {
  const { colors, radii, spacing, typography } = useTheme();

  return (
    <BottomSheet visible={visible} onClose={onClose} title="Seller profile">
      <View style={[styles.identity, { gap: spacing.md }]}>
        <Avatar
          uri={seller.avatarUrl}
          name={seller.name}
          size={76}
          verified={seller.verified}
        />
        <View style={styles.identityText}>
          <Text
            numberOfLines={2}
            style={[typography.h2, { color: colors.textPrimary }]}
          >
            {seller.name}
          </Text>
          <View style={styles.rating}>
            <Star
              size={14}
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
              {seller.rating.toFixed(1)}
            </Text>
            <Text style={[typography.caption, { color: colors.textMuted }]}>
              ({formatCount(seller.reviewCount)} reviews)
            </Text>
          </View>
          {seller.verified ? (
            <View
              style={[
                styles.verified,
                {
                  backgroundColor: colors.primarySoft,
                  borderRadius: radii.full,
                },
              ]}
            >
              <ShieldCheck size={13} color={colors.primary} strokeWidth={2.2} />
              <Text style={[typography.micro, { color: colors.primary }]}>
                Verified seller
              </Text>
            </View>
          ) : null}
        </View>
      </View>

      <View
        style={[
          styles.infoCard,
          {
            backgroundColor: colors.backgroundMuted,
            borderColor: colors.border,
            borderRadius: radii.card,
            padding: spacing.md,
          },
        ]}
      >
        <InfoRow
          icon={<MapPin size={18} color={colors.textMuted} strokeWidth={1.8} />}
        >
          {seller.location}
        </InfoRow>
        <InfoRow
          icon={
            <CalendarDays size={18} color={colors.textMuted} strokeWidth={1.8} />
          }
        >
          {formatMemberSince(seller.memberSince)}
        </InfoRow>
        <InfoRow
          icon={<Clock3 size={18} color={colors.textMuted} strokeWidth={1.8} />}
        >
          {seller.responseTime}
        </InfoRow>
      </View>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  identity: { flexDirection: 'row', alignItems: 'center' },
  identityText: { flex: 1, gap: 4 },
  rating: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  verified: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    marginTop: 2,
  },
  infoCard: { gap: 14, borderWidth: 1, marginTop: 20 },
  infoRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  infoText: { flex: 1 },
});
