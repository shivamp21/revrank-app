import { supabase } from './supabase';
import type { Comment } from '../types';

/**
 * Like a car spot
 */
export const likeSpot = async (
    userId: string,
    spotId: string
): Promise<boolean> => {
    try {
        const { error } = await supabase
            .from('likes')
            .insert({
                user_id: userId,
                spot_id: spotId,
            });

        if (error) throw error;
        return true;
    } catch (error) {
        console.error('Like spot error:', error);
        return false;
    }
};

/**
 * Unlike a car spot
 */
export const unlikeSpot = async (
    userId: string,
    spotId: string
): Promise<boolean> => {
    try {
        const { error } = await supabase
            .from('likes')
            .delete()
            .eq('user_id', userId)
            .eq('spot_id', spotId);

        if (error) throw error;
        return true;
    } catch (error) {
        console.error('Unlike spot error:', error);
        return false;
    }
};

/**
 * Add a comment to a spot
 */
export const addComment = async (
    userId: string,
    spotId: string,
    text: string
): Promise<Comment | null> => {
    try {
        const { data, error } = await supabase
            .from('comments')
            .insert({
                user_id: userId,
                spot_id: spotId,
                text,
            })
            .select(`
        *,
        profiles:user_id (username, avatar_url)
      `)
            .single();

        if (error) throw error;

        return {
            id: data.id,
            userId: data.user_id,
            userName: data.profiles.username,
            userAvatar: data.profiles.avatar_url,
            spotId: data.spot_id,
            text: data.text,
            createdAt: data.created_at,
        };
    } catch (error) {
        console.error('Add comment error:', error);
        return null;
    }
};

/**
 * Get all comments for a spot
 */
export const getComments = async (spotId: string): Promise<Comment[]> => {
    try {
        const { data, error } = await supabase
            .from('comments')
            .select(`
        *,
        profiles:user_id (username, avatar_url)
      `)
            .eq('spot_id', spotId)
            .order('created_at', { ascending: true });

        if (error) throw error;

        return data.map((comment) => ({
            id: comment.id,
            userId: comment.user_id,
            userName: comment.profiles.username,
            userAvatar: comment.profiles.avatar_url,
            spotId: comment.spot_id,
            text: comment.text,
            createdAt: comment.created_at,
        }));
    } catch (error) {
        console.error('Get comments error:', error);
        return [];
    }
};

/**
 * Delete a comment
 */
export const deleteComment = async (commentId: string): Promise<boolean> => {
    try {
        const { error } = await supabase
            .from('comments')
            .delete()
            .eq('id', commentId);

        if (error) throw error;
        return true;
    } catch (error) {
        console.error('Delete comment error:', error);
        return false;
    }
};

/**
 * Follow a user
 */
export const followUser = async (
    followerId: string,
    followingId: string
): Promise<boolean> => {
    try {
        const { error } = await supabase
            .from('follows')
            .insert({
                follower_id: followerId,
                following_id: followingId,
            });

        if (error) throw error;
        return true;
    } catch (error) {
        console.error('Follow user error:', error);
        return false;
    }
};

/**
 * Unfollow a user
 */
export const unfollowUser = async (
    followerId: string,
    followingId: string
): Promise<boolean> => {
    try {
        const { error } = await supabase
            .from('follows')
            .delete()
            .eq('follower_id', followerId)
            .eq('following_id', followingId);

        if (error) throw error;
        return true;
    } catch (error) {
        console.error('Unfollow user error:', error);
        return false;
    }
};

/**
 * Get followers count for a user
 */
export const getFollowersCount = async (userId: string): Promise<number> => {
    try {
        const { count, error } = await supabase
            .from('follows')
            .select('*', { count: 'exact', head: true })
            .eq('following_id', userId);

        if (error) throw error;
        return count || 0;
    } catch (error) {
        console.error('Get followers count error:', error);
        return 0;
    }
};

/**
 * Get following count for a user
 */
export const getFollowingCount = async (userId: string): Promise<number> => {
    try {
        const { count, error } = await supabase
            .from('follows')
            .select('*', { count: 'exact', head: true })
            .eq('follower_id', userId);

        if (error) throw error;
        return count || 0;
    } catch (error) {
        console.error('Get following count error:', error);
        return 0;
    }
};
