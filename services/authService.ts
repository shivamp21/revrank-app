import { supabase } from './supabase';
import type { User } from '../types';

export interface AuthResponse {
    user: User | null;
    error: Error | null;
}

/**
 * Sign up a new user with email and password
 */
export const signUp = async (
    email: string,
    password: string,
    username: string
): Promise<AuthResponse> => {
    try {
        const { data, error } = await supabase.auth.signUp({
            email,
            password,
            options: {
                data: {
                    username,
                },
            },
        });

        if (error) throw error;

        if (data.user) {
            // Wait a bit for the trigger to create the profile
            await new Promise(resolve => setTimeout(resolve, 1000));

            // Fetch the created profile with timeout - only select needed fields
            const profilePromise = supabase
                .from('profiles')
                .select('id, email, username, full_name, avatar_url, total_score, spots_count')
                .eq('id', data.user.id)
                .single();

            const timeoutPromise = new Promise<null>((resolve) => {
                setTimeout(() => resolve(null), 5000); // 5 second timeout
            });

            const profileResult = await Promise.race([
                profilePromise.then(({ data, error }) => {
                    if (error) {
                        console.error('Profile fetch error:', error);
                        return null;
                    }
                    return data;
                }),
                timeoutPromise,
            ]);

            if (profileResult) {
                return {
                    user: mapProfileToUser(profileResult),
                    error: null,
                };
            } else {
                // If profile doesn't exist yet, return null (user needs to confirm email)
                return { user: null, error: null };
            }
        }

        return { user: null, error: null };
    } catch (error: any) {
        console.error('Signup error:', error);
        // Provide more helpful error messages
        let errorMessage = error.message || 'Sign up failed';
        if (error.message?.includes('duplicate key') || error.message?.includes('unique')) {
            errorMessage = 'Username already taken. Please choose a different username.';
        } else if (error.message?.includes('violates row-level security') || error.message?.includes('RLS')) {
            errorMessage = 'Database configuration error. Please contact support.';
        } else if (error.message?.includes('database error')) {
            errorMessage = 'Database error. Please try again or contact support.';
        }
        return { user: null, error: new Error(errorMessage) };
    }
};

/**
 * Resolve login identifier (email or username) to an email address
 */
const resolveLoginIdentifier = async (
    identifier: string
): Promise<{ email: string; profileId?: string }> => {
    const trimmed = identifier.trim();
    if (!trimmed) {
        throw new Error('Please enter your email or username.');
    }

    if (trimmed.includes('@')) {
        return { email: trimmed.toLowerCase() };
    }

    const { data, error } = await supabase
        .from('profiles')
        .select('id, email, username')
        .ilike('username', trimmed)
        .single();

    if (error || !data?.email) {
        console.error('Username lookup error:', error);
        throw new Error('No account found with that username.');
    }

    return {
        email: data.email,
        profileId: data.id,
    };
};

/**
 * Sign in with email/username and password
 */
export const signIn = async (
    identifier: string,
    password: string
): Promise<AuthResponse> => {
    try {
        const { email, profileId } = await resolveLoginIdentifier(identifier);

        const { data, error } = await supabase.auth.signInWithPassword({
            email,
            password,
        });

        if (error) throw error;

        if (data.user) {
            // Add timeout to profile fetch - only select needed fields
            const profilePromise = supabase
                .from('profiles')
                .select('id, email, username, full_name, avatar_url, total_score, spots_count')
                .eq('id', profileId || data.user.id)
                .single();

            const timeoutPromise = new Promise<null>((resolve) => {
                setTimeout(() => resolve(null), 5000); // 5 second timeout
            });

            const profileResult = await Promise.race([
                profilePromise.then(({ data, error }) => {
                    if (error) {
                        console.error('Profile fetch error:', error);
                        return null;
                    }
                    return data;
                }),
                timeoutPromise,
            ]);

            if (profileResult) {
                return {
                    user: mapProfileToUser(profileResult),
                    error: null,
                };
            } else {
                // If profile fetch failed or timed out, create a minimal user from auth data
                console.warn('Profile fetch failed, using auth user data');
                return {
                    user: {
                        id: data.user.id,
                        email: data.user.email || email,
                        name: data.user.user_metadata?.username || data.user.user_metadata?.full_name || 'User',
                        avatar: data.user.user_metadata?.avatar_url || `https://api.dicebear.com/7.x/avataaars/svg?seed=${data.user.id}`,
                        totalScore: 0,
                        spotsCount: 0,
                    },
                    error: null,
                };
            }
        }

        return { user: null, error: null };
    } catch (error: any) {
        console.error('Sign in error:', error);
        let errorMessage = error.message || 'Sign in failed';
        if (error.message?.includes('Invalid login credentials')) {
            errorMessage = 'Invalid email/username or password.';
        }
        return { user: null, error: new Error(errorMessage) };
    }
};

