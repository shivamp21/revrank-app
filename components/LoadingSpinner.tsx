import React from 'react';
import { View, ActivityIndicator, StyleSheet } from 'react-native';

interface LoadingSpinnerProps {
    size?: 'sm' | 'md' | 'lg';
    style?: any;
}

const LoadingSpinner: React.FC<LoadingSpinnerProps> = ({ size = 'md', style }) => {
    const sizeMap = {
        sm: 'small' as const,
        md: 'small' as const,
        lg: 'large' as const,
    };

    return (
        <View style={[styles.container, style]}>
            <ActivityIndicator size={sizeMap[size]} color="#EF4444" />
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        justifyContent: 'center',
        alignItems: 'center',
    },
});

export default LoadingSpinner;
