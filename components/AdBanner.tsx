import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { colors, spacing } from '../styles/theme';

interface AdBannerProps {
  position?: 'top' | 'bottom';
  style?: any;
}

const AdBanner: React.FC<AdBannerProps> = ({ position = 'bottom', style }) => {
  return (
    <View style={[
      styles.container,
      position === 'top' ? styles.topBorder : styles.bottomBorder,
      style
    ]}>
      <View style={styles.gradientOverlay} />
      <Text style={styles.label}>Advertisement</Text>
      <Text style={styles.subtitle}>AdMob Placeholder</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: '100%',
    height: 56,
    backgroundColor: colors.gray[800],
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
    overflow: 'hidden',
  },
  topBorder: {
    borderBottomWidth: 1,
    borderBottomColor: colors.gray[700],
  },
  bottomBorder: {
    borderTopWidth: 1,
    borderTopColor: colors.gray[700],
  },
  gradientOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: colors.gray[700],
    opacity: 0.5,
  },
  label: {
    fontSize: 10,
    color: colors.gray[500],
    fontFamily: 'monospace',
    letterSpacing: 2,
    textTransform: 'uppercase',
    borderWidth: 1,
    borderColor: colors.gray[600],
    paddingHorizontal: spacing.xs,
    paddingVertical: 2,
    borderRadius: 4,
    zIndex: 10,
  },
  subtitle: {
    fontSize: 12,
    color: colors.gray[400],
    fontWeight: '600',
    marginTop: spacing.xs,
    zIndex: 10,
  },
});

export default AdBanner;