/**
 * Request password reset email for given identifier
 */
export const requestPasswordReset = async (
    identifier: string
): Promise<{ error: Error | null }> => {
    try {
        const { email } = await resolveLoginIdentifier(identifier);
        const redirectTo =
            typeof window !== 'undefined' ? `${window.location.origin}/reset-password` : undefined;

        const { error } = await supabase.auth.resetPasswordForEmail(email, {
            redirectTo,
        });

        if (error) throw error;
        return { error: null };
    } catch (error: any) {
        console.error('Password reset error:', error);
        let message = error.message || 'Failed to send reset email.';
        if (message.includes('Email rate limit exceeded')) {
            message = 'Too many reset attempts. Please try again later.';
        }
        return { error: new Error(message) };
    }
};

/**
 * Sign in with Google OAuth
 */
export const signInWithGoogle = async (): Promise<{ error: Error | null }> => {
    try {
        const { error } = await supabase.auth.signInWithOAuth({
            provider: 'google',
            options: {
                redirectTo: window.location.origin,
            },
        });

        if (error) throw error;
        return { error: null };
    } catch (error: any) {
        console.error('Google sign in error:', error);
        return { error };
    }
};

/**
 * Sign out current user
 */
export const signOut = async (): Promise<{ error: Error | null }> => {
    try {
        const { error } = await supabase.auth.signOut();
        if (error) throw error;
        return { error: null };
    } catch (error: any) {
        console.error('Sign out error:', error);
        return { error };
    }
};

/**
 * Send password reset email
 */
export const resetPassword = async (
    email: string
): Promise<{ error: Error | null }> => {
    try {
        const { error } = await supabase.auth.resetPasswordForEmail(email, {
            redirectTo: `${window.location.origin}/reset-password`,
        });

        if (error) throw error;
        return { error: null };
    } catch (error: any) {
        console.error('Password reset error:', error);
        return { error };
    }
};

/**
 * Update user password
 */
export const updatePassword = async (
    newPassword: string
): Promise<{ error: Error | null }> => {
    try {
        const { error } = await supabase.auth.updateUser({
            password: newPassword,
        });

        if (error) throw error;
        return { error: null };
    } catch (error: any) {
        console.error('Update password error:', error);
        return { error };
    }
};

/**
 * Get current authenticated user
 */
export const getCurrentUser = async (): Promise<User | null> => {
    try {
        // Add timeout to prevent hanging
        const timeoutPromise = new Promise<null>((resolve) => {
            setTimeout(() => resolve(null), 5000); // 5 second timeout
        });

        const userPromise = (async () => {
            try {
                const { data: { user }, error: authError } = await supabase.auth.getUser();

                if (authError || !user) {
                    if (authError?.name === 'AuthSessionMissingError' || authError?.message?.includes('Auth session missing')) {
                        console.warn('No active auth session - user not signed in.');
                    } else if (authError) {
                        console.error('Auth error:', authError);
                    }
                    return null;
                }

                // Only select needed fields for better performance
                const { data: profile, error: profileError } = await supabase
                    .from('profiles')
                    .select('id, email, username, full_name, avatar_url, total_score, spots_count')
                    .eq('id', user.id)
                    .single();

                if (profileError) {
                    console.error('Profile fetch error:', profileError);
                    return null;
                }

                return profile ? mapProfileToUser(profile) : null;
            } catch (error) {
                console.error('Get current user error:', error);
                return null;
            }
        })();

        // Race between timeout and actual request
        return await Promise.race([userPromise, timeoutPromise]);
    } catch (error) {
        console.error('Get current user error:', error);
        return null;
    }
};

/**
 * Listen to auth state changes
 */
export const onAuthStateChange = (
    callback: (user: User | null) => void
): (() => void) => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
        async (event, session) => {
            try {
                if (session?.user) {
                    const user = await getCurrentUser();
                    callback(user);
                } else {
                    callback(null);
                }
            } catch (error) {
                console.error('Auth state change error:', error);
                callback(null);
            }
        }
    );

    return () => {
        if (subscription) {
            subscription.unsubscribe();
        }
    };
};

/**
 * Helper to map database profile to User type
 */
function mapProfileToUser(profile: any): User {
    return {
        id: profile.id,
        email: profile.email || '',
        name: profile.username || profile.full_name || 'User',
        avatar: profile.avatar_url || `https://api.dicebear.com/7.x/avataaars/svg?seed=${profile.id}`,
        totalScore: profile.total_score || 0,
        spotsCount: profile.spots_count || 0,
    };
}
