import { supabase } from './supabase';
import { uploadCarImage } from './storageService';
import { checkUploadLimit, incrementUploadCount } from './limitsService';
import type { CarSpot } from '../types';

const QUERY_TIMEOUT_MS = 8000;

interface CreateSpotData {
    imageBase64: string;
    make: string;
    model: string;
    year: string;
    score: number;
    description: string;
    horsepower: number;
    zeroToSixty: string;
    valueTier: string;
    topSpeed?: string;
    location?: {
        lat: number;
        lng: number;
        name?: string;
    };
}

/**
 * Create a new car spot
 */
export const createSpot = async (
    userId: string,
    spotData: CreateSpotData
): Promise<CarSpot | null> => {
    try {
        // Check upload limit before proceeding
        const limitCheck = await checkUploadLimit(userId);
        if (!limitCheck.canUpload) {
            throw new Error(limitCheck.reason || 'Upload limit reached');
        }

        // First, upload the image
        const imageUrl = await uploadCarImage(spotData.imageBase64, userId);
        if (!imageUrl) {
            throw new Error('Failed to upload image');
        }

        // Get user profile for display data
        const { data: profile } = await supabase
            .from('profiles')
            .select('username, avatar_url')
            .eq('id', userId)
            .single();

        // Insert car spot
        const { data, error } = await supabase
            .from('car_spots')
            .insert({
                user_id: userId,
                image_url: imageUrl,
                make: spotData.make,
                model: spotData.model,
                year: spotData.year,
                score: spotData.score,
                description: spotData.description,
                horsepower: spotData.horsepower,
                zero_to_sixty: spotData.zeroToSixty,
                value_tier: spotData.valueTier,
                top_speed: spotData.topSpeed,
                location_lat: spotData.location?.lat,
                location_lng: spotData.location?.lng,
                location_name: spotData.location?.name,
            })
            .select()
            .single();

        if (error) throw error;

        // Increment upload count after successful creation
        await incrementUploadCount(userId);

        return mapDatabaseSpotToCarSpot(data, profile);
    } catch (error: any) {
        console.error('Create spot error:', error);
        throw error; // Re-throw to let caller handle the error
    }
};

/**
 * Get spots for a specific user (their garage)
 */
export const getUserSpots = async (userId: string): Promise<CarSpot[]> => {
    try {
        // Add timeout but give mobile devices extra breathing room
        const timeoutPromise = new Promise<CarSpot[]>((resolve) => {
            setTimeout(() => {
                console.warn(`getUserSpots timeout after ${QUERY_TIMEOUT_MS / 1000}s`);
                resolve([]);
            }, QUERY_TIMEOUT_MS);
        });

        const queryPromise = (async () => {
            const startTime = performance.now();
            // Only select needed fields for better performance
            const { data, error } = await supabase
                .from('car_spots')
                .select(`
          id,
          user_id,
          image_url,
          make,
          model,
          year,
          score,
          description,
          horsepower,
          zero_to_sixty,
          value_tier,
          top_speed,
          location_lat,
          location_lng,
          location_name,
          likes_count,
          comments_count,
          created_at,
          profiles:user_id (username, avatar_url)
        `)
                .eq('user_id', userId)
                .order('created_at', { ascending: false });

            if (error) throw error;

            const queryTime = performance.now() - startTime;
            if (queryTime > 1000) {
                console.warn(`getUserSpots took ${queryTime.toFixed(0)}ms - consider adding database indexes`);
            }

            return (data || []).map((spot) => mapDatabaseSpotToCarSpot(spot, spot.profiles));
        })();

        return await Promise.race([queryPromise, timeoutPromise]);
    } catch (error) {
        console.error('Get user spots error:', error);
        return [];
    }
};

/**
 * Get feed spots with pagination
 */
