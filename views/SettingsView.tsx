import React, { useState } from 'react';
import { View, Text, Image, TouchableOpacity, ScrollView, StyleSheet, Switch, Linking, Alert } from 'react-native';
import { useRoute, useNavigation } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { User } from '../types';
import { Ionicons } from '@expo/vector-icons';
import Toast from 'react-native-toast-message';
import { signOut, requestPasswordReset } from '../services/authService';
import LoadingSpinner from '../components/LoadingSpinner';
import { colors, spacing, borderRadius } from '../styles/theme';

const SettingsView: React.FC = () => {
  const route = useRoute();
  const navigation = useNavigation();
  const { currentUser, onSignOut } = (route.params as { currentUser: User; onSignOut: () => void }) || {};
  
  if (!currentUser) {
    return (
      <View style={styles.container}>
        <View style={styles.loadingContainer}>
          <LoadingSpinner size="lg" />
        </View>
      </View>
    );
  }
  
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);
  const [darkModeEnabled, setDarkModeEnabled] = useState(true);
  const [resettingPassword, setResettingPassword] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  const handlePasswordReset = async () => {
    setResettingPassword(true);
    const { error } = await requestPasswordReset(currentUser.email);
    if (error) {
      Toast.show({
        type: 'error',
        text1: 'Failed to send reset email',
        text2: error.message,
      });
    } else {
      Toast.show({
        type: 'success',
        text1: 'Password reset link sent',
        text2: 'Check your email inbox.',
      });
    }
    setResettingPassword(false);
  };

  const handleSignOut = async () => {
    setSigningOut(true);
    const { error } = await signOut();
    setSigningOut(false);

    if (error) {
      Toast.show({
        type: 'error',
        text1: 'Failed to sign out',
        text2: 'Please try again.',
      });
      return;
    }

    Toast.show({
      type: 'success',
      text1: 'Signed out',
    });
    if (onSignOut) {
      onSignOut();
    }
    navigation.goBack();
  };

  const handleContactSupport = () => {
    Linking.openURL('mailto:support@revrank.app').catch(() => {
      Alert.alert('Error', 'Could not open email client');
    });
  };

  return (
    <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={styles.backButton}
        >
          <Ionicons name="arrow-back" size={20} color={colors.gray[300]} />
          <Text style={styles.backText}>Back</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Settings</Text>
        <View style={styles.spacer} />
      </View>

      <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent}>
        {/* Profile Section */}
        <View style={styles.section}>
          <View style={styles.profileCard}>
            <Image
              source={{ uri: currentUser.avatar }}
              style={styles.profileAvatar}
            />
            <View style={styles.profileInfo}>
              <Text style={styles.profileLabel}>Signed in as</Text>
              <Text style={styles.profileName}>{currentUser.name}</Text>
              <Text style={styles.profileEmail}>{currentUser.email}</Text>
            </View>
          </View>
        </View>

        {/* Account Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Account</Text>
          <View style={styles.sectionContent}>
            <TouchableOpacity
              style={styles.settingItem}
              onPress={handlePasswordReset}
              disabled={resettingPassword}
            >
              <View style={styles.settingLeft}>
                <Ionicons name="key" size={20} color={colors.brand.primary} />
                <View style={styles.settingText}>
                  <Text style={styles.settingTitle}>Reset password</Text>
                  <Text style={styles.settingDescription}>
                    Send a password reset link to your inbox
                  </Text>
                </View>
              </View>
              <Text style={styles.settingValue}>
                {resettingPassword ? 'Sending...' : 'Email'}
              </Text>
            </TouchableOpacity>

            <View style={styles.settingItem}>
              <View style={styles.settingLeft}>
                <Ionicons name="person" size={20} color={colors.brand.primary} />
                <View style={styles.settingText}>
                  <Text style={styles.settingTitle}>Username login</Text>
                  <Text style={styles.settingDescription}>
                    Sign in with either email or username
                  </Text>
                </View>
              </View>
              <Text style={styles.settingValue}>Enabled</Text>
            </View>
          </View>
        </View>

        {/* Preferences Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Preferences</Text>
          <View style={styles.sectionContent}>
            <TouchableOpacity
              style={styles.settingItem}
              onPress={() => setNotificationsEnabled(!notificationsEnabled)}
            >
              <View style={styles.settingLeft}>
                <Ionicons name="notifications" size={20} color={colors.brand.primary} />
                <View style={styles.settingText}>
                  <Text style={styles.settingTitle}>Push notifications</Text>
                  <Text style={styles.settingDescription}>
                    Get alerts for friend requests and likes
                  </Text>
                </View>
              </View>
              <Text style={styles.settingValue}>
                {notificationsEnabled ? 'ON' : 'OFF'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.settingItem}
              onPress={() => setDarkModeEnabled(!darkModeEnabled)}
            >
              <View style={styles.settingLeft}>
                <Ionicons name="shield" size={20} color={colors.brand.primary} />
                <View style={styles.settingText}>
                  <Text style={styles.settingTitle}>Dark mode</Text>
                  <Text style={styles.settingDescription}>
                    Optimized for car spotting at night
                  </Text>
                </View>
              </View>
              <Text style={styles.settingValue}>
                {darkModeEnabled ? 'ON' : 'OFF'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Support Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Support</Text>
          <View style={styles.sectionContent}>
            <TouchableOpacity
              style={styles.settingItem}
              onPress={handleContactSupport}
            >
              <View style={styles.settingLeft}>
                <Ionicons name="mail" size={20} color={colors.brand.primary} />
                <View style={styles.settingText}>
                  <Text style={styles.settingTitle}>Contact support</Text>
                  <Text style={styles.settingDescription}>
                    Email the RevRank crew for help
                  </Text>
                </View>
              </View>
              <Ionicons name="help-circle" size={18} color={colors.gray[500]} />
            </TouchableOpacity>

            <View style={styles.settingItem}>
              <View style={styles.settingLeft}>
                <Ionicons name="information-circle" size={20} color={colors.brand.primary} />
                <View style={styles.settingText}>
                  <Text style={styles.settingTitle}>Version</Text>
                  <Text style={styles.settingDescription}>
                    RevRank Beta · Build 1.0
                  </Text>
                </View>
              </View>
              <Text style={styles.settingValue}>Latest</Text>
            </View>
          </View>
        </View>
      </ScrollView>

      {/* Sign Out Button */}
      <View style={styles.footer}>
        <TouchableOpacity
          style={[styles.signOutButton, signingOut && styles.signOutButtonDisabled]}
          onPress={handleSignOut}
          disabled={signingOut}
        >
          <Ionicons name="log-out" size={20} color="#FFFFFF" />
          <Text style={styles.signOutText}>
            {signingOut ? 'Signing out...' : 'Sign Out'}
          </Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.brand.dark,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.gray[800],
    backgroundColor: `${colors.brand.dark}CC`,
  },
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  backText: {
    fontSize: 14,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 1,
    color: colors.gray[300],
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '900',
    textTransform: 'uppercase',
    letterSpacing: -0.5,
    color: colors.text.primary,
  },
  spacer: {
    width: 40,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: spacing.md,
    gap: spacing.lg,
  },
  section: {
    gap: spacing.sm,
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: 'bold',
    textTransform: 'uppercase',
    letterSpacing: 2,
    color: colors.gray[500],
    marginBottom: spacing.sm,
  },
  sectionContent: {
    gap: spacing.sm,
  },
  profileCard: {
    backgroundColor: colors.brand.surface,
    borderRadius: borderRadius.xl,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.gray[800],
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  profileAvatar: {
    width: 56,
    height: 56,
    borderRadius: borderRadius.xl,
    borderWidth: 1,
    borderColor: colors.gray[700],
  },
  profileInfo: {
    flex: 1,
  },
  profileLabel: {
    fontSize: 14,
    color: colors.gray[400],
    textTransform: 'uppercase',
    letterSpacing: 2,
    marginBottom: spacing.xs / 2,
  },
  profileName: {
    fontSize: 20,
    fontWeight: '900',
    color: colors.text.primary,
    marginBottom: spacing.xs / 2,
  },
  profileEmail: {
    fontSize: 12,
    color: colors.gray[400],
  },
  settingItem: {
    backgroundColor: `${colors.brand.surface}B3`,
    borderWidth: 1,
    borderColor: colors.gray[800],
    borderRadius: borderRadius.xl,
    padding: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  settingLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    flex: 1,
  },
  settingText: {
    flex: 1,
  },
  settingTitle: {
    fontWeight: '600',
    color: colors.text.primary,
    marginBottom: spacing.xs / 2,
  },
  settingDescription: {
    fontSize: 12,
    color: colors.gray[400],
  },
  settingValue: {
    fontSize: 12,
    fontWeight: 'bold',
    color: colors.gray[300],
    textTransform: 'uppercase',
    letterSpacing: 2,
  },
  footer: {
    padding: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.gray[800],
    backgroundColor: `${colors.brand.dark}CC`,
  },
  signOutButton: {
    width: '100%',
    backgroundColor: '#DC2626',
    paddingVertical: spacing.md,
    borderRadius: borderRadius.xl,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  signOutButtonDisabled: {
    opacity: 0.6,
  },
  signOutText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.brand.dark,
  },
});

export default SettingsView;
