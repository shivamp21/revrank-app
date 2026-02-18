import { supabase } from './supabase';
import * as FileSystem from 'expo-file-system';

/**
 * Upload car image to Supabase Storage (React Native compatible)
 * @param imageUri - Local file URI or base64 string
 * @param userId - User ID for organizing uploads
 * @returns Public URL of uploaded image or null on error
 */
export const uploadCarImage = async (
    imageUri: string,
    userId: string
): Promise<string | null> => {
    try {
        let base64Data: string;
        let mimeType = 'image/jpeg';

        // Handle base64 string (from image picker or camera)
        if (imageUri.startsWith('data:image')) {
            const parts = imageUri.split(',');
            base64Data = parts[1];
            const mimeMatch = imageUri.match(/data:image\/(\w+);base64/);
            if (mimeMatch) {
                mimeType = `image/${mimeMatch[1]}`;
            }
        } else if (imageUri.startsWith('file://')) {
            // Read file as base64
            base64Data = await FileSystem.readAsStringAsync(imageUri, {
                encoding: FileSystem.EncodingType.Base64,
            });
        } else {
            // Assume it's already base64
            base64Data = imageUri.includes(',') ? imageUri.split(',')[1] : imageUri;
        }

        // Convert base64 to ArrayBuffer for Supabase
        const byteCharacters = atob(base64Data);
        const byteNumbers = new Array(byteCharacters.length);
        for (let i = 0; i < byteCharacters.length; i++) {
            byteNumbers[i] = byteCharacters.charCodeAt(i);
        }
        const byteArray = new Uint8Array(byteNumbers);

        // Generate unique filename
        const extension = mimeType.split('/')[1] || 'jpg';
        const fileName = `${userId}/${Date.now()}-${Math.random().toString(36).substring(7)}.${extension}`;

        // Upload to Supabase Storage
        const { data, error } = await supabase.storage
            .from('car-images')
            .upload(fileName, byteArray, {
                contentType: mimeType,
                cacheControl: '3600',
                upsert: false,
            });

        if (error) {
            console.error('Upload error:', error);
            return null;
        }

        // Get public URL
        const { data: { publicUrl } } = supabase.storage
            .from('car-images')
            .getPublicUrl(data.path);

        return publicUrl;
    } catch (error) {
        console.error('Image upload error:', error);
        return null;
    }
};

/**
 * Get public URL for an image path
 */
export const getImageUrl = (path: string): string => {
    const { data } = supabase.storage
        .from('car-images')
        .getPublicUrl(path);

    return data.publicUrl;
};

/**
 * Delete an image from storage
 */
export const deleteImage = async (path: string): Promise<boolean> => {
    try {
        const { error } = await supabase.storage
            .from('car-images')
            .remove([path]);

        if (error) {
            console.error('Delete error:', error);
            return false;
        }

        return true;
    } catch (error) {
        console.error('Image deletion error:', error);
        return false;
    }
};
