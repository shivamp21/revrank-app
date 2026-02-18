import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, ScrollView, StyleSheet, ActivityIndicator } from 'react-native';
import { User } from '../types';
import { Ionicons } from '@expo/vector-icons';
import { signIn, signUp, signInWithGoogle, requestPasswordReset } from '../services/authService';
import Toast from 'react-native-toast-message';
import { colors, spacing, borderRadius } from '../styles/theme';

interface LoginViewProps {
  onLogin: (user: User) => void;
}

const LoginView: React.FC<LoginViewProps> = ({ onLogin }) => {
  const [isSignUp, setIsSignUp] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [username, setUsername] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [resettingPassword, setResettingPassword] = useState(false);

  const handleForgotPassword = async () => {
    if (isSignUp) return;
    if (!email.trim()) {
      Toast.show({
        type: 'error',
        text1: 'Enter your email or username first',
      });
      return;
    }

    setResettingPassword(true);
    const { error } = await requestPasswordReset(email.trim());
    if (error) {
      Toast.show({
        type: 'error',
        text1: 'Could not send reset email',
        text2: error.message,
      });
    } else {
      Toast.show({
        type: 'success',
        text1: 'Password reset link sent!',
        text2: 'Check your inbox.',
      });
    }
    setResettingPassword(false);
  };

  const handleSubmit = async () => {
    setLoading(true);

    try {
      if (isSignUp) {
        if (!username.trim()) {
          Toast.show({
            type: 'error',
            text1: 'Please enter a username',
          });
          setLoading(false);
          return;
        }

        if (!email.includes('@')) {
          Toast.show({
            type: 'error',
            text1: 'Please enter a valid email address.',
          });
          setLoading(false);
          return;
        }

        const { user, error } = await signUp(email, password, username);

        if (error) {
          Toast.show({
            type: 'error',
            text1: 'Sign up failed',
            text2: error.message,
          });
        } else if (user) {
          Toast.show({
            type: 'success',
            text1: 'Account created successfully!',
          });
          onLogin(user);
        } else {
          Toast.show({
            type: 'info',
            text1: 'Please check your email to confirm your account',
          });
        }
      } else {
        const { user, error } = await signIn(email, password);

        if (error) {
          Toast.show({
            type: 'error',
            text1: 'Sign in failed',
            text2: error.message,
          });
          setLoading(false);
        } else if (user) {
          Toast.show({
            type: 'success',
            text1: 'Welcome back!',
          });
          setTimeout(() => {
            onLogin(user);
          }, 100);
        } else {
          Toast.show({
            type: 'error',
            text1: 'Sign in failed - user not found',
          });
          setLoading(false);
        }
      }
    } catch (error: any) {
      Toast.show({
        type: 'error',
        text1: 'An error occurred',
        text2: error.message,
      });
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setLoading(true);
    const { error } = await signInWithGoogle();

    if (error) {
      Toast.show({
        type: 'error',
        text1: 'Google sign in failed',
        text2: error.message,
      });
      setLoading(false);
    }
  };

  return (
    <ScrollView 
      style={styles.container}
      contentContainerStyle={styles.scrollContent}
      keyboardShouldPersistTaps="handled"
    >
      <View style={styles.content}>
        <View style={styles.iconContainer}>
          <Ionicons name="car-sport" size={64} color={colors.brand.primary} />
        </View>

        <Text style={styles.title}>
          REV<Text style={styles.titleAccent}>RANK</Text>
        </Text>
        <Text style={styles.subtitle}>
          {isSignUp ? 'Create your account' : 'Snap cars. Get stats. Compete.'}
        </Text>

        <View style={styles.form}>
          {isSignUp && (
            <View style={styles.inputContainer}>
              <Text style={styles.label}>Username</Text>
              <TextInput
                style={styles.input}
                value={username}
                onChangeText={setUsername}
                placeholder="SpeedDemon"
                placeholderTextColor={colors.gray[600]}
                autoCapitalize="none"
                autoCorrect={false}
              />
            </View>
          )}

          <View style={styles.inputContainer}>
            <Text style={styles.label}>
              {isSignUp ? 'Email' : 'Email or Username'}
            </Text>
            <View style={styles.inputWrapper}>
              <Ionicons name="mail" size={20} color={colors.gray[500]} style={styles.inputIcon} />
              <TextInput
                style={[styles.input, styles.inputWithIcon]}
                value={email}
                onChangeText={setEmail}
                placeholder={isSignUp ? 'racer@example.com' : 'racer@example.com or SpeedDemon'}
                placeholderTextColor={colors.gray[600]}
                keyboardType={isSignUp ? 'email-address' : 'default'}
                autoCapitalize="none"
                autoCorrect={false}
              />
            </View>
          </View>

          <View style={styles.inputContainer}>
            <Text style={styles.label}>Password</Text>
            <View style={styles.inputWrapper}>
              <Ionicons name="lock-closed" size={20} color={colors.gray[500]} style={styles.inputIcon} />
              <TextInput
                style={[styles.input, styles.inputWithIcon]}
                value={password}
                onChangeText={setPassword}
                placeholder="••••••••"
                placeholderTextColor={colors.gray[600]}
                secureTextEntry={!showPassword}
                autoCapitalize="none"
                autoCorrect={false}
              />
              <TouchableOpacity
                style={styles.eyeButton}
                onPress={() => setShowPassword(!showPassword)}
              >
                <Ionicons 
                  name={showPassword ? 'eye-off' : 'eye'} 
                  size={20} 
                  color={colors.gray[500]} 
                />
              </TouchableOpacity>
            </View>
          </View>

          {!isSignUp && (
            <TouchableOpacity
              style={styles.forgotPasswordButton}
              onPress={handleForgotPassword}
              disabled={resettingPassword || loading}
            >
              <Text style={styles.forgotPasswordText}>
                {resettingPassword ? 'Sending reset link...' : 'Forgot password?'}
              </Text>
            </TouchableOpacity>
          )}

          <TouchableOpacity
            style={[styles.submitButton, loading && styles.submitButtonDisabled]}
            onPress={handleSubmit}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <>
                <Ionicons name="flash" size={20} color="#FFFFFF" />
                <Text style={styles.submitButtonText}>
                  {isSignUp ? 'CREATE ACCOUNT' : 'START ENGINE'}
                </Text>
              </>
            )}
          </TouchableOpacity>
        </View>

        <View style={styles.divider}>
          <View style={styles.dividerLine} />
          <Text style={styles.dividerText}>or</Text>
          <View style={styles.dividerLine} />
        </View>

        <TouchableOpacity
          style={[styles.googleButton, loading && styles.googleButtonDisabled]}
          onPress={handleGoogleSignIn}
          disabled={loading}
        >
          <Ionicons name="logo-google" size={20} color="#4285F4" />
          <Text style={styles.googleButtonText}>Continue with Google</Text>
        </TouchableOpacity>

        <View style={styles.switchContainer}>
          <Text style={styles.switchText}>
            {isSignUp ? 'Already have an account?' : "Don't have an account?"}{' '}
          </Text>
          <TouchableOpacity onPress={() => setIsSignUp(!isSignUp)}>
            <Text style={styles.switchLink}>
              {isSignUp ? 'Sign In' : 'Sign Up'}
            </Text>
          </TouchableOpacity>
        </View>

        <Text style={styles.disclaimer}>
          By continuing, you agree to our Terms of Service and Privacy Policy.
        </Text>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.brand.dark,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: spacing.lg,
  },
  content: {
    alignItems: 'center',
    maxWidth: 400,
    width: '100%',
    alignSelf: 'center',
  },
  iconContainer: {
    backgroundColor: colors.brand.surface,
    padding: spacing.md,
    borderRadius: borderRadius.xl,
    marginBottom: spacing.xl,
    borderWidth: 1,
    borderColor: `${colors.brand.surface}80`,
  },
  title: {
    fontSize: 36,
    fontWeight: '900',
    fontStyle: 'italic',
    color: colors.text.primary,
    marginBottom: spacing.xs,
    letterSpacing: -1,
  },
  titleAccent: {
    color: colors.brand.primary,
  },
  subtitle: {
    color: colors.gray[400],
    textAlign: 'center',
    marginBottom: spacing.xxl,
  },
  form: {
    width: '100%',
    gap: spacing.md,
  },
  inputContainer: {
    marginBottom: spacing.md,
  },
  label: {
    fontSize: 12,
    fontWeight: 'bold',
    color: colors.gray[500],
    textTransform: 'uppercase',
    marginBottom: spacing.xs,
    marginLeft: spacing.xs,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    position: 'relative',
  },
  inputIcon: {
    position: 'absolute',
    left: spacing.md,
    zIndex: 1,
  },
  input: {
    width: '100%',
    backgroundColor: colors.gray[900],
    borderWidth: 1,
    borderColor: colors.gray[700],
    color: colors.text.primary,
    padding: spacing.md,
    borderRadius: borderRadius.xl,
    fontSize: 16,
  },
  inputWithIcon: {
    paddingLeft: spacing.xxl + spacing.xs,
  },
  eyeButton: {
    position: 'absolute',
    right: spacing.md,
    zIndex: 1,
  },
  forgotPasswordButton: {
    alignSelf: 'flex-end',
    marginTop: -spacing.sm,
    marginBottom: spacing.sm,
  },
  forgotPasswordText: {
    fontSize: 12,
    fontWeight: 'bold',
    color: colors.brand.primary,
  },
  submitButton: {
    width: '100%',
    backgroundColor: colors.brand.primary,
    paddingVertical: spacing.md,
    borderRadius: borderRadius.xl,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    marginTop: spacing.sm,
  },
  submitButtonDisabled: {
    opacity: 0.5,
  },
  submitButtonText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
    fontSize: 16,
  },
  divider: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '100%',
    marginVertical: spacing.lg,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: colors.gray[700],
  },
  dividerText: {
    marginHorizontal: spacing.sm,
    fontSize: 12,
    textTransform: 'uppercase',
    color: colors.gray[500],
    backgroundColor: colors.brand.dark,
    paddingHorizontal: spacing.sm,
  },
  googleButton: {
    width: '100%',
    backgroundColor: '#FFFFFF',
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.xl,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  googleButtonDisabled: {
    opacity: 0.5,
  },
  googleButtonText: {
    color: '#374151',
    fontWeight: 'bold',
  },
  switchContainer: {
    flexDirection: 'row',
    marginTop: spacing.lg,
    marginBottom: spacing.xl,
  },
  switchText: {
    color: colors.gray[400],
    fontSize: 14,
  },
  switchLink: {
    color: colors.brand.primary,
    fontWeight: 'bold',
    fontSize: 14,
  },
  disclaimer: {
    marginTop: spacing.xl,
    fontSize: 12,
    color: colors.gray[600],
    textAlign: 'center',
    paddingHorizontal: spacing.md,
  },
});

export default LoginView;
