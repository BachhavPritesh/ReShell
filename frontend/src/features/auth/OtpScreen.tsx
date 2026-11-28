import { useLocalSearchParams, useRouter } from 'expo-router';
import { AlertCircle, ArrowRight, KeyRound, ShieldCheck } from 'lucide-react-native';
import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputInstance,
} from 'react-native';

import { PrimaryButton } from '@/components/common';
import { OTP_CODE } from '@/constants/config';
import { authService } from '@/services';
import { useAuthStore } from '@/store/authStore';
import { useToastStore } from '@/store/toastStore';
import { useTheme } from '@/theme';
import { getErrorMessage } from '@/utils/errors';
import { AuthScaffold } from './AuthScaffold';

const EMPTY = ['', '', '', '', '', ''];

export function OtpScreen() {
  const { colors, typography, radii, spacing } = useTheme();
  const router = useRouter();
  const params = useLocalSearchParams<{ email?: string }>();
  const pending = useAuthStore((state) => state.pendingRegistration);
  const signIn = useAuthStore((state) => state.signIn);
  const clearPending = useAuthStore((state) => state.clearPendingRegistration);
  const showToast = useToastStore((state) => state.show);

  const [digits, setDigits] = useState<string[]>(EMPTY);
  const [focusedIndex, setFocusedIndex] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [verifying, setVerifying] = useState(false);
  const [resending, setResending] = useState(false);
  const [seconds, setSeconds] = useState(30);
  const refs = useRef<(TextInputInstance | null)[]>([]);

  useEffect(() => {
    if (seconds <= 0) return;
    const timer = setTimeout(() => setSeconds((value) => value - 1), 1000);
    return () => clearTimeout(timer);
  }, [seconds]);

  if (!pending) {
    return (
      <AuthScaffold
        showBack
        headerTitle="Verification"
        title="This code has expired"
        subtitle="We couldn’t find a pending registration on this device. Start again to receive a fresh code."
      >
        <PrimaryButton
          label="Create an account"
          onPress={() => router.replace('/register')}
        />
        <Pressable
          onPress={() => router.replace('/login')}
          accessibilityRole="link"
          accessibilityLabel="Back to sign in"
          style={styles.centerLink}
        >
          <Text style={[typography.captionStrong, { color: colors.primary }]}>
            Back to sign in
          </Text>
        </Pressable>
      </AuthScaffold>
    );
  }

  const email = pending.email || params.email || '';

  const handleChange = (index: number, text: string) => {
    setError(null);
    const cleaned = text.replace(/\D/g, '');
    if (!cleaned) {
      setDigits((current) => {
        const next = [...current];
        next[index] = '';
        return next;
      });
      return;
    }

    if (cleaned.length > 1) {
      const next = [...digits];
      let cursor = index;
      for (const char of cleaned) {
        if (cursor > 5) break;
        next[cursor] = char;
        cursor += 1;
      }
      setDigits(next);
      const focus = Math.min(cursor, 5);
      refs.current[focus]?.focus();
      setFocusedIndex(focus);
      return;
    }

    setDigits((current) => {
      const next = [...current];
      next[index] = cleaned;
      return next;
    });
    if (index < 5) {
      refs.current[index + 1]?.focus();
      setFocusedIndex(index + 1);
    }
  };

  const handleKeyPress = (index: number, key: string) => {
    if (key !== 'Backspace') return;
    if (digits[index] || index === 0) return;
    setDigits((current) => {
      const next = [...current];
      next[index - 1] = '';
      return next;
    });
    refs.current[index - 1]?.focus();
    setFocusedIndex(index - 1);
  };

  const fillDemoCode = () => {
    setDigits(OTP_CODE.split(''));
    setError(null);
    refs.current[5]?.focus();
    setFocusedIndex(5);
  };

  const verify = async () => {
    const code = digits.join('');
    if (code.length !== 6) {
      setError('Enter the complete 6-digit code.');
      return;
    }

    setVerifying(true);
    setError(null);
    try {
      await authService.verifyOtp(code);
      const result = await authService.signUp(
        pending.name,
        pending.email,
        pending.password,
        undefined,
        pending.phone,
      );
      signIn(result.user, result.token, false, result.refreshToken);
      clearPending();
      showToast({ message: 'Your account is ready. Welcome to ReSell.' });
    } catch (submitError) {
      setError(getErrorMessage(submitError));
      setVerifying(false);
    }
  };

  const resend = async () => {
    if (seconds > 0 || resending) return;
    setResending(true);
    setError(null);
    try {
      await authService.sendOtp(pending.phone);
      setSeconds(30);
      setDigits(EMPTY);
      setFocusedIndex(0);
      refs.current[0]?.focus();
      showToast({ message: 'A new verification code is on its way.' });
    } catch (resendError) {
      setError(getErrorMessage(resendError));
    } finally {
      setResending(false);
    }
  };

  const editDetails = () => {
    if (router.canGoBack()) router.back();
    else router.replace('/register');
  };

  return (
    <AuthScaffold
      showBack
      headerTitle="Verification"
      title="Verify your number"
      subtitle={`Enter the 6-digit code sent to +91 ${pending.phone} to verify ${email}.`}
    >
      <View
        style={[
          styles.otpRow,
          { borderRadius: radii.input },
        ]}
      >
        {digits.map((digit, index) => (
          <TextInput
            key={index}
            ref={(input) => {
              refs.current[index] = input;
            }}
            value={digit}
            onChangeText={(text) => handleChange(index, text)}
            onKeyPress={({ nativeEvent }) => handleKeyPress(index, nativeEvent.key)}
            onFocus={() => setFocusedIndex(index)}
            keyboardType="number-pad"
            inputMode="numeric"
            maxLength={6}
            autoFocus={index === 0}
            selectTextOnFocus
            accessibilityLabel={`Verification digit ${index + 1}`}
            style={[
              styles.otpInput,
              typography.h2,
              {
                color: colors.textPrimary,
                backgroundColor: colors.surface,
                borderRadius: radii.input,
                borderColor: error
                  ? colors.danger
                  : focusedIndex === index
                    ? colors.primary
                    : colors.border,
              },
            ]}
          />
        ))}
      </View>

      {error ? (
        <View
          style={[
            styles.errorBox,
            { backgroundColor: colors.dangerSoft, borderRadius: radii.input },
          ]}
        >
          <AlertCircle size={16} color={colors.danger} />
          <Text style={[typography.caption, styles.errorText, { color: colors.danger }]}>
            {error}
          </Text>
        </View>
      ) : null}

      <Pressable
        onPress={fillDemoCode}
        accessibilityRole="button"
        accessibilityLabel="Fill demo code 123456"
        style={({ pressed }) => [
          styles.hintCard,
          {
            backgroundColor: colors.surfaceMuted,
            borderRadius: radii.input,
            opacity: pressed ? 0.8 : 1,
          },
        ]}
      >
        <View style={[styles.hintIcon, { backgroundColor: colors.surface }]}>
          <KeyRound size={17} color={colors.primary} />
        </View>
        <View style={styles.hintText}>
          <Text style={[typography.captionStrong, { color: colors.textPrimary }]}>
            Demo code: {OTP_CODE}
          </Text>
          <Text style={[typography.micro, { color: colors.textSecondary }]}>
            Tap to fill it automatically
          </Text>
        </View>
        <ArrowRight size={16} color={colors.textMuted} />
      </Pressable>

      <PrimaryButton
        label="Verify and continue"
        onPress={verify}
        loading={verifying}
        disabled={verifying || resending}
        icon={<ShieldCheck size={18} color={colors.onPrimary} />}
        style={{ marginTop: spacing.xs }}
      />

      <View style={styles.resendRow}>
        <Text style={[typography.caption, { color: colors.textSecondary }]}>
          Didn’t get the code?
        </Text>
        {seconds > 0 ? (
          <Text style={[typography.captionStrong, { color: colors.textMuted }]}>
            Resend in 0:{seconds.toString().padStart(2, '0')}
          </Text>
        ) : (
          <Pressable
            onPress={resend}
            disabled={resending}
            accessibilityRole="button"
            accessibilityLabel="Resend verification code"
            hitSlop={6}
          >
            {resending ? (
              <ActivityIndicator size="small" color={colors.primary} />
            ) : (
              <Text style={[typography.captionStrong, { color: colors.primary }]}>
                Resend code
              </Text>
            )}
          </Pressable>
        )}
      </View>

      <Pressable
        onPress={editDetails}
        accessibilityRole="button"
        accessibilityLabel="Edit registration details"
        style={({ pressed }) => [styles.centerLink, { opacity: pressed ? 0.6 : 1 }]}
      >
        <Text style={[typography.captionStrong, { color: colors.primary }]}>
          Wrong details? Edit them
        </Text>
      </Pressable>
    </AuthScaffold>
  );
}

const styles = StyleSheet.create({
  otpRow: { flexDirection: 'row', gap: 8, width: '100%' },
  otpInput: {
    flex: 1,
    minWidth: 0,
    maxWidth: 58,
    height: 58,
    borderWidth: 1.5,
    textAlign: 'center',
    paddingHorizontal: 0,
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    padding: 12,
  },
  errorText: { flex: 1 },
  hintCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  hintIcon: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hintText: { flex: 1, gap: 1 },
  resendRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 6,
  },
  centerLink: { alignItems: 'center', paddingVertical: 4 },
});
