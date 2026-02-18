import React, { useEffect, useState, useCallback } from 'react';
import { View, Text, Image, TouchableOpacity, FlatList, RefreshControl, StyleSheet } from 'react-native';
import { useRoute, useNavigation } from '@react-navigation/native';
import { CarSpot, User } from '../types';
import { Ionicons } from '@expo/vector-icons';
import { getUserSpots } from '../services/spotService';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';
import ErrorState from '../components/ErrorState';
import { colors, spacing, borderRadius } from '../styles/theme';

const GarageView: React.FC = () => {
  const route = useRoute();
  const navigation = useNavigation();
  const { user } = (route.params as { user: User }) || {};
  
  if (!user) {
    return (
      <View style={styles.container}>
        <View style={styles.loadingContainer}>
          <LoadingSpinner size="lg" />
        </View>
      </View>
    );
  }
  
  const [userSpots, setUserSpots] = useState<CarSpot[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [initialLoad, setInitialLoad] = useState(true);

  const loadGarage = useCallback(async (isRefresh = false) => {
    if (isRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }
    setError(null);

    try {
      const spots = await getUserSpots(user.id);
      setUserSpots(spots);
      setInitialLoad(false);
    } catch (err: any) {
      setError(err.message || 'Failed to load garage');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [user.id]);

  useEffect(() => {
    loadGarage();
  }, [loadGarage]);

  const handleSpotDeleted = () => {
    loadGarage(true);
  };

  const handleSpotPress = (spot: CarSpot) => {
    navigation.navigate('SpotDetail' as never, {
      spot,
      onDeleted: handleSpotDeleted,
    } as never);
  };

  const handleOpenSettings = () => {
    navigation.navigate('Settings' as never);
  };

  // Calculate average score
  const averageScore = userSpots.length > 0
    ? Math.round(userSpots.reduce((acc, spot) => acc + spot.score, 0) / userSpots.length)
    : 0;

  const renderSpot = ({ item: spot }: { item: CarSpot }) => (
    <TouchableOpacity
      style={styles.spotCard}
      onPress={() => handleSpotPress(spot)}
      activeOpacity={0.8}
    >
      <View style={styles.spotImageContainer}>
        <Image
          source={{ uri: spot.imageBase64 }}
          style={styles.spotImage}
          resizeMode="cover"
        />
        <View style={styles.scoreBadge}>
          <Text style={styles.scoreText}>{spot.score}</Text>
        </View>
      </View>
      <View style={styles.spotInfo}>
        <Text style={styles.spotTitle} numberOfLines={1}>
          {spot.make} {spot.model}
        </Text>
        <Text style={styles.spotYear}>{spot.year}</Text>
      </View>
    </TouchableOpacity>
  );

  // Show skeleton loading
  if (loading && initialLoad) {
    return (
      <View style={styles.container}>
        <View style={styles.headerSkeleton}>
          <View style={styles.skeletonTitle} />
          <View style={styles.statsSkeleton}>
            <View style={styles.skeletonStat} />
            <View style={styles.skeletonStat} />
          </View>
        </View>
        <View style={styles.gridSkeleton}>
          {[1, 2, 3, 4].map((i) => (
            <View key={i} style={styles.skeletonCard}>
              <View style={styles.skeletonImage} />
              <View style={styles.skeletonText}>
                <View style={styles.skeletonLine} />
                <View style={[styles.skeletonLine, { width: '60%' }]} />
              </View>
            </View>
          ))}
        </View>
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.errorContainer}>
        <ErrorState message={error} onRetry={() => loadGarage()} />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerTop}>
          <View style={styles.headerLeft}>
            <View style={styles.iconContainer}>
              <Ionicons name="car-sport" size={32} color={colors.brand.primary} />
            </View>
            <View>
              <Text style={styles.title}>MY GARAGE</Text>
              <Text style={styles.subtitle}>{user.name}'s Collection</Text>
            </View>
          </View>
          <View style={styles.headerActions}>
            <TouchableOpacity
              onPress={() => loadGarage(true)}
              disabled={refreshing}
              style={styles.actionButton}
            >
              <Ionicons
                name="refresh"
                size={20}
                color={colors.gray[400]}
                style={refreshing && styles.refreshing}
              />
            </TouchableOpacity>
            <TouchableOpacity
              onPress={handleOpenSettings}
              style={styles.actionButton}
            >
              <Ionicons name="settings" size={20} color={colors.gray[400]} />
            </TouchableOpacity>
          </View>
        </View>

        {/* Stats Cards */}
        <View style={styles.statsContainer}>
          <View style={styles.statCard}>
            <View style={styles.statHeader}>
              <Ionicons name="speedometer" size={16} color={colors.gray[400]} />
              <Text style={styles.statLabel}>Avg Score</Text>
            </View>
            <Text style={styles.statValue}>{averageScore}</Text>
          </View>
          <View style={styles.statCard}>
            <View style={styles.statHeader}>
              <Ionicons name="trending-up" size={16} color={colors.gray[400]} />
              <Text style={styles.statLabel}>Total Cars</Text>
            </View>
            <Text style={styles.statValue}>{userSpots.length}</Text>
          </View>
        </View>
      </View>

      {/* Garage Grid */}
      <FlatList
        data={userSpots}
        renderItem={renderSpot}
        keyExtractor={(item) => item.id}
        numColumns={2}
        contentContainerStyle={styles.listContent}
        columnWrapperStyle={userSpots.length > 0 ? styles.row : undefined}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <EmptyState
              icon="car-sport"
              title="Garage is empty"
              description="Start spotting cars to build your collection!"
            />
          </View>
        }
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => loadGarage(true)}
            tintColor={colors.brand.primary}
          />
        }
        showsVerticalScrollIndicator={false}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.brand.dark,
  },
  header: {
    backgroundColor: colors.brand.surface,
    padding: spacing.lg,
    paddingBottom: spacing.xl,
    borderBottomLeftRadius: borderRadius.xl * 1.5,
    borderBottomRightRadius: borderRadius.xl * 1.5,
    borderBottomWidth: 2,
    borderBottomColor: `${colors.brand.primary}33`,
  },
  headerSkeleton: {
    backgroundColor: colors.brand.surface,
    padding: spacing.lg,
    paddingBottom: spacing.xl,
    borderBottomLeftRadius: borderRadius.xl * 1.5,
    borderBottomRightRadius: borderRadius.xl * 1.5,
  },
  skeletonTitle: {
    height: 32,
    backgroundColor: colors.gray[700],
    borderRadius: borderRadius.md,
    width: 192,
    marginBottom: spacing.md,
  },
  statsSkeleton: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  skeletonStat: {
    flex: 1,
    height: 80,
    backgroundColor: colors.gray[700],
    borderRadius: borderRadius.xl,
  },
  headerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: spacing.lg,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  iconContainer: {
    backgroundColor: `${colors.brand.primary}33`,
    padding: spacing.sm,
    borderRadius: borderRadius.xl,
  },
  title: {
    fontSize: 24,
    fontWeight: '900',
    fontStyle: 'italic',
    color: colors.text.primary,
  },
  subtitle: {
    color: colors.gray[400],
    fontSize: 14,
  },
  headerActions: {
    flexDirection: 'row',
    gap: spacing.xs,
  },
  actionButton: {
    padding: spacing.sm,
    backgroundColor: colors.gray[800],
    borderRadius: borderRadius.full,
  },
  refreshing: {
    transform: [{ rotate: '360deg' }],
  },
  statsContainer: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  statCard: {
    flex: 1,
    backgroundColor: `${colors.brand.dark}80`,
    padding: spacing.md,
    borderRadius: borderRadius.xl,
    borderWidth: 1,
    borderColor: colors.gray[800],
  },
  statHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    marginBottom: spacing.xs,
  },
  statLabel: {
    fontSize: 12,
    fontWeight: 'bold',
    textTransform: 'uppercase',
    color: colors.gray[400],
  },
  statValue: {
    fontSize: 24,
    fontWeight: '900',
    color: colors.text.primary,
  },
  listContent: {
    padding: spacing.md,
    paddingBottom: 80,
  },
  row: {
    justifyContent: 'space-between',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    minHeight: 400,
  },
  spotCard: {
    flex: 1,
    backgroundColor: colors.brand.surface,
    borderRadius: borderRadius.xl,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.gray[800],
    margin: spacing.xs,
    maxWidth: '48%',
  },
  spotImageContainer: {
    width: '100%',
    aspectRatio: 4 / 3,
    position: 'relative',
  },
  spotImage: {
    width: '100%',
    height: '100%',
  },
  scoreBadge: {
    position: 'absolute',
    top: spacing.xs,
    right: spacing.xs,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  scoreText: {
    color: colors.brand.accent,
    fontWeight: '900',
    fontSize: 14,
  },
  spotInfo: {
    padding: spacing.sm,
  },
  spotTitle: {
    fontWeight: 'bold',
    color: colors.text.primary,
    fontSize: 14,
    marginBottom: spacing.xs / 2,
  },
  spotYear: {
    color: colors.gray[500],
    fontSize: 12,
  },
  gridSkeleton: {
    flex: 1,
    padding: spacing.md,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
  },
  skeletonCard: {
    width: '48%',
    backgroundColor: colors.brand.surface,
    borderRadius: borderRadius.xl,
    overflow: 'hidden',
  },
  skeletonImage: {
    aspectRatio: 4 / 3,
    backgroundColor: colors.gray[700],
  },
  skeletonText: {
    padding: spacing.sm,
    gap: spacing.xs,
  },
  skeletonLine: {
    height: 16,
    backgroundColor: colors.gray[700],
    borderRadius: 4,
    width: '100%',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.brand.dark,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.brand.dark,
  },
});

export default GarageView;
