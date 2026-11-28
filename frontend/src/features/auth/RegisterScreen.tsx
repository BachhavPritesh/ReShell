import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter } from 'expo-router';
import {
  AlertCircle,
  Check,
  Eye,
  EyeOff,
  Lock,
  Mail,
  Phone,
  User,
} from 'lucide-react-native';
import { useRef, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import {
  Pressable,
  StyleSheet,
  Text,
  View,
  type TextInputInstance,
} from 'react-native';

import { CustomInput, PrimaryButton } from '@/components/common';
import { registerSchema, type RegisterForm } from '@/features/auth/schemas';
import { authService } from '@/services';
import { useAuthStore } from '@/store/authStore';
import { useTheme } from '@/theme';
import { getErrorMessage } from '@/utils/errors';
import { AuthScaffold } from './AuthScaffold';

export function RegisterScreen() {
  const { colors, spacing, typography, radii } = useTheme();
  const router = useRouter();
  const startRegistration = useAuthStore((state) => state.startRegistration);
  const emailRef = useRef<TextInputInstance>(null);
  const phoneRef = useRef<TextInputInstance>(null);
  const passwordRef = useRef<TextInputInstance>(null);
  const confirmRef = useRef<TextInputInstance>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    control,
    handleSubmit,
    formState: { isSubmitting },
  } = useForm<RegisterForm>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      name: '',
      email: '',
      phone: '',
      password: '',
      confirmPassword: '',
      acceptedTerms: false,
    },
  });

  const onSubmit = async (values: RegisterForm) => {
    setServerError(null);
    try {
      await authService.sendOtp(values.phone);
      startRegistration({
        name: values.name.trim(),
        email: values.email.trim().toLowerCase(),
        phone: values.phone,
        password: values.password,
      });
      router.push({ pathname: '/otp', params: { email: values.email } });
    } catch (error) {
      setServerError(getErrorMessage(error));
    }
  };

  return (
    <AuthScaffold
      showBack
      headerTitle="Create account"
      title="Join ReSell"
      subtitle="Create a profile to buy, sell, and chat with people nearby."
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
        name="name"
        render={({ field, fieldState }) => (
          <CustomInput
            label="Full name"
            placeholder="Riya Kapoor"
            value={field.value}
            onChangeText={field.onChange}
            onBlur={field.onBlur}
            error={fieldState.error?.message}
            autoCapitalize="words"
            autoComplete="name"
            textContentType="name"
            returnKeyType="next"
            onSubmitEditing={() => emailRef.current?.focus()}
            leftAccessory={<User size={18} color={colors.textMuted} style={styles.icon} />}
            editable={!isSubmitting}
          />
        )}
      />

      <Controller
        control={control}
        name="email"
        render={({ field, fieldState }) => (
          <CustomInput
            ref={emailRef}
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
            returnKeyType="next"
            onSubmitEditing={() => phoneRef.current?.focus()}
            leftAccessory={<Mail size={18} color={colors.textMuted} style={styles.icon} />}
            editable={!isSubmitting}
          />
        )}
      />

      <Controller
        control={control}
        name="phone"
        render={({ field, fieldState }) => (
          <CustomInput
            ref={phoneRef}
            label="Mobile number"
            placeholder="98765 43210"
            value={field.value}
            onChangeText={(value) =>
              field.onChange(value.replace(/\D/g, '').slice(0, 10))
            }
            onBlur={field.onBlur}
            error={fieldState.error?.message}
            hint="We will send a 6-digit verification code."
            keyboardType="phone-pad"
            autoComplete="tel"
            textContentType="telephoneNumber"
            returnKeyType="next"
            maxLength={10}
            onSubmitEditing={() => passwordRef.current?.focus()}
            leftAccessory={<Phone size={18} color={colors.textMuted} style={styles.icon} />}
            editable={!isSubmitting}
          />
        )}
      />

      <Controller
        control={control}
        name="password"
        render={({ field, fieldState }) => (
          <CustomInput
            ref={passwordRef}
            label="Password"
            placeholder="Create a password"
            value={field.value}
            onChangeText={field.onChange}
            onBlur={field.onBlur}
            error={fieldState.error?.message}
            secureTextEntry={!showPassword}
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="new-password"
            textContentType="newPassword"
            returnKeyType="next"
            onSubmitEditing={() => confirmRef.current?.focus()}
            leftAccessory={<Lock size={18} color={colors.textMuted} style={styles.icon} />}
            rightAccessory={
              <Pressable
                onPress={() => setShowPassword((value) => !value)}
                accessibilityRole="button"
                accessibilityLabel={showPassword ? 'Hide password' : 'Show password'}
                hitSlop={8}
                style={styles.eye}
              >
                {showPassword ? (
                  <EyeOff size={18} color={colors.textSecondary} />
                ) : (
                  <Eye size={18} color={colors.textSecondary} />
                )}
              </Pressable>
            }
            editable={!isSubmitting}
          />
        )}
      />

      <Controller
        control={control}
        name="confirmPassword"
        render={({ field, fieldState }) => (
          <CustomInput
            ref={confirmRef}
            label="Confirm password"
            placeholder="Re-enter your password"
            value={field.value}
            onChangeText={field.onChange}
            onBlur={field.onBlur}
            error={fieldState.error?.message}
            secureTextEntry={!showPassword}
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="new-password"
            textContentType="newPassword"
            returnKeyType="done"
            onSubmitEditing={() => {
              void handleSubmit(onSubmit)();
            }}
            leftAccessory={<Lock size={18} color={colors.textMuted} style={styles.icon} />}
            editable={!isSubmitting}
          />
        )}
      />

      <Controller
        control={control}
        name="acceptedTerms"
        render={({ field, fieldState }) => (
          <View style={styles.termsBlock}>
            <View style={styles.termsRow}>
              <Pressable
                onPress={() => field.onChange(!field.value)}
                accessibilityRole="checkbox"
                accessibilityLabel="Accept terms and privacy policy"
                accessibilityState={{ checked: field.value }}
                hitSlop={8}
                style={[
                  styles.checkbox,
                  {
                    borderRadius: 6,
                    borderColor: fieldState.error ? colors.danger : colors.borderStrong,
                    backgroundColor: field.value ? colors.primary : colors.surface,
                  },
                ]}
              >
                {field.value ? <Check size={14} color={colors.onPrimary} /> : null}
              </Pressable>
              <View style={styles.termsText}>
                <Text style={[typography.caption, { color: colors.textSecondary }]}>
                  I agree to ReSell’s{' '}
                  <Text
                    onPress={() => router.push('/profile/terms')}
                    style={{ color: colors.primary, fontFamily: 'Inter_600SemiBold' }}
                  >
                    Terms & Privacy Policy
                  </Text>{' '}
                  and consent to data being stored locally on this device.
                </Text>
              </View>
            </View>
            {fieldState.error ? (
              <Text style={[typography.caption, { color: colors.danger }]}>
                {fieldState.error.message}
              </Text>
            ) : null}
          </View>
        )}
      />

      <PrimaryButton
        label="Create account"
        onPress={handleSubmit(onSubmit)}
        loading={isSubmitting}
        disabled={isSubmitting}
        style={{ marginTop: spacing.xs }}
      />

      <View style={styles.footer}>
        <Text style={[typography.caption, { color: colors.textSecondary }]}>
          Already have an account?
        </Text>
        <Pressable
          onPress={() => router.replace('/login')}
          accessibilityRole="link"
          accessibilityLabel="Back to sign in"
          hitSlop={6}
        >
          <Text style={[typography.captionStrong, { color: colors.primary }]}>
            Sign in
          </Text>
        </Pressable>
      </View>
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
  eye: { padding: 4 },
  termsBlock: { gap: 6 },
  termsRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  checkbox: {
    width: 22,
    height: 22,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  termsText: { flex: 1 },
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 6,
    marginTop: 8,
  },
});
