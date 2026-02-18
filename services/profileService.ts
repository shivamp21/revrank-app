import { supabase } from './supabase';
import type { Profile, UserAchievement } from '../types';

/**
 * Get user profile by ID
 */
export const getProfile = async (userId: string): Promise<Profile | null> => {
    try {
        const { data, error } = await supabase
            .from('profiles')
            .select('*')
            .eq('id', userId)
            .single();

        if (error) throw error;

        return mapDatabaseProfileToProfile(data);
    } catch (error) {
        console.error('Get profile error:', error);
        return null;
    }
};

/**
 * Update user profile
 */
export const updateProfile = async (
    userId: string,
    updates: {
        username?: string;
        fullName?: string;
        bio?: string;
        avatarUrl?: string;
        location?: string;
    }
): Promise<boolean> => {
    try {
        const updateData: any = {};

        if (updates.username) updateData.username = updates.username;
        if (updates.fullName !== undefined) updateData.full_name = updates.fullName;
        if (updates.bio !== undefined) updateData.bio = updates.bio;
        if (updates.avatarUrl) updateData.avatar_url = updates.avatarUrl;
        if (updates.location !== undefined) updateData.location = updates.location;

        updateData.updated_at = new Date().toISOString();

        const { error } = await supabase
            .from('profiles')
            .update(updateData)
            .eq('id', userId);

        if (error) throw error;
        return true;
    } catch (error) {
        console.error('Update profile error:', error);
        return false;
    }
};

/**
 * Get user statistics
 */
export const getUserStats = async (userId: string) => {
    try {
        const { data: profile, error: profileError } = await supabase
            .from('profiles')
            .select('total_score, spots_count, level')
            .eq('id', userId)
            .single();

        if (profileError) throw profileError;

        // Get followers count
        const { count: followersCount } = await supabase
            .from('follows')
            .select('*', { count: 'exact', head: true })
            .eq('following_id', userId);

        // Get following count
        const { count: followingCount } = await supabase
            .from('follows')
            .select('*', { count: 'exact', head: true })
            .eq('follower_id', userId);

        // Get total likes received
        const { data: spots } = await supabase
            .from('car_spots')
            .select('likes_count')
            .eq('user_id', userId);

        const totalLikes = spots?.reduce((sum, spot) => sum + (spot.likes_count || 0), 0) || 0;

        return {
            totalScore: profile.total_score,
            spotsCount: profile.spots_count,
            level: profile.level,
            followersCount: followersCount || 0,
            followingCount: followingCount || 0,
            totalLikes,
        };
    } catch (error) {
        console.error('Get user stats error:', error);
        return null;
    }
};

/**
 * Get user achievements
 */
export const getUserAchievements = async (
    userId: string
): Promise<UserAchievement[]> => {
    try {
        const { data, error } = await supabase
            .from('user_achievements')
            .select(`
        *,
        achievements (*)
      `)
            .eq('user_id', userId)
            .order('unlocked_at', { ascending: false });

        if (error) throw error;

        return data.map((ua: any) => ({
            id: ua.id,
            userId: ua.user_id,
            achievement: {
                id: ua.achievements.id,
                name: ua.achievements.name,
                description: ua.achievements.description,
                icon: ua.achievements.icon,
                requirementType: ua.achievements.requirement_type,
                requirementValue: ua.achievements.requirement_value,
            },
            unlockedAt: ua.unlocked_at,
        }));
    } catch (error) {
        console.error('Get user achievements error:', error);
        return [];
    }
};

/**
 * Unlock an achievement for a user
 */
export const unlockAchievement = async (
    userId: string,
    achievementId: string
): Promise<boolean> => {
    try {
        const { error } = await supabase
            .from('user_achievements')
            .insert({
                user_id: userId,
                achievement_id: achievementId,
            });

        if (error) throw error;
        return true;
    } catch (error) {
        console.error('Unlock achievement error:', error);
        return false;
    }
};

/**
 * Check and unlock achievements based on user progress
 */
export const checkAndUnlockAchievements = async (
    userId: string
): Promise<void> => {
    try {
        // Get user stats
        const stats = await getUserStats(userId);
        if (!stats) return;

        // Get all achievements
        const { data: achievements } = await supabase
            .from('achievements')
            .select('*');

        if (!achievements) return;

        // Get already unlocked achievements
        const { data: unlocked } = await supabase
            .from('user_achievements')
            .select('achievement_id')
            .eq('user_id', userId);

        const unlockedIds = new Set(unlocked?.map((u) => u.achievement_id) || []);

        // Check each achievement
        for (const achievement of achievements) {
            if (unlockedIds.has(achievement.id)) continue;

            let shouldUnlock = false;

            switch (achievement.requirement_type) {
                case 'spots_count':
                    shouldUnlock = stats.spotsCount >= achievement.requirement_value;
                    break;
                case 'total_score':
                    shouldUnlock = stats.totalScore >= achievement.requirement_value;
                    break;
                // Add more achievement types as needed
            }

            if (shouldUnlock) {
                await unlockAchievement(userId, achievement.id);
            }
        }
    } catch (error) {
        console.error('Check achievements error:', error);
    }
};

/**
 * Helper to map database profile to Profile type
 */
function mapDatabaseProfileToProfile(dbProfile: any): Profile {
    return {
        id: dbProfile.id,
        email: dbProfile.email || '',
        name: dbProfile.username,
        avatar: dbProfile.avatar_url,
        totalScore: dbProfile.total_score,
        spotsCount: dbProfile.spots_count,
        username: dbProfile.username,
        fullName: dbProfile.full_name,
        bio: dbProfile.bio,
        location: dbProfile.location,
        level: dbProfile.level,
        createdAt: dbProfile.created_at,
    };
}
