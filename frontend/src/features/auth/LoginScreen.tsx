import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter } from 'expo-router';
import { AlertCircle, ArrowRight, Eye, EyeOff, Globe, Lock, Mail, Sparkles } from 'lucide-react-native';
import { useRef, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
  type TextInputInstance,
} from 'react-native';

import { CustomInput, PrimaryButton, SecondaryButton } from '@/components/common';
import { loginSchema, type LoginForm } from '@/features/auth/schemas';
import { authService } from '@/services';
import { useAuthStore } from '@/store/authStore';
import { useToastStore } from '@/store/toastStore';
import { useTheme } from '@/theme';
import { getErrorMessage } from '@/utils/errors';
import { AuthScaffold } from './AuthScaffold';

export function LoginScreen() {
  const { colors, spacing, typography, radii } = useTheme();
  const router = useRouter();
  const signIn = useAuthStore((state) => state.signIn);
  const showToast = useToastStore((state) => state.show);
  const passwordRef = useRef<TextInputInstance>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [demoLoading, setDemoLoading] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    control,
    handleSubmit,
    formState: { isSubmitting },
  } = useForm<LoginForm>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  const onSubmit = async (values: LoginForm) => {
    setServerError(null);
    try {
      const result = await authService.signIn(values.email, values.password);
      signIn(result.user, result.token, false, result.refreshToken);
      showToast({ message: `Welcome back, ${result.user.name.split(' ')[0]}.` });
    } catch (error) {
      setServerError(getErrorMessage(error));
    }
  };

  const runDemo = async (source: 'google' | 'demo') => {
    setServerError(null);
    const setLoading = source === 'google' ? setGoogleLoading : setDemoLoading;
    setLoading(true);
    try {
      if (source === 'google') {
        await new Promise((resolve) => setTimeout(resolve, 650));
      }
      const result = await authService.demoSignIn();
      signIn(result.user, result.token, true, result.refreshToken);
      showToast({ message: 'Signed in to the demo account.' });
    } catch (error) {
      setServerError(getErrorMessage(error));
    } finally {
      setLoading(false);
    }
  };

  const busy = isSubmitting || googleLoading || demoLoading;

  return (
    <AuthScaffold
      title="Welcome back"
      subtitle="Sign in to pick up where you left off — your favourites and chats are waiting."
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
            returnKeyType="next"
            onSubmitEditing={() => passwordRef.current?.focus()}
            leftAccessory={<Mail size={18} color={colors.textMuted} style={styles.fieldIcon} />}
            editable={!busy}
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
            placeholder="Enter your password"
            value={field.value}
            onChangeText={field.onChange}
            onBlur={field.onBlur}
            error={fieldState.error?.message}
            secureTextEntry={!showPassword}
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="current-password"
            textContentType="password"
            returnKeyType="go"
            onSubmitEditing={() => {
              void handleSubmit(onSubmit)();
            }}
            editable={!busy}
            leftAccessory={<Lock size={18} color={colors.textMuted} style={styles.fieldIcon} />}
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
          />
        )}
      />

      <Pressable
        onPress={() => router.push('/forgot-password')}
        accessibilityRole="link"
        accessibilityLabel="Forgot password"
        style={({ pressed }) => [styles.forgot, { opacity: pressed ? 0.6 : 1 }]}
      >
        <Text style={[typography.captionStrong, { color: colors.primary }]}>
          Forgot password?
        </Text>
      </Pressable>

      <PrimaryButton
        label="Sign in"
        onPress={handleSubmit(onSubmit)}
        loading={isSubmitting}
        disabled={busy}
        style={{ marginTop: spacing.xs }}
      />

      <View style={styles.dividerRow}>
        <View style={[styles.line, { backgroundColor: colors.border }]} />
        <Text style={[typography.micro, { color: colors.textMuted }]}>OR</Text>
        <View style={[styles.line, { backgroundColor: colors.border }]} />
      </View>

      <SecondaryButton
        label="Continue with Google"
        onPress={() => runDemo('google')}
        loading={googleLoading}
        disabled={busy}
        icon={<Globe size={18} color={colors.textPrimary} />}
      />

      <Pressable
        onPress={() => runDemo('demo')}
        disabled={busy}
        accessibilityRole="button"
        accessibilityLabel="Continue as demo user"
        style={({ pressed }) => [
          styles.demoCard,
          {
            backgroundColor: colors.primarySoft,
            borderColor: colors.primarySoft,
            borderRadius: radii.card,
            opacity: pressed ? 0.8 : 1,
          },
        ]}
      >
        <View style={[styles.demoIcon, { backgroundColor: colors.surface }]}>
          {demoLoading ? (
            <ActivityIndicator size="small" color={colors.primary} />
          ) : (
            <Sparkles size={18} color={colors.primary} />
          )}
        </View>
        <View style={styles.demoText}>
          <Text style={[typography.bodyStrong, { color: colors.primary }]}>
            Continue as demo user
          </Text>
          <Text style={[typography.micro, { color: colors.textSecondary }]}>
            Explore with pre-filled listings, chats, and favourites
          </Text>
        </View>
        <ArrowRight size={18} color={colors.primary} />
      </Pressable>

      <View style={styles.footer}>
        <Text style={[typography.caption, { color: colors.textSecondary }]}>
          New to ReSell?
        </Text>
        <Pressable
          onPress={() => router.push('/register')}
          accessibilityRole="link"
          accessibilityLabel="Create an account"
          hitSlop={6}
        >
          <Text style={[typography.captionStrong, { color: colors.primary }]}>
            Create an account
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
  fieldIcon: { marginRight: 10 },
  eye: { padding: 4 },
  forgot: { alignSelf: 'flex-end', marginTop: -4 },
  dividerRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginVertical: 2 },
  line: { flex: 1, height: StyleSheet.hairlineWidth },
  demoCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderWidth: 1,
    padding: 14,
  },
  demoIcon: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  demoText: { flex: 1, gap: 2 },
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 6,
    marginTop: 8,
  },
});
