import React, { useEffect, useState, useCallback } from 'react';
import { View, Text, Image, TouchableOpacity, FlatList, RefreshControl, StyleSheet } from 'react-native';
import { useRoute } from '@react-navigation/native';
import { User, LeaderboardEntry } from '../types';
import { Ionicons } from '@expo/vector-icons';
import { getFriendsLeaderboard, getUserRankAmongFriends } from '../services/leaderboardService';
import LoadingSpinner from '../components/LoadingSpinner';
import ErrorState from '../components/ErrorState';
import EmptyState from '../components/EmptyState';
import { colors, spacing, borderRadius } from '../styles/theme';

const LeaderboardView: React.FC = () => {
  const route = useRoute();
  const { currentUser } = (route.params as { currentUser: User }) || {};
  
  if (!currentUser) {
    return (
      <View style={styles.loadingContainer}>
        <LoadingSpinner size="lg" />
      </View>
    );
  }
  
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [userRank, setUserRank] = useState<number>(0);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadLeaderboard = useCallback(async (isRefresh = false) => {
    if (isRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }
    setError(null);

    try {
      const leaders = await getFriendsLeaderboard(currentUser.id);
      const rank = await getUserRankAmongFriends(currentUser.id, leaders);

      setLeaderboard(leaders);
      setUserRank(rank);
    } catch (err: any) {
      setError(err.message || 'Failed to load leaderboard');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [currentUser.id]);

  useEffect(() => {
    loadLeaderboard();
  }, [loadLeaderboard]);

  const getRankIcon = (rank: number) => {
    switch (rank) {
      case 1:
        return <Ionicons name="trophy" size={20} color="#FBBF24" />;
      case 2:
        return <Ionicons name="medal" size={20} color="#9CA3AF" />;
      case 3:
        return <Ionicons name="medal" size={20} color="#D97706" />;
      default:
        return null;
    }
  };

  const getRankStyle = (rank: number, isCurrentUser: boolean) => {
    if (isCurrentUser) {
      return {
        backgroundColor: `${colors.brand.primary}1A`,
        borderColor: colors.brand.primary,
      };
    }
    switch (rank) {
      case 1:
        return {
          backgroundColor: 'rgba(251, 191, 36, 0.2)',
          borderColor: 'rgba(251, 191, 36, 0.3)',
        };
      case 2:
        return {
          backgroundColor: 'rgba(156, 163, 175, 0.2)',
          borderColor: 'rgba(156, 163, 175, 0.3)',
        };
      case 3:
        return {
          backgroundColor: 'rgba(217, 119, 6, 0.2)',
          borderColor: 'rgba(217, 119, 6, 0.3)',
        };
      default:
        return {
          backgroundColor: colors.brand.surface,
          borderColor: colors.gray[800],
        };
    }
  };

  const getScoreColor = (rank: number) => {
    switch (rank) {
      case 1:
        return '#FBBF24';
      case 2:
        return '#9CA3AF';
      case 3:
        return '#F59E0B';
      default:
        return colors.brand.accent;
    }
  };

  const renderEntry = ({ item: entry }: { item: LeaderboardEntry }) => {
    const isCurrentUser = entry.userId === currentUser.id;
    const rankStyle = getRankStyle(entry.rank, isCurrentUser);

    return (
      <View style={[
        styles.entryCard,
        rankStyle,
        entry.rank <= 3 && styles.topThreeCard
      ]}>
        {/* Rank */}
        <View style={styles.rankContainer}>
          {getRankIcon(entry.rank) || (
            <Text style={styles.rankText}>#{entry.rank}</Text>
          )}
        </View>

        {/* Avatar */}
        <View style={[
          styles.avatarContainer,
          entry.rank === 1 && styles.goldRing,
          entry.rank === 2 && styles.silverRing,
          entry.rank === 3 && styles.bronzeRing,
        ]}>
          <Image source={{ uri: entry.avatar }} style={styles.avatar} />
        </View>

        {/* Info */}
        <View style={styles.infoContainer}>
          <View style={styles.usernameRow}>
            <Text style={styles.username}>{entry.username}</Text>
            {isCurrentUser && (
              <View style={styles.youBadge}>
                <Text style={styles.youBadgeText}>You</Text>
              </View>
            )}
          </View>
          <View style={styles.metaRow}>
            <View style={styles.metaItem}>
              <Ionicons name="trending-up" size={12} color={colors.gray[400]} />
              <Text style={styles.metaText}>Level {entry.level}</Text>
            </View>
            <Text style={styles.metaSeparator}>•</Text>
            <Text style={styles.metaText}>{entry.spotsCount} cars</Text>
          </View>
        </View>

        {/* Score */}
        <View style={styles.scoreContainer}>
          <Text style={[styles.score, { color: getScoreColor(entry.rank) }]}>
            {entry.totalScore}
          </Text>
          <Text style={styles.scoreLabel}>points</Text>
        </View>
      </View>
    );
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <LoadingSpinner size="lg" />
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.errorContainer}>
        <ErrorState message={error} onRetry={() => loadLeaderboard()} />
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
              <Ionicons name="trophy" size={32} color={colors.brand.primary} />
            </View>
            <View>
              <Text style={styles.title}>FRIENDS RANK</Text>
              <Text style={styles.subtitle}>Compete with your friends</Text>
            </View>
          </View>
          <TouchableOpacity
            onPress={() => loadLeaderboard(true)}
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

        {/* User's Rank */}
        {userRank > 0 && (
          <View style={styles.userRankCard}>
            <View style={styles.userRankContent}>
              <View style={styles.userRankLeft}>
                <View style={styles.userAvatarContainer}>
                  <Image source={{ uri: currentUser.avatar }} style={styles.userAvatar} />
                </View>
                <View>
                  <Text style={styles.userName}>{currentUser.name}</Text>
                  <Text style={styles.userRankLabel}>Your Rank</Text>
                </View>
              </View>
              <View style={styles.userRankRight}>
                <Text style={styles.userRankNumber}>#{userRank}</Text>
                <Text style={styles.userScore}>{currentUser.totalScore} pts</Text>
              </View>
            </View>
          </View>
        )}
      </View>

      {/* Leaderboard List */}
      <FlatList
        data={leaderboard}
        renderItem={renderEntry}
        keyExtractor={(item) => item.userId}
        contentContainerStyle={leaderboard.length <= 1 ? styles.emptyContainer : styles.listContent}
        ListEmptyComponent={
          <EmptyState
            icon="people"
            title="No friends yet"
            description="Add friends to see competitive rankings!"
          />
        }
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => loadLeaderboard(true)}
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
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.brand.dark,
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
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
  headerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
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
  refreshButton: {
    padding: spacing.sm,
    backgroundColor: colors.gray[800],
    borderRadius: borderRadius.full,
  },
  refreshing: {
    transform: [{ rotate: '360deg' }],
  },
  userRankCard: {
    backgroundColor: `${colors.brand.dark}80`,
    borderRadius: borderRadius.xl,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: `${colors.brand.primary}4D`,
  },
  userRankContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  userRankLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  userAvatarContainer: {
    width: 48,
    height: 48,
    borderRadius: borderRadius.full,
    borderWidth: 2,
    borderColor: colors.brand.primary,
    overflow: 'hidden',
  },
  userAvatar: {
    width: '100%',
    height: '100%',
  },
  userName: {
    color: colors.text.primary,
    fontWeight: 'bold',
  },
  userRankLabel: {
    color: colors.gray[400],
    fontSize: 12,
  },
  userRankRight: {
    alignItems: 'flex-end',
  },
  userRankNumber: {
    fontSize: 32,
    fontWeight: '900',
    color: colors.brand.primary,
  },
  userScore: {
    color: colors.gray[400],
    fontSize: 12,
  },
  listContent: {
    padding: spacing.md,
    paddingBottom: 80,
    gap: spacing.xs,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    minHeight: 400,
  },
  entryCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: borderRadius.xl,
    borderWidth: 1,
    marginBottom: spacing.xs,
  },
  topThreeCard: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  rankContainer: {
    width: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rankText: {
    color: colors.gray[400],
    fontWeight: 'bold',
    fontSize: 14,
  },
  avatarContainer: {
    width: 48,
    height: 48,
    borderRadius: borderRadius.full,
    overflow: 'hidden',
  },
  goldRing: {
    borderWidth: 2,
    borderColor: '#FBBF24',
  },
  silverRing: {
    borderWidth: 2,
    borderColor: '#9CA3AF',
  },
  bronzeRing: {
    borderWidth: 2,
    borderColor: '#D97706',
  },
  avatar: {
    width: '100%',
    height: '100%',
  },
  infoContainer: {
    flex: 1,
  },
  usernameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    marginBottom: spacing.xs / 2,
  },
  username: {
    color: colors.text.primary,
    fontWeight: 'bold',
    fontSize: 14,
  },
  youBadge: {
    backgroundColor: colors.brand.primary,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  youBadgeText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: 'bold',
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs / 2,
  },
  metaText: {
    fontSize: 12,
    color: colors.gray[400],
  },
  metaSeparator: {
    fontSize: 12,
    color: colors.gray[400],
  },
  scoreContainer: {
    alignItems: 'flex-end',
  },
  score: {
    fontSize: 20,
    fontWeight: '900',
  },
  scoreLabel: {
    fontSize: 12,
    color: colors.gray[500],
  },
});

export default LeaderboardView;
