import React, { useState, useEffect } from 'react';
import { View, Text, Image, TouchableOpacity, StyleSheet, ScrollView, Alert } from 'react-native';
import { useRoute, useNavigation } from '@react-navigation/native';
import * as ImagePicker from 'expo-image-picker';
import * as FileSystem from 'expo-file-system';
import { Ionicons } from '@expo/vector-icons';
import { identifyCar } from '../services/geminiService';
import { createSpot } from '../services/spotService';
import { checkAndUnlockAchievements } from '../services/profileService';
import { resizeImage } from '../services/imageUtils';
import { CarSpot, User, UserLimits } from '../types';
import AdBanner from '../components/AdBanner';
import LoadingSpinner from '../components/LoadingSpinner';
import UploadLimitBanner from '../components/UploadLimitBanner';
import RewardedAdModal from '../components/RewardedAdModal';
import { getUserLimits, checkUploadLimit, grantPremiumHour } from '../services/limitsService';
import Toast from 'react-native-toast-message';
import { colors, spacing, borderRadius } from '../styles/theme';

const CameraView: React.FC = () => {
  const route = useRoute();
  const navigation = useNavigation();
  const { currentUser } = (route.params as { currentUser: User }) || {};
  
  if (!currentUser) {
    return (
      <View style={styles.container}>
        <View style={styles.loadingContainer}>
          <LoadingSpinner size="lg" />
        </View>
      </View>
    );
  }
  
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [result, setResult] = useState<any | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [limits, setLimits] = useState<UserLimits | null>(null);
  const [showAdModal, setShowAdModal] = useState(false);

  // Request permissions
  useEffect(() => {
    (async () => {
      const cameraStatus = await ImagePicker.requestCameraPermissionsAsync();
      if (cameraStatus.status !== 'granted') {
        console.warn('Camera permission not granted');
      }
      
      const mediaLibraryStatus = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (mediaLibraryStatus.status !== 'granted') {
        Alert.alert(
          'Permission needed',
          'Photo library permission is required to select images from your gallery.',
          [{ text: 'OK' }]
        );
      }
    })();
  }, []);

  // Load user limits
  useEffect(() => {
    const loadLimits = async () => {
      try {
        const userLimits = await getUserLimits(currentUser.id);
        setLimits(userLimits);
      } catch (error) {
        console.error('Failed to load limits:', error);
      }
    };

    loadLimits();
    const interval = setInterval(loadLimits, 10000);
    return () => clearInterval(interval);
  }, [currentUser.id]);

  const handleTakePhoto = async () => {
    try {
      // Check camera permissions first
      const { status } = await ImagePicker.getCameraPermissionsAsync();
      if (status !== 'granted') {
        const { status: newStatus } = await ImagePicker.requestCameraPermissionsAsync();
        if (newStatus !== 'granted') {
          Alert.alert(
            'Permission needed',
            'Camera permission is required to take photos.',
            [{ text: 'OK' }]
          );
          return;
        }
      }

      const result = await ImagePicker.launchCameraAsync({
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.8,
      });

      if (result.canceled) {
        return; // User cancelled, no error
      }

      if (!result.assets || !result.assets[0] || !result.assets[0].uri) {
        throw new Error('Failed to capture photo');
      }

      const asset = result.assets[0];

      // Resize the image (with fallback)
      try {
        const resized = await resizeImage(asset.uri);
        setImagePreview(resized);
      } catch (resizeError: any) {
        console.warn('Image resize failed, trying fallback:', resizeError);
        try {
          const base64 = await FileSystem.readAsStringAsync(asset.uri, {
            encoding: FileSystem.EncodingType.Base64,
          });
          setImagePreview(`data:image/jpeg;base64,${base64}`);
        } catch (fileError) {
          console.error('Failed to read file as base64:', fileError);
          throw new Error('Unable to process photo. Please try again.');
        }
      }

      setResult(null);
      setError(null);
    } catch (err: any) {
      console.error('Camera error:', err);
      const errorMessage = err.message || 'Failed to take photo';
      Toast.show({
        type: 'error',
        text1: 'Failed to take photo',
        text2: errorMessage,
      });
      setError(errorMessage);
    }
  };

  const handlePickImage = async () => {
    try {
      // Check permissions first
      const { status } = await ImagePicker.getMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        const { status: newStatus } = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (newStatus !== 'granted') {
          Alert.alert(
            'Permission needed',
            'Photo library permission is required to select images.',
            [{ text: 'OK' }]
          );
          return;
        }
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.8,
      });

      if (result.canceled) {
        return; // User cancelled, no error
      }

      if (!result.assets || !result.assets[0]) {
        throw new Error('No image selected');
      }

      const asset = result.assets[0];
      
      // Check file size (max 10MB)
      if (asset.fileSize && asset.fileSize > 10 * 1024 * 1024) {
        Toast.show({
          type: 'error',
          text1: 'Image too large',
          text2: 'Image size must be less than 10MB',
        });
        return;
      }

      if (!asset.uri) {
        throw new Error('Image URI is missing');
      }

      // Resize the image (with fallback to original if resize fails)
      try {
        const resized = await resizeImage(asset.uri);
        setImagePreview(resized);
      } catch (resizeError: any) {
        console.warn('Image resize failed, trying fallback:', resizeError);
        // Fallback: try to use the original image URI as base64
        try {
          const base64 = await FileSystem.readAsStringAsync(asset.uri, {
            encoding: FileSystem.EncodingType.Base64,
          });
          setImagePreview(`data:image/jpeg;base64,${base64}`);
        } catch (fileError) {
          // If all else fails, throw a clear error
          console.error('Failed to read file as base64:', fileError);
          throw new Error('Unable to process image. Please try a different image or take a new photo.');
        }
      }
      
      setResult(null);
      setError(null);
    } catch (err: any) {
      console.error('Image picker error:', err);
      const errorMessage = err.message || 'Failed to process image';
      Toast.show({
        type: 'error',
        text1: 'Failed to pick image',
        text2: errorMessage,
      });
      setError(errorMessage);
    }
  };

  const handleAnalyze = async () => {
    if (!imagePreview) return;
    setAnalyzing(true);
    setError(null);

    try {
      const analysis = await identifyCar(imagePreview);
      setResult(analysis);
      Toast.show({
        type: 'success',
        text1: 'Car identified!',
      });
    } catch (err: any) {
      const errorMessage = err.message || "Could not identify car. Try a clearer angle.";
      setError(errorMessage);
      Toast.show({
        type: 'error',
        text1: errorMessage,
      });
    } finally {
      setAnalyzing(false);
    }
  };

  const handleSave = async () => {
    if (!result || !imagePreview) return;

    // Check upload limit before saving
    const limitCheck = await checkUploadLimit(currentUser.id);
    if (!limitCheck.canUpload) {
      Toast.show({
        type: 'error',
        text1: 'Upload limit reached',
        text2: limitCheck.reason,
      });
      setShowAdModal(true);
      return;
    }

    setUploading(true);

    try {
      const newSpot = await createSpot(currentUser.id, {
        imageBase64: imagePreview,
        make: result.make || "Unknown",
        model: result.model || "Unknown",
        year: result.year || "????",
        score: result.score || 0,
        description: result.description || "",
        horsepower: result.stats?.horsepower || 0,
        zeroToSixty: result.stats?.zeroToSixty || "N/A",
        valueTier: result.stats?.valueTier || "N/A",
        topSpeed: result.stats?.topSpeed,
      });

      Toast.show({
        type: 'success',
        text1: `+${newSpot.score} points!`,
        text2: 'Added to your garage!',
      });

      await checkAndUnlockAchievements(currentUser.id);

      const updatedLimits = await getUserLimits(currentUser.id);
      setLimits(updatedLimits);

      // Navigate to Garage tab to show the new spot
      navigation.navigate('Main', { screen: 'Garage' });
    } catch (err: any) {
      Toast.show({
        type: 'error',
        text1: 'Failed to save car',
        text2: err.message || 'Please try again.',
      });
      setError('Failed to save car. Please try again.');
    } finally {
      setUploading(false);
    }
  };

  const handleAdCompleted = async () => {
    try {
      await grantPremiumHour(currentUser.id);
      const updatedLimits = await getUserLimits(currentUser.id);
      setLimits(updatedLimits);
      Toast.show({
        type: 'success',
        text1: 'Premium unlocked!',
        text2: 'You can now upload unlimited cars for 1 hour.',
      });
    } catch (error: any) {
      Toast.show({
        type: 'error',
        text1: 'Failed to unlock premium',
        text2: error.message,
      });
    }
  };

  return (
    <View style={styles.container}>
      {/* Top Bar */}
      <View style={styles.topBar}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={styles.closeButton}
        >
          <Ionicons name="close" size={24} color="#FFFFFF" />
        </TouchableOpacity>
        <Text style={styles.topBarTitle}>Scanner</Text>
        <View style={styles.spacer} />
      </View>

      {/* Upload Limit Banner */}
      {limits && (
        <View style={styles.bannerContainer}>
          <UploadLimitBanner
            limits={limits}
            onUnlockClick={() => setShowAdModal(true)}
          />
        </View>
      )}

      <View style={styles.content}>
        {imagePreview ? (
          <View style={styles.previewContainer}>
            <Image source={{ uri: imagePreview }} style={styles.previewImage} resizeMode="contain" />

            {/* Analysis Overlay */}
            {analyzing && (
              <View style={styles.overlay}>
                <LoadingSpinner size="lg" />
                <Text style={styles.overlayText}>ANALYZING ENGINE...</Text>
              </View>
            )}

            {/* Upload Overlay */}
            {uploading && (
              <View style={styles.overlay}>
                <LoadingSpinner size="lg" />
                <Text style={styles.overlayText}>SAVING TO GARAGE...</Text>
              </View>
            )}

            {/* Results Overlay */}
            {!analyzing && !uploading && result && (
              <ScrollView style={styles.resultsContainer} contentContainerStyle={styles.resultsContent}>
                <View style={styles.resultsHeader}>
                  <View style={styles.resultsTitle}>
                    <Text style={styles.identifiedLabel}>Identified</Text>
                    <Text style={styles.resultsModel}>{result.model}</Text>
                    <Text style={styles.resultsMake}>{result.year} {result.make}</Text>
                  </View>
                  <View style={styles.scoreContainer}>
                    <Text style={styles.scoreLabel}>RevRank</Text>
                    <Text style={styles.scoreValue}>{result.score}</Text>
                  </View>
                </View>

                <View style={styles.statsGrid}>
                  <View style={styles.statBox}>
                    <Text style={styles.statLabel}>Power</Text>
                    <Text style={styles.statValue}>{result.stats?.horsepower} HP</Text>
                  </View>
                  <View style={styles.statBox}>
                    <Text style={styles.statLabel}>0-60 mph</Text>
                    <Text style={styles.statValue}>{result.stats?.zeroToSixty}</Text>
                  </View>
                  <View style={styles.statBox}>
                    <Text style={styles.statLabel}>Value</Text>
                    <Text style={[styles.statValue, { color: colors.brand.primary }]}>
                      {result.stats?.valueTier}
                    </Text>
                  </View>
                </View>

                <View style={styles.descriptionContainer}>
                  <Text style={styles.description}>"{result.description}"</Text>
                </View>

                <View style={styles.actionButtons}>
                  <TouchableOpacity
                    style={[styles.actionButton, styles.retryButton]}
                    onPress={() => { setResult(null); setImagePreview(null); }}
                  >
                    <Text style={styles.retryButtonText}>Retry</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.actionButton, styles.saveButton]}
                    onPress={handleSave}
                    disabled={uploading}
                  >
                    <Ionicons name="checkmark" size={20} color="#FFFFFF" />
                    <Text style={styles.saveButtonText}>
                      {uploading ? 'Saving...' : 'Add to Garage'}
                    </Text>
                  </TouchableOpacity>
                </View>
              </ScrollView>
            )}

            {/* Action Buttons (Pre-analysis) */}
            {!analyzing && !uploading && !result && (
              <View style={styles.preAnalysisActions}>
                <TouchableOpacity
                  style={styles.actionCircle}
                  onPress={() => setImagePreview(null)}
                >
                  <Ionicons name="close" size={24} color="#FFFFFF" />
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.identifyButton}
                  onPress={handleAnalyze}
                >
                  <Ionicons name="flash" size={20} color="#FFFFFF" />
                  <Text style={styles.identifyButtonText}>IDENTIFY CAR</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        ) : (
          <View style={styles.initialState}>
            <TouchableOpacity
              style={styles.uploadArea}
              onPress={handleTakePhoto}
              activeOpacity={0.8}
            >
              <Ionicons name="camera" size={48} color={colors.gray[600]} />
            </TouchableOpacity>
            <Text style={styles.uploadHint}>
              Tap the box above to take a photo or upload from gallery.
            </Text>
            <View style={styles.uploadButtons}>
              <TouchableOpacity
                style={styles.uploadButton}
                onPress={handleTakePhoto}
              >
                <Ionicons name="camera" size={20} color="#000000" />
                <Text style={styles.uploadButtonText}>OPEN CAMERA</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.uploadButton, styles.galleryButton]}
                onPress={handlePickImage}
              >
                <Ionicons name="images" size={20} color="#000000" />
                <Text style={styles.uploadButtonText}>CHOOSE FROM GALLERY</Text>
              </TouchableOpacity>
            </View>

            {error && (
              <View style={styles.errorBanner}>
                <Ionicons name="information-circle" size={16} color="#FCA5A5" />
                <Text style={styles.errorText}>{error}</Text>
              </View>
            )}
          </View>
        )}
      </View>
      <AdBanner />

      {/* Rewarded Ad Modal */}
      <RewardedAdModal
        visible={showAdModal}
        onClose={() => setShowAdModal(false)}
        onAdCompleted={handleAdCompleted}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000000',
  },
  topBar: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 20,
    padding: spacing.md,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
  },
  closeButton: {
    backgroundColor: 'rgba(0, 0, 0, 0.4)',
    padding: spacing.sm,
    borderRadius: borderRadius.full,
  },
  topBarTitle: {
    fontWeight: 'bold',
    color: '#FFFFFF',
    textTransform: 'uppercase',
    letterSpacing: 2,
    fontSize: 14,
  },
  spacer: {
    width: 40,
  },
  bannerContainer: {
    position: 'absolute',
    top: 64,
    left: 0,
    right: 0,
    zIndex: 10,
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingTop: 80,
  },
  initialState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.lg,
    width: '100%',
  },
  uploadArea: {
    width: 256,
    height: 256,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: colors.gray[700],
    borderRadius: borderRadius.xl * 1.5,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: `${colors.gray[900]}80`,
    marginBottom: spacing.xl,
  },
  uploadHint: {
    color: colors.gray[400],
    textAlign: 'center',
    marginBottom: spacing.xl,
    maxWidth: 300,
  },
  uploadButtons: {
    width: '100%',
    maxWidth: 300,
    gap: spacing.md,
  },
  uploadButton: {
    backgroundColor: '#FFFFFF',
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.xl,
    borderRadius: borderRadius.xl,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  galleryButton: {
    backgroundColor: colors.gray[200],
  },
  uploadButtonText: {
    color: '#000000',
    fontWeight: 'bold',
  },
  errorBanner: {
    marginTop: spacing.lg,
    backgroundColor: 'rgba(127, 29, 29, 0.5)',
    padding: spacing.md,
    borderRadius: borderRadius.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderWidth: 1,
    borderColor: 'rgba(220, 38, 38, 0.5)',
  },
  errorText: {
    color: '#FCA5A5',
    fontSize: 14,
  },
  previewContainer: {
    flex: 1,
    width: '100%',
    position: 'relative',
  },
  previewImage: {
    width: '100%',
    height: '100%',
    backgroundColor: colors.gray[900],
  },
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 30,
  },
  overlayText: {
    color: colors.brand.primary,
    fontWeight: 'bold',
    marginTop: spacing.md,
    fontSize: 16,
  },
  resultsContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: colors.brand.surface,
    borderTopLeftRadius: borderRadius.xl * 1.5,
    borderTopRightRadius: borderRadius.xl * 1.5,
    borderTopWidth: 1,
    borderTopColor: `${colors.brand.primary}4D`,
    maxHeight: '70%',
    zIndex: 40,
  },
  resultsContent: {
    padding: spacing.lg,
  },
  resultsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: spacing.md,
  },
  resultsTitle: {
    flex: 1,
  },
  identifiedLabel: {
    color: colors.brand.primary,
    fontWeight: 'bold',
    fontSize: 12,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  resultsModel: {
    fontSize: 28,
    fontWeight: '900',
    color: colors.text.primary,
    marginTop: spacing.xs,
  },
  resultsMake: {
    color: colors.gray[400],
    fontSize: 18,
  },
  scoreContainer: {
    backgroundColor: colors.gray[800],
    borderRadius: borderRadius.xl,
    padding: spacing.sm,
    borderWidth: 1,
    borderColor: colors.gray[700],
    alignItems: 'center',
  },
  scoreLabel: {
    color: colors.gray[500],
    fontSize: 10,
    textTransform: 'uppercase',
    fontWeight: 'bold',
  },
  scoreValue: {
    fontSize: 28,
    fontWeight: '900',
    color: colors.brand.accent,
  },
  statsGrid: {
    flexDirection: 'row',
    gap: spacing.xs,
    marginBottom: spacing.lg,
  },
  statBox: {
    flex: 1,
    backgroundColor: `${colors.gray[900]}80`,
    padding: spacing.xs,
    borderRadius: borderRadius.md,
    alignItems: 'center',
  },
  statLabel: {
    color: colors.gray[500],
    fontSize: 10,
    textTransform: 'uppercase',
  },
  statValue: {
    color: colors.text.primary,
    fontFamily: 'monospace',
    fontWeight: 'bold',
    marginTop: spacing.xs / 2,
  },
  descriptionContainer: {
    borderLeftWidth: 2,
    borderLeftColor: colors.gray[700],
    paddingLeft: spacing.sm,
    marginBottom: spacing.lg,
  },
  description: {
    color: colors.gray[300],
    fontSize: 14,
    fontStyle: 'italic',
  },
  actionButtons: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.md,
    borderRadius: borderRadius.xl,
    gap: spacing.sm,
  },
  retryButton: {
    flex: 1,
    backgroundColor: colors.gray[700],
  },
  retryButtonText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
  },
  saveButton: {
    flex: 2,
    backgroundColor: colors.brand.primary,
  },
  saveButtonText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
  },
  preAnalysisActions: {
    position: 'absolute',
    bottom: spacing.xxl,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
  },
  actionCircle: {
    backgroundColor: colors.gray[800],
    padding: spacing.md,
    borderRadius: borderRadius.full,
    borderWidth: 1,
    borderColor: colors.gray[600],
  },
  identifyButton: {
    backgroundColor: colors.brand.primary,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.xl,
    borderRadius: borderRadius.full,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderWidth: 2,
    borderColor: '#DC2626',
  },
  identifyButtonText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
    fontSize: 14,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#000000',
  },
});

export default CameraView;
