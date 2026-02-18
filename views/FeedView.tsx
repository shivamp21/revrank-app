import React, { useEffect, useState, useCallback } from 'react';
import { View, Text, Image, TouchableOpacity, FlatList, RefreshControl, StyleSheet, ActivityIndicator } from 'react-native';
import { useRoute } from '@react-navigation/native';
import { CarSpot, User } from '../types';
import { Ionicons } from '@expo/vector-icons';
import { getFeedSpots } from '../services/spotService';
import { likeSpot, unlikeSpot } from '../services/socialService';
import AdBanner from '../components/AdBanner';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';
import ErrorState from '../components/ErrorState';
import Toast from 'react-native-toast-message';
import { formatDistanceToNow } from 'date-fns';
import { colors, spacing, borderRadius } from '../styles/theme';

const FeedView: React.FC = () => {
  const route = useRoute();
  const { currentUser } = (route.params as { currentUser: User }) || {};
  
  if (!currentUser) {
    return (
      <View style={styles.container}>
        <View style={styles.loadingContainer}>
          <LoadingSpinner size="lg" />
        </View>
      </View>
    );
  }
  
  const [spots, setSpots] = useState<CarSpot[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [initialLoad, setInitialLoad] = useState(true);

  const loadFeed = useCallback(async (isRefresh = false) => {
    if (isRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }
    setError(null);

    try {
      const feedSpots = await getFeedSpots(20, 0, currentUser.id);
      setSpots(feedSpots);
      setInitialLoad(false);
    } catch (err: any) {
      setError(err.message || 'Failed to load feed');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [currentUser.id]);

  useEffect(() => {
    loadFeed();
  }, [loadFeed]);

  const handleLike = async (spot: CarSpot) => {
    const wasLiked = spot.isLikedByUser;

    // Optimistic update
    setSpots(prevSpots =>
      prevSpots.map(s =>
        s.id === spot.id
          ? {
            ...s,
            isLikedByUser: !wasLiked,
            likesCount: wasLiked ? s.likesCount - 1 : s.likesCount + 1,
          }
          : s
      )
    );

    try {
      if (wasLiked) {
        await unlikeSpot(currentUser.id, spot.id);
      } else {
        await likeSpot(currentUser.id, spot.id);
      }
    } catch (error) {
      // Revert on error
      setSpots(prevSpots =>
        prevSpots.map(s =>
          s.id === spot.id
            ? {
              ...s,
              isLikedByUser: wasLiked,
              likesCount: wasLiked ? s.likesCount + 1 : s.likesCount - 1,
            }
            : s
        )
      );
      Toast.show({
        type: 'error',
        text1: 'Failed to update like',
      });
    }
  };

  const renderSpot = ({ item: spot }: { item: CarSpot }) => (
    <View style={styles.spotContainer}>
      {/* Header */}
      <View style={styles.spotHeader}>
        <View style={styles.userInfo}>
          <View style={styles.avatarContainer}>
            {spot.userAvatar ? (
              <Image source={{ uri: spot.userAvatar }} style={styles.avatar} />
            ) : (
              <View style={styles.avatarPlaceholder} />
            )}
          </View>
          <View>
            <Text style={styles.userName}>{spot.userName}</Text>
            <Text style={styles.timestamp}>
              {formatDistanceToNow(new Date(spot.timestamp), { addSuffix: true })}
            </Text>
          </View>
        </View>
        <TouchableOpacity>
          <Ionicons name="ellipsis-horizontal" size={20} color={colors.gray[500]} />
        </TouchableOpacity>
      </View>

      {/* Image */}
      <View style={styles.imageContainer}>
        <Image source={{ uri: spot.imageBase64 }} style={styles.spotImage} resizeMode="cover" />
        <View style={styles.scoreBadge}>
          <Ionicons name="trophy" size={14} color={colors.brand.accent} />
          <Text style={styles.scoreText}>{spot.score}</Text>
        </View>
      </View>

      {/* Content */}
      <View style={styles.spotContent}>
        <View style={styles.spotTitleRow}>
          <View style={styles.spotTitleLeft}>
            <Text style={styles.spotTitle}>
              {spot.year} {spot.make} {spot.model}
            </Text>
            <View style={styles.valueTier}>
              <Text style={styles.valueTierText}>{spot.stats.valueTier}</Text>
            </View>
          </View>
          <View style={styles.spotStats}>
            <Text style={styles.statText}>{spot.stats.horsepower} HP</Text>
            <Text style={styles.statText}>{spot.stats.zeroToSixty}</Text>
          </View>
        </View>

        <Text style={styles.description}>{spot.description}</Text>

        <View style={styles.actions}>
          <TouchableOpacity
            style={styles.actionButton}
            onPress={() => handleLike(spot)}
          >
            <Ionicons
              name={spot.isLikedByUser ? 'heart' : 'heart-outline'}
              size={20}
              color={spot.isLikedByUser ? '#EF4444' : colors.gray[400]}
            />
            <Text style={[
              styles.actionText,
              spot.isLikedByUser && styles.actionTextLiked
            ]}>
              {spot.likesCount}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.actionButton}>
            <Ionicons name="chatbubble-outline" size={20} color={colors.gray[400]} />
            <Text style={styles.actionText}>{spot.commentsCount}</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );

  const renderFooter = () => (
    <View style={styles.footer}>
      <AdBanner />
    </View>
  );

  if (loading && initialLoad) {
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>
            LIVE <Text style={styles.headerTitleAccent}>FEED</Text>
          </Text>
        </View>
        <View style={styles.skeletonContainer}>
          {[1, 2, 3].map((i) => (
            <View key={i} style={styles.skeletonCard}>
              <View style={styles.skeletonImage} />
              <View style={styles.skeletonContent}>
                <View style={styles.skeletonLine} />
                <View style={[styles.skeletonLine, { width: '50%' }]} />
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
        <ErrorState message={error} onRetry={() => loadFeed()} />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>
          LIVE <Text style={styles.headerTitleAccent}>FEED</Text>
        </Text>
        <TouchableOpacity
          onPress={() => loadFeed(true)}
          disabled={refreshing}
          style={styles.refreshButton}
        >
          <Ionicons
            name="refresh"
            size={20}
            color={colors.gray[400]}
            style={refreshing && styles.refreshing}
          />
        </TouchableOpacity>
      </View>

      <FlatList
        data={spots}
        renderItem={renderSpot}
        keyExtractor={(item) => item.id}
        contentContainerStyle={spots.length === 0 ? styles.emptyContainer : undefined}
        ListEmptyComponent={
          <EmptyState
            icon="trophy"
            title="No spots yet"
            description="Be the first to spot a car and share it with the community!"
          />
        }
        ListFooterComponent={spots.length > 0 ? renderFooter : null}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => loadFeed(true)}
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
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: spacing.md,
    backgroundColor: colors.brand.dark,
    borderBottomWidth: 1,
    borderBottomColor: colors.gray[800],
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    fontStyle: 'italic',
    color: colors.text.primary,
    letterSpacing: -0.5,
  },
  headerTitleAccent: {
    color: colors.brand.primary,
  },
  refreshButton: {
    padding: spacing.sm,
  },
  refreshing: {
    transform: [{ rotate: '360deg' }],
  },
  skeletonContainer: {
    flex: 1,
    padding: spacing.md,
    gap: spacing.md,
  },
  skeletonCard: {
    backgroundColor: colors.brand.surface,
    borderRadius: borderRadius.xl,
    overflow: 'hidden',
  },
  skeletonImage: {
    height: 256,
    backgroundColor: colors.gray[700],
  },
  skeletonContent: {
    padding: spacing.md,
    gap: spacing.xs,
  },
  skeletonLine: {
    height: 16,
    backgroundColor: colors.gray[700],
    borderRadius: 4,
    width: '75%',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.brand.dark,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
  },
  spotContainer: {
    backgroundColor: colors.brand.surface,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: colors.gray[800],
    marginBottom: spacing.lg,
  },
  spotHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: spacing.sm,
  },
  userInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  avatarContainer: {
    width: 32,
    height: 32,
    borderRadius: borderRadius.full,
    backgroundColor: colors.gray[700],
    overflow: 'hidden',
  },
  avatar: {
    width: '100%',
    height: '100%',
  },
  avatarPlaceholder: {
    width: '100%',
    height: '100%',
    backgroundColor: colors.gray[700],
  },
  userName: {
    fontSize: 14,
    fontWeight: 'bold',
    color: colors.text.primary,
  },
  timestamp: {
    fontSize: 12,
    color: colors.gray[500],
  },
  imageContainer: {
    width: '100%',
    aspectRatio: 1,
    backgroundColor: '#000000',
    position: 'relative',
  },
  spotImage: {
    width: '100%',
    height: '100%',
  },
  scoreBadge: {
    position: 'absolute',
    top: spacing.md,
    right: spacing.md,
    backgroundColor: 'rgba(31, 41, 55, 0.8)',
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: borderRadius.full,
    borderWidth: 1,
    borderColor: `${colors.brand.primary}80`,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  scoreText: {
    color: colors.brand.accent,
    fontWeight: 'bold',
    fontSize: 14,
  },
  spotContent: {
    padding: spacing.md,
  },
  spotTitleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: spacing.xs,
  },
  spotTitleLeft: {
    flex: 1,
  },
  spotTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: colors.text.primary,
    marginBottom: spacing.xs,
  },
  valueTier: {
    borderWidth: 1,
    borderColor: `${colors.brand.primary}4D`,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    alignSelf: 'flex-start',
  },
  valueTierText: {
    fontSize: 12,
    color: colors.brand.primary,
    fontWeight: '600',
  },
  spotStats: {
    alignItems: 'flex-end',
  },
  statText: {
    fontSize: 12,
    color: colors.gray[400],
    fontFamily: 'monospace',
  },
  description: {
    fontSize: 14,
    color: colors.gray[300],
    marginBottom: spacing.md,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  actionText: {
    fontSize: 12,
    fontWeight: 'bold',
    color: colors.gray[400],
  },
  actionTextLiked: {
    color: '#EF4444',
  },
  footer: {
    padding: spacing.md,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.brand.dark,
  },
});

export default FeedView;
