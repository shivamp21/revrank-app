// Simulated rewarded ad service
// This will be replaced with actual AdMob SDK integration in the future

export const AD_IDS = {
    // AdMob test IDs - replace with real IDs in production
    rewarded: 'ca-app-pub-3940256099942544/5224354917',
    banner: 'ca-app-pub-3940256099942544/6300978111',
    interstitial: 'ca-app-pub-3940256099942544/1033173712',
};

export interface AdResult {
    success: boolean;
    error?: string;
}

// Simulate watching a rewarded ad
// In production, this will be replaced with actual AdMob integration
export const showRewardedAd = async (): Promise<AdResult> => {
    return new Promise((resolve) => {
        // Simulated ad watch duration (5 seconds)
        setTimeout(() => {
            // 95% success rate (simulate occasional ad load failures)
            const success = Math.random() > 0.05;

            if (success) {
                resolve({ success: true });
            } else {
                resolve({ success: false, error: 'Ad failed to load. Please try again.' });
            }
        }, 5000); // 5 second delay to simulate ad watching
    });
};

// Track ad impressions (for analytics)
export const trackAdImpression = async (userId: string, adType: string): Promise<void> => {
    // In production, this would send to analytics service
    console.log(`Ad impression: ${adType} for user ${userId}`);
};

// Check if ads are available (in production, check with AdMob)
export const areAdsAvailable = (): boolean => {
    // For now, always return true
    // In production, this would check AdMob SDK status
    return true;
};
