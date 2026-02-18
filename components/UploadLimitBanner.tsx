import React, { useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { UserLimits } from '../types';
import { colors, spacing, borderRadius } from '../styles/theme';

interface UploadLimitBannerProps {
    limits: UserLimits;
    onUnlockClick: () => void;
}

const UploadLimitBanner: React.FC<UploadLimitBannerProps> = ({ limits, onUnlockClick }) => {
    const [remainingTime, setRemainingTime] = useState<string>('');

    useEffect(() => {
        if (!limits.premiumUntil) return;

        const updateTimer = () => {
            const now = new Date();
            const diff = limits.premiumUntil!.getTime() - now.getTime();

            if (diff <= 0) {
                setRemainingTime('Expired');
                return;
            }

            const minutes = Math.floor(diff / 1000 / 60);
            const seconds = Math.floor((diff / 1000) % 60);

            setRemainingTime(`${minutes}:${seconds.toString().padStart(2, '0')}`);
        };

        updateTimer();
        const interval = setInterval(updateTimer, 1000);

        return () => clearInterval(interval);
    }, [limits.premiumUntil]);

    // Premium active banner
    if (limits.isPremium) {
        return (
            <View style={[styles.banner, styles.premiumBanner]}>
                <View style={styles.iconContainer}>
                    <Ionicons name="flash" size={20} color={colors.brand.accent} />
                </View>
                <View style={styles.content}>
                    <Text style={styles.premiumTitle}>Premium Active</Text>
                    <View style={styles.timeContainer}>
                        <Ionicons name="time" size={12} color={colors.gray[400]} />
                        <Text style={styles.timeText}>{remainingTime} remaining</Text>
                    </View>
                </View>
            </View>
        );
    }

    // Warning banner (approaching limit)
    if (limits.remainingUploads <= 2 && limits.remainingUploads > 0) {
        return (
            <View style={[styles.banner, styles.warningBanner]}>
                <Ionicons name="alert-circle" size={20} color="#FBBF24" />
                <View style={styles.content}>
                    <Text style={styles.warningTitle}>
                        {limits.remainingUploads} {limits.remainingUploads === 1 ? 'upload' : 'uploads'} remaining
                    </Text>
                    <Text style={styles.warningSubtitle}>Watch an ad to unlock unlimited uploads</Text>
                </View>
            </View>
        );
    }

    // Limit reached banner
    if (limits.remainingUploads === 0) {
        return (
            <View style={[styles.banner, styles.limitBanner]}>
                <View style={styles.limitHeader}>
                    <View style={styles.iconContainer}>
                        <Ionicons name="alert-circle" size={20} color="#F87171" />
                    </View>
                    <View style={styles.content}>
                        <Text style={styles.limitTitle}>Upload Limit Reached</Text>
                        <Text style={styles.limitSubtitle}>Max {limits.maxUploadsPerHour} per hour</Text>
                    </View>
                </View>

                <TouchableOpacity style={styles.unlockButton} onPress={onUnlockClick}>
                    <Ionicons name="flash" size={16} color="#FFFFFF" />
                    <Text style={styles.unlockButtonText}>Watch Ad to Unlock Premium</Text>
                </TouchableOpacity>

                <Text style={styles.unlockSubtext}>
                    Get unlimited uploads for 1 hour
                </Text>
            </View>
        );
    }

    // No banner needed
    return null;
};

const styles = StyleSheet.create({
    banner: {
        marginHorizontal: spacing.md,
        marginTop: spacing.md,
        padding: spacing.sm,
        borderRadius: borderRadius.xl,
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.sm,
    },
    premiumBanner: {
        backgroundColor: 'rgba(16, 185, 129, 0.2)',
        borderWidth: 1,
        borderColor: 'rgba(16, 185, 129, 0.3)',
    },
    warningBanner: {
        backgroundColor: 'rgba(161, 98, 7, 0.2)',
        borderWidth: 1,
        borderColor: 'rgba(217, 119, 6, 0.3)',
    },
    limitBanner: {
        backgroundColor: 'rgba(127, 29, 29, 0.3)',
        borderWidth: 1,
        borderColor: 'rgba(239, 68, 68, 0.5)',
        padding: spacing.md,
        flexDirection: 'column',
    },
    iconContainer: {
        width: 40,
        height: 40,
        backgroundColor: 'rgba(16, 185, 129, 0.2)',
        borderRadius: borderRadius.full,
        justifyContent: 'center',
        alignItems: 'center',
    },
    content: {
        flex: 1,
    },
    premiumTitle: {
        color: colors.brand.accent,
        fontWeight: 'bold',
        fontSize: 14,
    },
    timeContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.xs,
        marginTop: spacing.xs,
    },
    timeText: {
        color: colors.gray[400],
        fontSize: 12,
    },
    warningTitle: {
        color: '#FDE047',
        fontWeight: '600',
        fontSize: 14,
    },
    warningSubtitle: {
        color: colors.gray[400],
        fontSize: 12,
        marginTop: spacing.xs,
    },
    limitHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.sm,
        marginBottom: spacing.sm,
    },
    limitTitle: {
        color: '#FCA5A5',
        fontWeight: 'bold',
        fontSize: 14,
    },
    limitSubtitle: {
        color: colors.gray[400],
        fontSize: 12,
        marginTop: spacing.xs,
    },
    unlockButton: {
        width: '100%',
        backgroundColor: colors.brand.primary,
        paddingVertical: spacing.sm,
        borderRadius: borderRadius.md,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: spacing.sm,
        marginBottom: spacing.xs,
    },
    unlockButtonText: {
        color: '#FFFFFF',
        fontWeight: 'bold',
    },
    unlockSubtext: {
        fontSize: 12,
        color: colors.gray[500],
        textAlign: 'center',
    },
});

export default UploadLimitBanner;
