import * as ImageManipulator from 'expo-image-manipulator';

/**
 * Resizes an image to a maximum width/height while maintaining aspect ratio.
 * Returns a Base64 string (React Native compatible).
 */
export const resizeImage = async (
    uri: string,
    maxWidth = 800,
    maxHeight = 800
): Promise<string> => {
    try {
        if (!uri) {
            throw new Error('Image URI is required');
        }

        const manipResult = await ImageManipulator.manipulateAsync(
            uri,
            [{ resize: { width: maxWidth, height: maxHeight } }],
            {
                compress: 0.7,
                format: ImageManipulator.SaveFormat.JPEG,
                base64: true,
            }
        );

        if (!manipResult.base64) {
            throw new Error('Failed to convert image to base64');
        }

        return `data:image/jpeg;base64,${manipResult.base64}`;
    } catch (error: any) {
        console.error('Image resize error:', error);
        const errorMessage = error?.message || 'Failed to process image';
        throw new Error(`Image processing failed: ${errorMessage}`);
    }
};
