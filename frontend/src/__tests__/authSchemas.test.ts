import {
  forgotPasswordSchema,
  loginSchema,
  otpSchema,
  registerSchema,
} from '@/features/auth/schemas';

describe('loginSchema', () => {
  test('rejects invalid email and short password', () => {
    const result = loginSchema.safeParse({ email: 'bad', password: 'short' });
    expect(result.success).toBe(false);
  });

  test('accepts the demo credentials', () => {
    const result = loginSchema.safeParse({
      email: 'demo@resell.app',
      password: 'demo1234',
    });
    expect(result.success).toBe(true);
  });

  test('trims the email before validation', () => {
    const result = loginSchema.safeParse({
      email: '  demo@resell.app ',
      password: 'demo1234',
    });
    expect(result.success).toBe(true);
    if (result.success) expect(result.data.email).toBe('demo@resell.app');
  });
});

describe('registerSchema', () => {
  const valid = {
    name: 'Riya Kapoor',
    email: 'riya@example.com',
    phone: '9876543210',
    password: 'password1',
    confirmPassword: 'password1',
    acceptedTerms: true,
  };

  test('accepts valid registration data', () => {
    expect(registerSchema.safeParse(valid).success).toBe(true);
  });

  test('rejects mismatched passwords', () => {
    const result = registerSchema.safeParse({
      ...valid,
      confirmPassword: 'password2',
    });
    expect(result.success).toBe(false);
  });

  test('rejects unaccepted terms', () => {
    const result = registerSchema.safeParse({
      ...valid,
      acceptedTerms: false,
    });
    expect(result.success).toBe(false);
  });

  test('rejects invalid Indian mobile numbers', () => {
    expect(registerSchema.safeParse({ ...valid, phone: '1234567890' }).success).toBe(
      false,
    );
    expect(registerSchema.safeParse({ ...valid, phone: '98765' }).success).toBe(false);
  });
});

describe('otpSchema', () => {
  test('accepts exactly six digits', () => {
    expect(otpSchema.safeParse({ code: '123456' }).success).toBe(true);
    expect(otpSchema.safeParse({ code: '12345' }).success).toBe(false);
    expect(otpSchema.safeParse({ code: '12345a' }).success).toBe(false);
  });
});

describe('forgotPasswordSchema', () => {
  test('validates the email', () => {
    expect(forgotPasswordSchema.safeParse({ email: 'demo@resell.app' }).success).toBe(
      true,
    );
    expect(forgotPasswordSchema.safeParse({ email: 'nope' }).success).toBe(false);
  });
});
