import { supabase } from './supabase';
import { Friend, FriendRequest } from '../types';

// Search users by username
export const searchUsers = async (query: string, currentUserId: string): Promise<Friend[]> => {
    if (!query || query.length < 2) return [];

    try {
        // Add timeout
        const timeoutPromise = new Promise<Friend[]>((resolve) => {
            setTimeout(() => resolve([]), 5000); // 5 second timeout for search
        });

        const queryPromise = (async () => {
            const { data, error } = await supabase
                .from('profiles')
                .select('id, username, avatar_url, total_score, spots_count, level')
                .ilike('username', `%${query}%`)
                .neq('id', currentUserId)
                .limit(20);

            if (error) throw error;

            return (data || []).map(profile => ({
                id: profile.id,
                userId: profile.id,
                userName: profile.username,
                avatar: profile.avatar_url,
                totalScore: profile.total_score,
                spotsCount: profile.spots_count,
                level: profile.level,
            }));
        })();

        return await Promise.race([queryPromise, timeoutPromise]);
    } catch (error) {
        console.error('Search users error:', error);
        return [];
    }
};

// Send friend request
export const sendFriendRequest = async (fromUserId: string, toUserId: string): Promise<void> => {
    // Verify the authenticated user matches fromUserId
    const { data: { user } } = await supabase.auth.getUser();
    if (!user || user.id !== fromUserId) {
        throw new Error('Unauthorized: You can only send friend requests as yourself');
    }

    // Check if already friends
    const { data: existing } = await supabase
        .from('friends')
        .select('id')
        .eq('user_id', fromUserId)
        .eq('friend_id', toUserId)
        .single();

    if (existing) {
        throw new Error('Already friends with this user');
    }

    // Check if request already exists
    const { data: existingRequest } = await supabase
        .from('friend_requests')
        .select('id, status')
        .eq('from_user_id', fromUserId)
        .eq('to_user_id', toUserId)
        .single();

    if (existingRequest) {
        if (existingRequest.status === 'pending') {
            throw new Error('Friend request already sent');
        }
        if (existingRequest.status === 'declined') {
            throw new Error('Friend request was declined');
        }
    }

    // Check request limit (max 20 pending outgoing requests)
    const { count } = await supabase
        .from('friend_requests')
        .select('*', { count: 'exact', head: true })
        .eq('from_user_id', fromUserId)
        .eq('status', 'pending');

    if (count && count >= 20) {
        throw new Error('Too many pending friend requests. Please wait for responses.');
    }

    const { error } = await supabase
        .from('friend_requests')
        .insert({
            from_user_id: fromUserId,
            to_user_id: toUserId,
            status: 'pending',
        });

    if (error) {
        console.error('Friend request insert error:', error);
        if (error.message?.includes('row-level security') || error.message?.includes('RLS')) {
            throw new Error('Permission denied. Please ensure you are logged in and try again.');
        }
        throw error;
    }

    // Log activity
    await supabase.from('user_activity_log').insert({
        user_id: fromUserId,
        action_type: 'friend_request',
        metadata: { to_user_id: toUserId },
    });
};

// Get pending incoming friend requests
export const getPendingRequests = async (userId: string): Promise<FriendRequest[]> => {
    try {
        // Add timeout
        const timeoutPromise = new Promise<FriendRequest[]>((resolve) => {
            setTimeout(() => resolve([]), 8000); // 8 second timeout
        });

        const queryPromise = (async () => {
            const { data, error } = await supabase
                .from('friend_requests')
                .select(`
          id,
          from_user_id,
          to_user_id,
          status,
          created_at,
          from_user:profiles!friend_requests_from_user_id_fkey(username, avatar_url)
        `)
                .eq('to_user_id', userId)
                .eq('status', 'pending')
                .order('created_at', { ascending: false });

            if (error) throw error;

            return (data || []).map(req => ({
                id: req.id,
                fromUserId: req.from_user_id,
                fromUserName: (req.from_user as any)?.username || 'Unknown',
                fromUserAvatar: (req.from_user as any)?.avatar_url || '',
                toUserId: req.to_user_id,
                status: req.status as 'pending' | 'accepted' | 'declined',
                createdAt: req.created_at,
            }));
        })();

        return await Promise.race([queryPromise, timeoutPromise]);
    } catch (error) {
        console.error('Get pending requests error:', error);
        return [];
    }
};

