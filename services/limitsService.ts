import { supabase } from './supabase';
import { UserLimits } from '../types';

const MAX_UPLOADS_PER_HOUR = 10;
const PREMIUM_DURATION_MS = 60 * 60 * 1000; // 1 hour
const AD_COOLDOWN_MS = 5 * 60 * 1000; // 5 minutes between ads

// Initialize user limits if they don't exist
const ensureUserLimits = async (userId: string) => {
    const { data } = await supabase
        .from('user_limits')
        .select('*')
        .eq('user_id', userId)
        .single();

    if (!data) {
        await supabase.from('user_limits').insert({
            user_id: userId,
            uploads_this_hour: 0,
            hour_started_at: new Date().toISOString(),
        });
    }
};

// Get user limits
export const getUserLimits = async (userId: string): Promise<UserLimits> => {
    await ensureUserLimits(userId);

    const { data, error } = await supabase
        .from('user_limits')
        .select('*')
        .eq('user_id', userId)
        .single();

    if (error) throw error;

    const now = new Date();
    const hourStarted = new Date(data.hour_started_at);
    const premiumUntil = data.premium_until ? new Date(data.premium_until) : null;

    // Check if hour has passed - reset uploads
    const hourElapsed = now.getTime() - hourStarted.getTime() >= 60 * 60 * 1000;
    let uploadsThisHour = data.uploads_this_hour;

    if (hourElapsed && !premiumUntil) {
        uploadsThisHour = 0;
        // Update in database
        await supabase
            .from('user_limits')
            .update({
                uploads_this_hour: 0,
                hour_started_at: now.toISOString(),
                updated_at: now.toISOString(),
            })
            .eq('user_id', userId);
    }

    const isPremium = premiumUntil ? premiumUntil > now : false;

    return {
        uploadsThisHour: isPremium ? 0 : uploadsThisHour,
        maxUploadsPerHour: MAX_UPLOADS_PER_HOUR,
        premiumUntil: isPremium ? premiumUntil : null,
        isPremium,
        remainingUploads: isPremium ? 999 : Math.max(0, MAX_UPLOADS_PER_HOUR - uploadsThisHour),
    };
};

// Check if user can upload
export const checkUploadLimit = async (userId: string): Promise<{ canUpload: boolean; reason?: string }> => {
    const limits = await getUserLimits(userId);

    if (limits.isPremium) {
        return { canUpload: true };
    }

    if (limits.uploadsThisHour >= MAX_UPLOADS_PER_HOUR) {
        return {
            canUpload: false,
            reason: 'Upload limit reached for this hour. Watch an ad to unlock unlimited uploads!',
        };
    }

    return { canUpload: true };
};

// Increment upload count
export const incrementUploadCount = async (userId: string): Promise<void> => {
    await ensureUserLimits(userId);

    const limits = await getUserLimits(userId);

    if (limits.isPremium) {
        // No need to increment for premium users
        return;
    }

    const { error } = await supabase
        .from('user_limits')
        .update({
            uploads_this_hour: limits.uploadsThisHour + 1,
            total_uploads_today: supabase.rpc('increment', { x: 1 }),
            updated_at: new Date().toISOString(),
        })
        .eq('user_id', userId);

    if (error) {
        // Fallback if rpc doesn't work
        await supabase
            .from('user_limits')
            .update({
                uploads_this_hour: limits.uploadsThisHour + 1,
                updated_at: new Date().toISOString(),
            })
            .eq('user_id', userId);
    }

    // Log activity
    await supabase.from('user_activity_log').insert({
        user_id: userId,
        action_type: 'upload',
    });
};

// Grant premium hour after watching ad
export const grantPremiumHour = async (userId: string): Promise<void> => {
    await ensureUserLimits(userId);

    const { data: limits } = await supabase
        .from('user_limits')
        .select('last_ad_watched')
        .eq('user_id', userId)
        .single();

    // Check ad cooldown
    if (limits?.last_ad_watched) {
        const lastWatched = new Date(limits.last_ad_watched);
        const now = new Date();
        if (now.getTime() - lastWatched.getTime() < AD_COOLDOWN_MS) {
            throw new Error('Please wait a few minutes before watching another ad.');
        }
    }

    const premiumUntil = new Date(Date.now() + PREMIUM_DURATION_MS);

    const { error } = await supabase
        .from('user_limits')
        .update({
            premium_until: premiumUntil.toISOString(),
            last_ad_watched: new Date().toISOString(),
            uploads_this_hour: 0, // Reset uploads when premium granted
            updated_at: new Date().toISOString(),
        })
        .eq('user_id', userId);

    if (error) throw error;

    // Log ad view
    await supabase.from('user_activity_log').insert({
        user_id: userId,
        action_type: 'ad_watched',
        metadata: { premium_until: premiumUntil.toISOString() },
    });
};

// Log user activity
export const logActivity = async (
    userId: string,
    actionType: 'upload' | 'delete' | 'ad_watched' | 'friend_request',
    metadata?: any
): Promise<void> => {
    await supabase.from('user_activity_log').insert({
        user_id: userId,
        action_type: actionType,
        metadata: metadata || {},
    });
};

// Check if user can watch ad (cooldown check)
export const canWatchAd = async (userId: string): Promise<{ canWatch: boolean; waitTime?: number }> => {
    const { data } = await supabase
        .from('user_limits')
        .select('last_ad_watched')
        .eq('user_id', userId)
        .single();

    if (!data?.last_ad_watched) {
        return { canWatch: true };
    }

    const lastWatched = new Date(data.last_ad_watched);
    const now = new Date();
    const elapsed = now.getTime() - lastWatched.getTime();

    if (elapsed < AD_COOLDOWN_MS) {
        return {
            canWatch: false,
            waitTime: Math.ceil((AD_COOLDOWN_MS - elapsed) / 1000 / 60), // minutes
        };
    }

    return { canWatch: true };
};
