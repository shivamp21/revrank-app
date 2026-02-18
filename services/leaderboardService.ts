import { supabase } from './supabase';
import { LeaderboardEntry } from '../types';

// Get friends-only leaderboard
export const getFriendsLeaderboard = async (userId: string): Promise<LeaderboardEntry[]> => {
    try {
        // Add timeout
        const timeoutPromise = new Promise<LeaderboardEntry[]>((resolve) => {
            setTimeout(() => resolve([]), 8000); // 8 second timeout
        });

        const queryPromise = (async () => {
            // Get user's friends
            const { data: friendships, error: friendsError } = await supabase
                .from('friends')
                .select('friend_id')
                .eq('user_id', userId);

            if (friendsError) throw friendsError;

            const friendIds = friendships?.map(f => f.friend_id) || [];

            // Include current user in the ranking
            const userIds = [userId, ...friendIds];

            if (userIds.length === 0) return [];

            // Get profiles for all users (friends + self)
            const { data, error } = await supabase
                .from('profiles')
                .select('id, username, avatar_url, total_score, spots_count, level')
                .in('id', userIds)
                .order('total_score', { ascending: false });

            if (error) throw error;

            return (data || []).map((profile, index) => ({
                userId: profile.id,
                username: profile.username,
                avatar: profile.avatar_url,
                totalScore: profile.total_score,
                spotsCount: profile.spots_count,
                level: profile.level,
                rank: index + 1,
            }));
        })();

        return await Promise.race([queryPromise, timeoutPromise]);
    } catch (error) {
        console.error('Get friends leaderboard error:', error);
        return [];
    }
};

// Get user's rank among friends (optimized to avoid duplicate query)
export const getUserRankAmongFriends = async (userId: string, leaderboard?: LeaderboardEntry[]): Promise<number> => {
    try {
        // If leaderboard is already provided, use it instead of fetching again
        if (leaderboard) {
            const userEntry = leaderboard.find(entry => entry.userId === userId);
            return userEntry?.rank || 0;
        }

        // Otherwise fetch it
        const board = await getFriendsLeaderboard(userId);
        const userEntry = board.find(entry => entry.userId === userId);
        return userEntry?.rank || 0;
    } catch (error) {
        console.error('Get user rank among friends error:', error);
        return 0;
    }
};

// Get global leaderboard (keeping for reference, but app uses friends-only now)
export const getGlobalLeaderboard = async (limit: number = 100): Promise<LeaderboardEntry[]> => {
    try {
        const { data, error } = await supabase
            .from('profiles')
            .select('id, username, avatar_url, total_score, spots_count, level')
            .order('total_score', { ascending: false })
            .limit(limit);

        if (error) throw error;

        return (data || []).map((profile, index) => ({
            userId: profile.id,
            username: profile.username,
            avatar: profile.avatar_url,
            totalScore: profile.total_score,
            spotsCount: profile.spots_count,
            level: profile.level,
            rank: index + 1,
        }));
    } catch (error) {
        console.error('Get global leaderboard error:', error);
        return [];
    }
};

// Get user's global rank (keeping for reference)
export const getUserRank = async (userId: string): Promise<number> => {
    try {
        const { data: user } = await supabase
            .from('profiles')
            .select('total_score')
            .eq('id', userId)
            .single();

        if (!user) return 0;

        const { count } = await supabase
            .from('profiles')
            .select('*', { count: 'exact', head: true })
            .gt('total_score', user.total_score);

        return (count || 0) + 1;
    } catch (error) {
        console.error('Get user rank error:', error);
        return 0;
    }
};
