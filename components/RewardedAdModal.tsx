import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, Modal, StyleSheet, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { showRewardedAd } from '../services/adService';
import { colors, spacing, borderRadius } from '../styles/theme';

interface RewardedAdModalProps {
    visible: boolean;
    onClose: () => void;
    onAdCompleted: () => void;
}

const RewardedAdModal: React.FC<RewardedAdModalProps> = ({ visible, onClose, onAdCompleted }) => {
    const [isWatching, setIsWatching] = useState(false);
    const [countdown, setCountdown] = useState(5);
    const [isComplete, setIsComplete] = useState(false);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        if (!visible) {
            // Reset state when modal closes
            setIsWatching(false);
            setCountdown(5);
            setIsComplete(false);
            setError(null);
        }
    }, [visible]);

    const handleWatchAd = async () => {
        setIsWatching(true);
        setError(null);

        // Start countdown
        const timer = setInterval(() => {
            setCountdown((prev) => {
                if (prev <= 1) {
                    clearInterval(timer);
                    return 0;
                }
                return prev - 1;
            });
        }, 1000);

        // Show rewarded ad (simulated)
        const result = await showRewardedAd();

        clearInterval(timer);

        if (result.success) {
            setIsComplete(true);
            setTimeout(() => {
                onAdCompleted();
                onClose();
            }, 2000);
        } else {
            setError(result.error || 'Failed to load ad');
            setIsWatching(false);
            setCountdown(5);
        }
    };

    return (
        <Modal
            visible={visible}
            transparent
            animationType="fade"
            onRequestClose={onClose}
        >
            <View style={styles.overlay}>
                <View style={styles.container}>
                    <TouchableOpacity style={styles.closeButton} onPress={onClose}>
                        <Ionicons name="close" size={24} color={colors.gray[400]} />
                    </TouchableOpacity>

                    {!isWatching && !isComplete && (
                        <>
                            <View style={styles.iconCircle}>
                                <Ionicons name="play" size={32} color="#FFFFFF" />
                            </View>

                            <Text style={styles.title}>Unlock Premium</Text>
                            <Text style={styles.subtitle}>
                                Watch a quick ad to unlock unlimited uploads for 1 hour!
                            </Text>

                            {error && (
                                <View style={styles.errorContainer}>
                                    <Text style={styles.errorText}>{error}</Text>
                                </View>
                            )}

                            <TouchableOpacity style={styles.watchButton} onPress={handleWatchAd}>
                                <Text style={styles.watchButtonText}>Watch Ad ({countdown}s)</Text>
                            </TouchableOpacity>

                            <Text style={styles.disclaimer}>
                                This is a simulated ad. In production, you'll see a real rewarded ad.
                            </Text>
                        </>
                    )}

                    {isWatching && !isComplete && (
                        <View style={styles.watchingContainer}>
                            <ActivityIndicator size="large" color={colors.brand.primary} />
                            <Text style={styles.watchingTitle}>Watching Ad...</Text>
                            <Text style={styles.watchingSubtitle}>{countdown}s remaining</Text>
                        </View>
                    )}

                    {isComplete && (
                        <View style={styles.completeContainer}>
                            <View style={styles.checkCircle}>
                                <Ionicons name="checkmark" size={32} color="#FFFFFF" />
                            </View>
                            <Text style={styles.completeTitle}>Premium Unlocked!</Text>
                            <Text style={styles.completeSubtitle}>Unlimited uploads for 1 hour</Text>
                        </View>
                    )}
                </View>
            </View>
        </Modal>
    );
};

const styles = StyleSheet.create({
    overlay: {
        flex: 1,
        backgroundColor: 'rgba(0, 0, 0, 0.8)',
        justifyContent: 'center',
        alignItems: 'center',
        padding: spacing.md,
    },
    container: {
        backgroundColor: colors.brand.surface,
        borderRadius: borderRadius.xl,
        padding: spacing.lg,
        maxWidth: 400,
        width: '100%',
        position: 'relative',
    },
    closeButton: {
        position: 'absolute',
        top: spacing.md,
        right: spacing.md,
        zIndex: 10,
    },
    iconCircle: {
        width: 64,
        height: 64,
        backgroundColor: colors.brand.primary,
        borderRadius: borderRadius.full,
        justifyContent: 'center',
        alignItems: 'center',
        alignSelf: 'center',
        marginBottom: spacing.md,
    },
    title: {
        fontSize: 24,
        fontWeight: 'bold',
        color: colors.text.primary,
        textAlign: 'center',
        marginBottom: spacing.xs,
    },
    subtitle: {
        color: colors.gray[400],
        textAlign: 'center',
        marginBottom: spacing.lg,
    },
    errorContainer: {
        backgroundColor: 'rgba(127, 29, 29, 0.3)',
        borderWidth: 1,
        borderColor: 'rgba(239, 68, 68, 0.5)',
        borderRadius: borderRadius.md,
        padding: spacing.sm,
        marginBottom: spacing.md,
    },
    errorText: {
        color: '#FCA5A5',
        fontSize: 14,
        textAlign: 'center',
    },
    watchButton: {
        width: '100%',
        backgroundColor: colors.brand.primary,
        paddingVertical: spacing.md,
        borderRadius: borderRadius.xl,
        marginBottom: spacing.md,
    },
    watchButtonText: {
        color: '#FFFFFF',
        fontWeight: 'bold',
        textAlign: 'center',
    },
    disclaimer: {
        fontSize: 12,
        color: colors.gray[600],
        textAlign: 'center',
    },
    watchingContainer: {
        alignItems: 'center',
        paddingVertical: spacing.xl,
    },
    watchingTitle: {
        color: colors.text.primary,
        fontWeight: 'bold',
        fontSize: 18,
        marginTop: spacing.md,
        marginBottom: spacing.xs,
    },
    watchingSubtitle: {
        color: colors.gray[400],
    },
    completeContainer: {
        alignItems: 'center',
        paddingVertical: spacing.xl,
    },
    checkCircle: {
        width: 64,
        height: 64,
        backgroundColor: '#10B981',
        borderRadius: borderRadius.full,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: spacing.md,
    },
    completeTitle: {
        fontSize: 24,
        fontWeight: 'bold',
        color: colors.text.primary,
        marginBottom: spacing.xs,
    },
    completeSubtitle: {
        color: colors.gray[400],
    },
});

export default RewardedAdModal;
