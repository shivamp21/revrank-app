import { createClient } from '@supabase/supabase-js';

// For React Native, use process.env or Constants.expoConfig
const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL || process.env.VITE_SUPABASE_URL;
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY;

// Use fallback values to prevent crashes - app will show error in UI instead
const safeUrl = supabaseUrl || 'https://placeholder.supabase.co';
const safeKey = supabaseAnonKey || 'placeholder-key';

if (!supabaseUrl || !supabaseAnonKey) {
    const errorMsg = 'Missing Supabase environment variables. Please check your .env.local file.\n' +
        `EXPO_PUBLIC_SUPABASE_URL: ${supabaseUrl ? 'Set' : 'Missing'}\n` +
        `EXPO_PUBLIC_SUPABASE_ANON_KEY: ${supabaseAnonKey ? 'Set' : 'Missing'}`;
    console.error(errorMsg);
    console.warn('⚠️ App will continue but Supabase features will not work');
}

export const supabase = createClient(safeUrl, safeKey, {
    auth: {
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: true,
    },
    db: {
        schema: 'public',
    },
    global: {
        headers: {
            'x-client-info': 'revrank-web',
        },
    },
});

// Don't test connection on initialization - let it happen naturally when needed
// This prevents blocking the app startup