export const getFeedSpots = async (
    limit: number = 20,
    offset: number = 0,
    currentUserId?: string
): Promise<CarSpot[]> => {
    try {
        // Add timeout but give mobile devices extra breathing room
        const timeoutPromise = new Promise<CarSpot[]>((resolve) => {
            setTimeout(() => {
                console.warn(`getFeedSpots timeout after ${QUERY_TIMEOUT_MS / 1000}s`);
                resolve([]);
            }, QUERY_TIMEOUT_MS);
        });

        const queryPromise = (async () => {
            const startTime = performance.now();
            // Only select needed fields for better performance
            const { data, error } = await supabase
                .from('car_spots')
                .select(`
          id,
          user_id,
          image_url,
          make,
          model,
          year,
          score,
          description,
          horsepower,
          zero_to_sixty,
          value_tier,
          top_speed,
          location_lat,
          location_lng,
          location_name,
          likes_count,
          comments_count,
          created_at,
          profiles:user_id (username, avatar_url)
        `)
                .order('created_at', { ascending: false })
                .range(offset, offset + limit - 1)
                .limit(limit);

            if (error) throw error;
            if (!data || data.length === 0) return [];

            const spotIds = data.map(spot => spot.id);

            // Only fetch likes for the spots we're showing (much more efficient)
            let likedSpotIds: string[] = [];
            if (currentUserId && spotIds.length > 0) {
                const likesStartTime = performance.now();
                const { data: likes } = await supabase
                    .from('likes')
                    .select('spot_id')
                    .eq('user_id', currentUserId)
                    .in('spot_id', spotIds);

                const likesTime = performance.now() - likesStartTime;
                if (likesTime > 500) {
                    console.warn(`Likes query took ${likesTime.toFixed(0)}ms`);
                }

                likedSpotIds = likes?.map((like) => like.spot_id) || [];
            }

            const queryTime = performance.now() - startTime;
            if (queryTime > 1000) {
                console.warn(`getFeedSpots took ${queryTime.toFixed(0)}ms - consider adding database indexes`);
            }

            return data.map((spot) => {
                const carSpot = mapDatabaseSpotToCarSpot(spot, spot.profiles);
                if (currentUserId) {
                    carSpot.isLikedByUser = likedSpotIds.includes(spot.id);
                }
                return carSpot;
            });
        })();

        return await Promise.race([queryPromise, timeoutPromise]);
    } catch (error) {
        console.error('Get feed spots error:', error);
        return [];
    }
};

/**
 * Get a single spot by ID
 */
export const getSpotById = async (
    spotId: string,
    currentUserId?: string
): Promise<CarSpot | null> => {
    try {
        const { data, error } = await supabase
            .from('car_spots')
            .select(`
        *,
        profiles:user_id (username, avatar_url)
      `)
            .eq('id', spotId)
            .single();

        if (error) throw error;

        const carSpot = mapDatabaseSpotToCarSpot(data, data.profiles);

        // Check if liked by current user
        if (currentUserId) {
            const { data: like } = await supabase
                .from('likes')
                .select('id')
                .eq('user_id', currentUserId)
                .eq('spot_id', spotId)
                .single();

            carSpot.isLikedByUser = !!like;
        }

        return carSpot;
    } catch (error) {
        console.error('Get spot by ID error:', error);
        return null;
    }
};

/**
 * Delete a car spot
 */
export const deleteSpot = async (spotId: string, userId: string): Promise<void> => {
    try {
        // First, get the spot to verify ownership and get image URL
        const { data: spot, error: fetchError } = await supabase
            .from('car_spots')
            .select('user_id, image_url')
            .eq('id', spotId)
            .single();

        if (fetchError) throw fetchError;
        if (!spot) throw new Error('Spot not found');

        // Verify ownership
        if (spot.user_id !== userId) {
            throw new Error('You can only delete your own cars');
        }

        // Delete the image from storage
        if (spot.image_url) {
            const imagePath = spot.image_url.split('/').pop();
            if (imagePath) {
                await supabase.storage
                    .from('car-images')
                    .remove([`${userId}/${imagePath}`]);
            }
        }

        // Delete the spot (triggers will handle score deduction)
        const { error: deleteError } = await supabase
            .from('car_spots')
            .delete()
            .eq('id', spotId)
            .eq('user_id', userId); // Double-check ownership

        if (deleteError) throw deleteError;
    } catch (error: any) {
        console.error('Delete spot error:', error);
        throw new Error(error.message || 'Failed to delete spot');
    }
};


/**
 * Helper to map database spot to CarSpot type
 */
function mapDatabaseSpotToCarSpot(dbSpot: any, profile: any): CarSpot {
    return {
        id: dbSpot.id,
        userId: dbSpot.user_id,
        userName: profile?.username || 'Unknown',
        userAvatar: profile?.avatar_url,
        imageBase64: dbSpot.image_url, // Using imageBase64 field name for compatibility
        make: dbSpot.make,
        model: dbSpot.model,
        year: dbSpot.year,
        score: dbSpot.score,
        description: dbSpot.description || '',
        stats: {
            horsepower: dbSpot.horsepower || 0,
            zeroToSixty: dbSpot.zero_to_sixty || 'N/A',
            valueTier: dbSpot.value_tier || 'N/A',
            topSpeed: dbSpot.top_speed,
        },
        location: dbSpot.location_lat && dbSpot.location_lng ? {
            lat: dbSpot.location_lat,
            lng: dbSpot.location_lng,
            name: dbSpot.location_name,
        } : undefined,
        likesCount: dbSpot.likes_count || 0,
        commentsCount: dbSpot.comments_count || 0,
        timestamp: new Date(dbSpot.created_at).getTime(),
        isLikedByUser: false, // Will be set separately
    };
}
