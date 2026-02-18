import React, { useState } from 'react';
import { View, Text, TouchableOpacity, Image, ScrollView, StyleSheet, Alert } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { CarSpot } from '../types';
import { deleteSpot } from '../services/spotService';
import Toast from 'react-native-toast-message';
import { formatDistanceToNow } from 'date-fns';
import { colors, spacing, borderRadius } from '../styles/theme';

interface SpotDetailModalProps {
    route: {
        params: {
            spot: CarSpot;
            onDeleted?: () => void;
        };
    };
}

const SpotDetailModal: React.FC<SpotDetailModalProps> = ({ route }) => {
    const { spot, onDeleted } = route.params;
    const navigation = useNavigation();
    const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
    const [deleting, setDeleting] = useState(false);

    const handleDelete = async () => {
        setDeleting(true);

        try {
            await deleteSpot(spot.id, spot.userId);
            Toast.show({
                type: 'success',
                text1: `Removed ${spot.make} ${spot.model} from garage`,
                text2: `-${spot.score} points`,
            });
            if (onDeleted) {
                onDeleted();
            }
            navigation.goBack();
        } catch (error: any) {
            Toast.show({
                type: 'error',
                text1: 'Failed to delete car',
                text2: error.message,
            });
            setDeleting(false);
        }
    };

    return (
        <View style={styles.container}>
            <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent}>
                {/* Close button */}
                <TouchableOpacity
                    style={styles.closeButton}
                    onPress={() => navigation.goBack()}
                >
                    <Ionicons name="close" size={24} color="#FFFFFF" />
                </TouchableOpacity>

                {/* Car Image */}
                <View style={styles.imageContainer}>
                    <Image
                        source={{ uri: spot.imageBase64 }}
                        style={styles.image}
                        resizeMode="cover"
                    />
                    {/* Score Badge */}
                    <View style={styles.scoreBadge}>
                        <Ionicons name="speedometer" size={18} color={colors.brand.accent} />
                        <Text style={styles.scoreText}>{spot.score}</Text>
                    </View>
                </View>

                {/* Details */}
                <View style={styles.details}>
                    {/* Title */}
                    <View style={styles.titleContainer}>
                        <Text style={styles.title}>
                            {spot.year} {spot.make}
                        </Text>
                        <Text style={styles.subtitle}>{spot.model}</Text>
                    </View>

                    {/* Stats Grid */}
                    <View style={styles.statsGrid}>
                        <View style={styles.statCard}>
                            <Text style={styles.statLabel}>Power</Text>
                            <Text style={styles.statValue}>{spot.stats.horsepower} HP</Text>
                        </View>
                        <View style={styles.statCard}>
                            <Text style={styles.statLabel}>0-60 mph</Text>
                            <Text style={styles.statValue}>{spot.stats.zeroToSixty}</Text>
                        </View>
                        <View style={styles.statCard}>
                            <Text style={styles.statLabel}>Value</Text>
                            <Text style={[styles.statValue, { color: colors.brand.primary }]}>
                                {spot.stats.valueTier}
                            </Text>
                        </View>
                    </View>

                    {spot.stats.topSpeed && (
                        <View style={styles.topSpeedCard}>
                            <Text style={styles.statLabel}>Top Speed</Text>
                            <Text style={styles.statValue}>{spot.stats.topSpeed}</Text>
                        </View>
                    )}

                    {/* Description */}
                    <View style={styles.descriptionContainer}>
                        <Text style={styles.description}>"{spot.description}"</Text>
                    </View>

                    {/* Metadata */}
                    <View style={styles.metadata}>
                        <View style={styles.metadataItem}>
                            <Ionicons name="calendar" size={16} color={colors.gray[400]} />
                            <Text style={styles.metadataText}>
                                Spotted {formatDistanceToNow(new Date(spot.timestamp), { addSuffix: true })}
                            </Text>
                        </View>
                        {spot.location && (
                            <View style={styles.metadataItem}>
                                <Ionicons name="location" size={16} color={colors.gray[400]} />
                                <Text style={styles.metadataText}>
                                    {spot.location.name || 'Unknown location'}
                                </Text>
                            </View>
                        )}
                    </View>

                    {/* Actions */}
                    {!showDeleteConfirm ? (
                        <TouchableOpacity
                            style={styles.deleteButton}
                            onPress={() => setShowDeleteConfirm(true)}
                        >
                            <Ionicons name="trash" size={20} color="#FCA5A5" />
                            <Text style={styles.deleteButtonText}>Delete from Garage</Text>
                        </TouchableOpacity>
                    ) : (
                        <View style={styles.confirmContainer}>
                            <Text style={styles.confirmTitle}>
                                Are you sure you want to delete this car?
                            </Text>
                            <Text style={styles.confirmSubtitle}>
                                This will deduct {spot.score} points from your total score.
                            </Text>
                            <View style={styles.confirmButtons}>
                                <TouchableOpacity
                                    style={[styles.confirmButton, styles.cancelButton]}
                                    onPress={() => setShowDeleteConfirm(false)}
                                    disabled={deleting}
                                >
                                    <Text style={styles.confirmButtonText}>Cancel</Text>
                                </TouchableOpacity>
                                <TouchableOpacity
                                    style={[styles.confirmButton, styles.deleteConfirmButton]}
                                    onPress={handleDelete}
                                    disabled={deleting}
                                >
                                    {deleting ? (
                                        <View style={styles.spinner} />
                                    ) : (
                                        <>
                                            <Ionicons name="trash" size={18} color="#FFFFFF" />
                                            <Text style={styles.confirmButtonText}>Confirm Delete</Text>
                                        </>
                                    )}
                                </TouchableOpacity>
                            </View>
                        </View>
                    )}
                </View>
            </ScrollView>
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: 'rgba(0, 0, 0, 0.9)',
    },
    scrollView: {
        flex: 1,
    },
    scrollContent: {
        paddingBottom: spacing.xl,
    },
    closeButton: {
        position: 'absolute',
        top: spacing.md,
        right: spacing.md,
        zIndex: 10,
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
        padding: spacing.sm,
        borderRadius: borderRadius.full,
    },
    imageContainer: {
        width: '100%',
        aspectRatio: 4 / 3,
        backgroundColor: '#000000',
    },
    image: {
        width: '100%',
        height: '100%',
    },
    scoreBadge: {
        position: 'absolute',
        top: spacing.md,
        left: spacing.md,
        backgroundColor: 'rgba(31, 41, 55, 0.9)',
        paddingHorizontal: spacing.md,
        paddingVertical: spacing.sm,
        borderRadius: borderRadius.full,
        borderWidth: 1,
        borderColor: `${colors.brand.primary}80`,
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.sm,
    },
    scoreText: {
        color: colors.brand.accent,
        fontWeight: '900',
        fontSize: 20,
    },
    details: {
        padding: spacing.lg,
        backgroundColor: colors.brand.dark,
    },
    titleContainer: {
        marginBottom: spacing.lg,
    },
    title: {
        fontSize: 28,
        fontWeight: '900',
        fontStyle: 'italic',
        color: colors.text.primary,
        marginBottom: spacing.xs,
    },
    subtitle: {
        fontSize: 22,
        fontWeight: 'bold',
        color: colors.gray[400],
    },
    statsGrid: {
        flexDirection: 'row',
        gap: spacing.sm,
        marginBottom: spacing.lg,
    },
    statCard: {
        flex: 1,
        backgroundColor: colors.brand.surface,
        padding: spacing.sm,
        borderRadius: borderRadius.lg,
        borderWidth: 1,
        borderColor: colors.gray[800],
        alignItems: 'center',
    },
    statLabel: {
        color: colors.gray[500],
        fontSize: 12,
        fontWeight: 'bold',
        textTransform: 'uppercase',
        marginBottom: spacing.xs,
    },
    statValue: {
        color: colors.text.primary,
        fontFamily: 'monospace',
        fontWeight: 'bold',
    },
    topSpeedCard: {
        backgroundColor: colors.brand.surface,
        padding: spacing.sm,
        borderRadius: borderRadius.lg,
        borderWidth: 1,
        borderColor: colors.gray[800],
        marginBottom: spacing.lg,
    },
    descriptionContainer: {
        marginBottom: spacing.lg,
        borderLeftWidth: 2,
        borderLeftColor: colors.gray[700],
        paddingLeft: spacing.sm,
    },
    description: {
        color: colors.gray[300],
        fontStyle: 'italic',
    },
    metadata: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: spacing.sm,
        marginBottom: spacing.lg,
    },
    metadataItem: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.xs,
    },
    metadataText: {
        color: colors.gray[400],
        fontSize: 14,
    },
    deleteButton: {
        width: '100%',
        backgroundColor: 'rgba(127, 29, 29, 0.3)',
        borderWidth: 1,
        borderColor: 'rgba(239, 68, 68, 0.5)',
        paddingVertical: spacing.md,
        borderRadius: borderRadius.xl,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: spacing.sm,
    },
    deleteButtonText: {
        color: '#FCA5A5',
        fontWeight: 'bold',
    },
    confirmContainer: {
        backgroundColor: 'rgba(127, 29, 29, 0.3)',
        borderWidth: 1,
        borderColor: 'rgba(239, 68, 68, 0.5)',
        borderRadius: borderRadius.xl,
        padding: spacing.md,
    },
    confirmTitle: {
        color: '#FCA5A5',
        fontWeight: 'bold',
        marginBottom: spacing.sm,
        textAlign: 'center',
    },
    confirmSubtitle: {
        color: colors.gray[400],
        fontSize: 14,
        marginBottom: spacing.md,
        textAlign: 'center',
    },
    confirmButtons: {
        flexDirection: 'row',
        gap: spacing.sm,
    },
    confirmButton: {
        flex: 1,
        paddingVertical: spacing.sm,
        borderRadius: borderRadius.md,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: spacing.xs,
    },
    cancelButton: {
        backgroundColor: colors.gray[700],
    },
    deleteConfirmButton: {
        backgroundColor: '#DC2626',
    },
    confirmButtonText: {
        color: '#FFFFFF',
        fontWeight: 'bold',
    },
    spinner: {
        width: 20,
        height: 20,
        borderWidth: 2,
        borderColor: '#FFFFFF',
        borderTopColor: 'transparent',
        borderRadius: 10,
    },
});

export default SpotDetailModal;