// Accept friend request
export const acceptFriendRequest = async (requestId: string, userId: string): Promise<void> => {
    const { error } = await supabase
        .from('friend_requests')
        .update({ status: 'accepted', updated_at: new Date().toISOString() })
        .eq('id', requestId)
        .eq('to_user_id', userId);

    if (error) throw error;
    // Trigger will automatically create friendship
};

// Decline friend request
export const declineFriendRequest = async (requestId: string, userId: string): Promise<void> => {
    const { error } = await supabase
        .from('friend_requests')
        .update({ status: 'declined', updated_at: new Date().toISOString() })
        .eq('id', requestId)
        .eq('to_user_id', userId);

    if (error) throw error;
};

// Get friends list
export const getFriends = async (userId: string): Promise<Friend[]> => {
    try {
        // Add timeout
        const timeoutPromise = new Promise<Friend[]>((resolve) => {
            setTimeout(() => resolve([]), 8000); // 8 second timeout
        });

        const queryPromise = (async () => {
            const { data, error } = await supabase
                .from('friends')
                .select(`
          friend_id,
          friend:profiles!friends_friend_id_fkey(id, username, avatar_url, total_score, spots_count, level)
        `)
                .eq('user_id', userId);

            if (error) throw error;

            return (data || []).map(friendship => {
                const friend = friendship.friend as any;
                return {
                    id: friendship.friend_id,
                    userId: friend.id,
                    userName: friend.username,
                    avatar: friend.avatar_url,
                    totalScore: friend.total_score,
                    spotsCount: friend.spots_count,
                    level: friend.level,
                };
            });
        })();

        return await Promise.race([queryPromise, timeoutPromise]);
    } catch (error) {
        console.error('Get friends error:', error);
        return [];
    }
};

// Remove friend
export const removeFriend = async (userId: string, friendId: string): Promise<void> => {
    try {
        // Delete both directions of the friendship
        const { error: error1 } = await supabase
            .from('friends')
            .delete()
            .eq('user_id', userId)
            .eq('friend_id', friendId);

        if (error1) throw error1;

        const { error: error2 } = await supabase
            .from('friends')
            .delete()
            .eq('user_id', friendId)
            .eq('friend_id', userId);

        if (error2) throw error2;
    } catch (error) {
        console.error('Remove friend error:', error);
        throw error;
    }
};

// Check if two users are friends
export const checkFriendship = async (userId1: string, userId2: string): Promise<boolean> => {
    const { data } = await supabase
        .from('friends')
        .select('id')
        .eq('user_id', userId1)
        .eq('friend_id', userId2)
        .single();

    return !!data;
};

// Get pending requests count
export const getPendingRequestsCount = async (userId: string): Promise<number> => {
    const { count } = await supabase
        .from('friend_requests')
        .select('*', { count: 'exact', head: true })
        .eq('to_user_id', userId)
        .eq('status', 'pending');

    return count || 0;
};

// Cancel sent friend request
export const cancelFriendRequest = async (requestId: string, userId: string): Promise<void> => {
    const { error } = await supabase
        .from('friend_requests')
        .delete()
        .eq('id', requestId)
        .eq('from_user_id', userId);

    if (error) throw error;
};

// Get mutual friends count between two users
export const getMutualFriendsCount = async (userId: string, friendId: string): Promise<number> => {
    try {
        // Get user's friends
        const { data: userFriends } = await supabase
            .from('friends')
            .select('friend_id')
            .eq('user_id', userId);

        // Get friend's friends
        const { data: friendFriends } = await supabase
            .from('friends')
            .select('friend_id')
            .eq('user_id', friendId);

        if (!userFriends || !friendFriends) return 0;

        const userFriendIds = new Set(userFriends.map(f => f.friend_id));
        const mutualCount = friendFriends.filter(f => userFriendIds.has(f.friend_id)).length;

        return mutualCount;
    } catch (error) {
        console.error('Get mutual friends count error:', error);
        return 0;
    }
};