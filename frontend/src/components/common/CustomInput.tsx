import { forwardRef, useState, type ReactNode } from 'react';
import {
  StyleSheet,
  Text,
  TextInput,
  View,
  type StyleProp,
  type TextInputInstance,
  type TextInputProps,
  type ViewStyle,
} from 'react-native';

import { useTheme } from '@/theme';

export type CustomInputProps = Pick<
  TextInputProps,
  | 'value'
  | 'onChangeText'
  | 'onBlur'
  | 'onFocus'
  | 'onSubmitEditing'
  | 'placeholder'
  | 'keyboardType'
  | 'autoCapitalize'
  | 'autoCorrect'
  | 'returnKeyType'
  | 'secureTextEntry'
  | 'editable'
  | 'maxLength'
  | 'textContentType'
  | 'autoComplete'
  | 'inputMode'
> & {
  label?: string;
  error?: string;
  hint?: string;
  multiline?: boolean;
  numberOfLines?: number;
  rightAccessory?: ReactNode;
  leftAccessory?: ReactNode;
  containerStyle?: StyleProp<ViewStyle>;
  inputStyle?: StyleProp<TextInputProps['style']>;
  accessibilityLabel?: string;
  testID?: string;
};

export const CustomInput = forwardRef<TextInputInstance, CustomInputProps>(
  function CustomInput(
    {
      label,
      error,
      hint,
      multiline = false,
      numberOfLines,
      rightAccessory,
      leftAccessory,
      containerStyle,
      inputStyle,
      accessibilityLabel,
      onFocus,
      onBlur,
      editable = true,
      ...props
    },
    ref,
  ) {
    const { colors, radii, spacing, typography } = useTheme();
    const [focused, setFocused] = useState(false);
    const borderColor = error
      ? colors.danger
      : focused
        ? colors.primary
        : colors.border;

    return (
      <View style={[styles.container, containerStyle]}>
        {label ? (
          <Text style={[typography.captionStrong, { color: colors.textPrimary }]}>
            {label}
          </Text>
        ) : null}
        <View
          style={[
            styles.field,
            {
              borderColor,
              borderRadius: radii.input,
              backgroundColor: colors.surface,
              minHeight: multiline ? 112 : 52,
              paddingHorizontal: spacing.md,
              opacity: editable ? 1 : 0.6,
            },
          ]}
        >
          {leftAccessory}
          <TextInput
            ref={ref}
            {...props}
            multiline={multiline}
            numberOfLines={numberOfLines}
            editable={editable}
            onFocus={(event) => {
              setFocused(true);
              onFocus?.(event);
            }}
            onBlur={(event) => {
              setFocused(false);
              onBlur?.(event);
            }}
            placeholderTextColor={colors.textMuted}
            selectionColor={colors.primary}
            accessibilityLabel={accessibilityLabel ?? label ?? props.placeholder}
            style={[
              styles.input,
              typography.body,
              {
                color: colors.textPrimary,
                paddingVertical: multiline ? spacing.sm : 0,
                textAlignVertical: multiline ? 'top' : 'center',
              },
              inputStyle,
            ]}
          />
          {rightAccessory}
        </View>
        {error ? (
          <Text style={[typography.caption, { color: colors.danger }]}>
            {error}
          </Text>
        ) : hint ? (
          <Text style={[typography.caption, { color: colors.textSecondary }]}>
            {hint}
          </Text>
        ) : null}
      </View>
    );
  },
);

const styles = StyleSheet.create({
  container: { gap: 6 },
  field: {
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  input: { flex: 1 },
});
