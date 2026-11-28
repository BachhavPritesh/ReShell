import { Image } from 'expo-image';
import { Check } from 'lucide-react-native';
import { StyleSheet, Text, View } from 'react-native';

import { useTheme } from '@/theme';

type AvatarProps = {
  uri?: string;
  name: string;
  size?: number;
  online?: boolean;
  verified?: boolean;
};

function initials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0))
    .join('')
    .toUpperCase();
}

export function Avatar({ uri, name, size = 44, online, verified }: AvatarProps) {
  const { colors, typography } = useTheme();
  const dotSize = Math.max(10, size * 0.24);
  const badgeSize = Math.max(14, size * 0.3);

  return (
    <View
      style={{ width: size, height: size }}
      accessibilityLabel={`${name}${online ? ', online' : ''}${verified ? ', verified seller' : ''}`}
    >
      <View
        style={[
          styles.avatar,
          {
            width: size,
            height: size,
            borderRadius: size / 2,
            backgroundColor: colors.primarySoft,
          },
        ]}
      >
        {uri ? (
          <Image
            source={{ uri }}
            style={{ width: size, height: size }}
            contentFit="cover"
            transition={150}
            accessibilityLabel={`${name} profile photo`}
          />
        ) : (
          <Text
            style={[
              typography.captionStrong,
              { color: colors.primary, fontSize: size * 0.34 },
            ]}
          >
            {initials(name)}
          </Text>
        )}
      </View>
      {verified ? (
        <View
          style={[
            styles.verified,
            {
              width: badgeSize,
              height: badgeSize,
              borderRadius: badgeSize / 2,
              backgroundColor: colors.primary,
              borderColor: colors.background,
            },
          ]}
        >
          <Check size={badgeSize * 0.6} color={colors.onPrimary} strokeWidth={3} />
        </View>
      ) : null}
      {online ? (
        <View
          style={[
            styles.online,
            {
              width: dotSize,
              height: dotSize,
              borderRadius: dotSize / 2,
              backgroundColor: colors.success,
              borderColor: colors.background,
            },
          ]}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  avatar: { overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  online: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    borderWidth: 2,
  },
  verified: {
    position: 'absolute',
    right: 0,
    top: 0,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
