import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter } from 'expo-router';
import { AlertCircle, ArrowLeft, Mail, MailCheck } from 'lucide-react-native';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { CustomInput, PrimaryButton } from '@/components/common';
import {
  forgotPasswordSchema,
  type ForgotPasswordForm,
} from '@/features/auth/schemas';
import { authService } from '@/services';
import { useTheme } from '@/theme';
import { getErrorMessage } from '@/utils/errors';
import { AuthScaffold } from './AuthScaffold';

export function ForgotPasswordScreen() {
  const { colors, spacing, typography, radii } = useTheme();
  const router = useRouter();
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    control,
    handleSubmit,
    formState: { isSubmitting },
  } = useForm<ForgotPasswordForm>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: '' },
  });

  const onSubmit = async (values: ForgotPasswordForm) => {
    setServerError(null);
    try {
      await authService.resetPassword(values.email);
      setSentTo(values.email);
    } catch (error) {
      setServerError(getErrorMessage(error));
    }
  };

  if (sentTo) {
    return (
      <AuthScaffold
        showBack
        headerTitle="Reset password"
        title="Check your inbox"
        subtitle={`If an account exists for ${sentTo}, a reset link is on its way. The link expires in 30 minutes.`}
      >
        <View
          style={[
            styles.successCard,
            { backgroundColor: colors.primarySoft, borderRadius: radii.card },
          ]}
        >
          <View style={[styles.iconCircle, { backgroundColor: colors.surface }]}>
            <MailCheck size={28} color={colors.primary} />
          </View>
          <Text style={[typography.body, styles.successText, { color: colors.textSecondary }]}>
            Didn’t receive it? Check spam, or try a different email address below.
          </Text>
        </View>

        <PrimaryButton label="Back to sign in" onPress={() => router.replace('/login')} />
        <Pressable
          onPress={() => {
            setSentTo(null);
            setServerError(null);
          }}
          accessibilityRole="button"
          accessibilityLabel="Use a different email"
          style={({ pressed }) => [styles.centerLink, { opacity: pressed ? 0.6 : 1 }]}
        >
          <ArrowLeft size={15} color={colors.primary} />
          <Text style={[typography.captionStrong, { color: colors.primary }]}>
            Use a different email
          </Text>
        </Pressable>
      </AuthScaffold>
    );
  }

  return (
    <AuthScaffold
      showBack
      headerTitle="Reset password"
      title="Forgot your password?"
      subtitle="Enter the email linked to your account and we’ll send you a reset link."
    >
      {serverError ? (
        <View
          style={[
            styles.errorBox,
            { backgroundColor: colors.dangerSoft, borderRadius: radii.input },
          ]}
        >
          <AlertCircle size={17} color={colors.danger} />
          <Text style={[typography.caption, styles.errorText, { color: colors.danger }]}>
            {serverError}
          </Text>
        </View>
      ) : null}

      <Controller
        control={control}
        name="email"
        render={({ field, fieldState }) => (
          <CustomInput
            label="Email address"
            placeholder="you@example.com"
            value={field.value}
            onChangeText={field.onChange}
            onBlur={field.onBlur}
            error={fieldState.error?.message}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="email"
            textContentType="emailAddress"
            returnKeyType="send"
            onSubmitEditing={() => {
              void handleSubmit(onSubmit)();
            }}
            leftAccessory={<Mail size={18} color={colors.textMuted} style={styles.icon} />}
            editable={!isSubmitting}
          />
        )}
      />

      <PrimaryButton
        label="Send reset link"
        onPress={handleSubmit(onSubmit)}
        loading={isSubmitting}
        disabled={isSubmitting}
        style={{ marginTop: spacing.xs }}
      />

      <Pressable
        onPress={() => router.replace('/login')}
        accessibilityRole="link"
        accessibilityLabel="Back to sign in"
        style={({ pressed }) => [styles.centerLink, { opacity: pressed ? 0.6 : 1 }]}
      >
        <ArrowLeft size={15} color={colors.primary} />
        <Text style={[typography.captionStrong, { color: colors.primary }]}>
          Back to sign in
        </Text>
      </Pressable>
    </AuthScaffold>
  );
}

const styles = StyleSheet.create({
  errorBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    padding: 12,
  },
  errorText: { flex: 1 },
  icon: { marginRight: 10 },
  successCard: { alignItems: 'center', gap: 14, padding: 24 },
  iconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  successText: { textAlign: 'center', maxWidth: 360 },
  centerLink: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
});
