import { Search, X } from 'lucide-react-native';
import { useState } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { useTheme } from '@/theme';

type SearchBarProps = {
  value?: string;
  onChangeText?: (text: string) => void;
  onPress?: () => void;
  onSubmitEditing?: () => void;
  placeholder?: string;
  autoFocus?: boolean;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
};

export function SearchBar({
  value = '',
  onChangeText,
  onPress,
  onSubmitEditing,
  placeholder = 'What are you looking for?',
  autoFocus = false,
  style,
  accessibilityLabel = 'Search marketplace',
}: SearchBarProps) {
  const { colors, radii, spacing, typography } = useTheme();
  const [focused, setFocused] = useState(false);

  if (onPress) {
    return (
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        style={({ pressed }) => [
          styles.container,
          {
            height: 48,
            borderRadius: radii.input,
            backgroundColor: colors.surfaceMuted,
            borderColor: colors.border,
            paddingHorizontal: spacing.sm + 2,
            opacity: pressed ? 0.8 : 1,
          },
          style,
        ]}
      >
        <Search size={20} color={colors.textMuted} strokeWidth={1.8} />
        <Text
          numberOfLines={1}
          style={[typography.body, styles.placeholder, { color: colors.textMuted }]}
        >
          {placeholder}
        </Text>
      </Pressable>
    );
  }

  return (
    <View
      style={[
        styles.container,
        {
          height: 48,
          borderRadius: radii.input,
          backgroundColor: colors.surfaceMuted,
          borderColor: focused ? colors.primary : colors.border,
          paddingHorizontal: spacing.sm + 2,
        },
        style,
      ]}
    >
      <Search
        size={20}
        color={focused ? colors.primary : colors.textMuted}
        strokeWidth={1.8}
      />
      <TextInput
        value={value}
        onChangeText={onChangeText}
        onSubmitEditing={onSubmitEditing}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        placeholder={placeholder}
        placeholderTextColor={colors.textMuted}
        selectionColor={colors.primary}
        autoFocus={autoFocus}
        autoCapitalize="none"
        autoCorrect={false}
        returnKeyType="search"
        accessibilityLabel={accessibilityLabel}
        style={[
          typography.body,
          styles.input,
          { color: colors.textPrimary },
        ]}
      />
      {value ? (
        <Pressable
          onPress={() => onChangeText?.('')}
          accessibilityRole="button"
          accessibilityLabel="Clear search"
          hitSlop={6}
          style={({ pressed }) => [
            styles.clear,
            { opacity: pressed ? 0.6 : 1 },
          ]}
        >
          <X size={16} color={colors.textSecondary} strokeWidth={2} />
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
  },
  placeholder: { flex: 1 },
  input: { flex: 1, paddingVertical: 0 },
  clear: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
