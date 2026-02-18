import React, { useState, useEffect, useRef } from 'react';
import { View, Text, TextInput, TouchableOpacity, FlatList, Image, StyleSheet, Alert } from 'react-native';
import { useRoute } from '@react-navigation/native';
import { User, Friend, FriendRequest } from '../types';
import { Ionicons } from '@expo/vector-icons';
import {
    searchUsers,
    sendFriendRequest,
    getPendingRequests,
    acceptFriendRequest,
    declineFriendRequest,
    getFriends,
    removeFriend,
} from '../services/friendsService';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';
import Toast from 'react-native-toast-message';
import { colors, spacing, borderRadius } from '../styles/theme';

type TabType = 'friends' | 'requests' | 'search';

const FriendsView: React.FC = () => {
    const route = useRoute();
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
    
    const [activeTab, setActiveTab] = useState<TabType>('friends');
    const [friends, setFriends] = useState<Friend[]>([]);
    const [pendingRequests, setPendingRequests] = useState<FriendRequest[]>([]);
    const [searchQuery, setSearchQuery] = useState('');
    const [searchResults, setSearchResults] = useState<Friend[]>([]);
    const [loading, setLoading] = useState(false);
    const [searching, setSearching] = useState(false);
    const [friendsLoaded, setFriendsLoaded] = useState(false);
    const [requestsLoaded, setRequestsLoaded] = useState(false);

    useEffect(() => {
        if (activeTab === 'friends' && !friendsLoaded) {
            loadFriends();
        } else if (activeTab === 'requests') {
            setRequestsLoaded(false);
            loadPendingRequests();
        }
    }, [activeTab]);

    const loadFriends = async () => {
        if (friendsLoaded && friends.length > 0) return;
        setLoading(true);
        try {
            const friendsList = await getFriends(currentUser.id);
            setFriends(friendsList);
            setFriendsLoaded(true);
        } catch (error: any) {
            Toast.show({
                type: 'error',
                text1: 'Failed to load friends',
            });
        } finally {
            setLoading(false);
        }
    };

    const loadPendingRequests = async () => {
        if (requestsLoaded) return;
        setLoading(true);
        try {
            const requests = await getPendingRequests(currentUser.id);
            setPendingRequests(requests);
            setRequestsLoaded(true);
        } catch (error: any) {
            Toast.show({
                type: 'error',
                text1: 'Failed to load requests',
            });
        } finally {
            setLoading(false);
        }
    };

    const searchTimeoutRef = useRef<NodeJS.Timeout | null>(null);

    const handleSearch = async (query: string) => {
        setSearchQuery(query);
        
        if (searchTimeoutRef.current) {
            clearTimeout(searchTimeoutRef.current);
        }

        if (query.length < 2) {
            setSearchResults([]);
            return;
        }

        searchTimeoutRef.current = setTimeout(async () => {
            setSearching(true);
            try {
                const results = await searchUsers(query, currentUser.id);
                setSearchResults(results);
            } catch (error) {
                Toast.show({
                    type: 'error',
                    text1: 'Search failed',
                });
            } finally {
                setSearching(false);
            }
        }, 300);
    };

    const handleSendRequest = async (toUserId: string) => {
        try {
            await sendFriendRequest(currentUser.id, toUserId);
            Toast.show({
                type: 'success',
                text1: 'Friend request sent!',
            });
            setSearchResults(prev => prev.filter(u => u.userId !== toUserId));
        } catch (error: any) {
            Toast.show({
                type: 'error',
                text1: 'Failed to send request',
                text2: error.message,
            });
        }
    };

    const handleAcceptRequest = async (requestId: string) => {
        try {
            await acceptFriendRequest(requestId, currentUser.id);
            Toast.show({
                type: 'success',
                text1: 'Friend request accepted!',
            });
            setPendingRequests(prev => prev.filter(req => req.id !== requestId));
            loadFriends();
            setRequestsLoaded(false);
        } catch (error: any) {
            Toast.show({
                type: 'error',
                text1: 'Failed to accept request',
            });
        }
    };

    const handleDeclineRequest = async (requestId: string) => {
        try {
            await declineFriendRequest(requestId, currentUser.id);
            Toast.show({
                type: 'success',
                text1: 'Friend request declined',
            });
            setPendingRequests(prev => prev.filter(req => req.id !== requestId));
            setRequestsLoaded(false);
        } catch (error: any) {
            Toast.show({
                type: 'error',
                text1: 'Failed to decline request',
            });
        }
    };

    const handleRemoveFriend = async (friendId: string, friendName: string) => {
        Alert.alert(
            'Remove Friend',
            `Remove ${friendName} from friends?`,
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Remove',
                    style: 'destructive',
                    onPress: async () => {
                        try {
                            await removeFriend(currentUser.id, friendId);
                            Toast.show({
                                type: 'success',
                                text1: 'Friend removed',
                            });
                            loadFriends();
                        } catch (error: any) {
                            Toast.show({
                                type: 'error',
                                text1: 'Failed to remove friend',
                            });
                        }
                    },
                },
            ]
        );
    };

    const renderFriend = ({ item: friend }: { item: Friend }) => (
        <View style={styles.friendCard}>
            <View style={styles.avatarContainer}>
                <Image source={{ uri: friend.avatar }} style={styles.avatar} />
            </View>
            <View style={styles.friendInfo}>
                <Text style={styles.friendName}>{friend.userName}</Text>
                <View style={styles.friendStats}>
                    <Text style={styles.friendStat}>{friend.totalScore} pts</Text>
                    <Text style={styles.friendStatSeparator}>•</Text>
                    <Text style={styles.friendStat}>{friend.spotsCount} cars</Text>
                    <Text style={styles.friendStatSeparator}>•</Text>
                    <Text style={styles.friendStat}>Lvl {friend.level}</Text>
                </View>
            </View>
            <TouchableOpacity
                onPress={() => handleRemoveFriend(friend.userId, friend.userName)}
                style={styles.removeButton}
            >
                <Ionicons name="close" size={18} color={colors.gray[500]} />
            </TouchableOpacity>
        </View>
    );

    const renderRequest = ({ item: request }: { item: FriendRequest }) => (
        <View style={styles.requestCard}>
            <View style={styles.requestHeader}>
                <View style={styles.avatarContainer}>
                    <Image source={{ uri: request.fromUserAvatar }} style={styles.avatar} />
                </View>
                <View style={styles.requestInfo}>
                    <Text style={styles.requestName}>{request.fromUserName}</Text>
                    <Text style={styles.requestSubtext}>wants to be friends</Text>
                </View>
            </View>
            <View style={styles.requestActions}>
                <TouchableOpacity
                    style={[styles.requestButton, styles.declineButton]}
                    onPress={() => handleDeclineRequest(request.id)}
                >
                    <Text style={styles.requestButtonText}>Decline</Text>
                </TouchableOpacity>
                <TouchableOpacity
                    style={[styles.requestButton, styles.acceptButton]}
                    onPress={() => handleAcceptRequest(request.id)}
                >
                    <Ionicons name="checkmark" size={16} color="#FFFFFF" />
                    <Text style={styles.requestButtonText}>Accept</Text>
                </TouchableOpacity>
            </View>
        </View>
    );

    const renderSearchResult = ({ item: user }: { item: Friend }) => (
        <View style={styles.friendCard}>
            <View style={styles.avatarContainer}>
                <Image source={{ uri: user.avatar }} style={styles.avatar} />
            </View>
            <View style={styles.friendInfo}>
                <Text style={styles.friendName}>{user.userName}</Text>
                <View style={styles.friendStats}>
                    <Text style={styles.friendStat}>{user.totalScore} pts</Text>
                    <Text style={styles.friendStatSeparator}>•</Text>
                    <Text style={styles.friendStat}>{user.spotsCount} cars</Text>
                </View>
            </View>
            <TouchableOpacity
                style={styles.addButton}
                onPress={() => handleSendRequest(user.userId)}
            >
                <Ionicons name="person-add" size={16} color="#FFFFFF" />
                <Text style={styles.addButtonText}>Add</Text>
            </TouchableOpacity>
        </View>
    );

    return (
        <View style={styles.container}>
            {/* Header */}
            <View style={styles.header}>
                <Text style={styles.title}>FRIENDS</Text>

                {/* Tabs */}
                <View style={styles.tabs}>
                    <TouchableOpacity
                        style={[styles.tab, activeTab === 'friends' && styles.activeTab]}
                        onPress={() => setActiveTab('friends')}
                    >
                        <Ionicons 
                            name="people" 
                            size={18} 
                            color={activeTab === 'friends' ? colors.text.primary : colors.gray[500]} 
                        />
                        <Text style={[
                            styles.tabText,
                            activeTab === 'friends' && styles.activeTabText
                        ]}>
                            Friends ({friends.length})
                        </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                        style={[styles.tab, activeTab === 'requests' && styles.activeTab]}
                        onPress={() => setActiveTab('requests')}
                    >
                        <Ionicons 
                            name="mail" 
                            size={18} 
                            color={activeTab === 'requests' ? colors.text.primary : colors.gray[500]} 
                        />
                        <View style={styles.tabTextContainer}>
                            <Text style={[
                                styles.tabText,
                                activeTab === 'requests' && styles.activeTabText
                            ]}>
                                Requests
                            </Text>
                            {pendingRequests.length > 0 && (
                                <View style={styles.badge}>
                                    <Text style={styles.badgeText}>{pendingRequests.length}</Text>
                                </View>
                            )}
                        </View>
                    </TouchableOpacity>
                    <TouchableOpacity
                        style={[styles.tab, activeTab === 'search' && styles.activeTab]}
                        onPress={() => setActiveTab('search')}
                    >
                        <Ionicons 
                            name="search" 
                            size={18} 
                            color={activeTab === 'search' ? colors.text.primary : colors.gray[500]} 
                        />
                        <Text style={[
                            styles.tabText,
                            activeTab === 'search' && styles.activeTabText
                        ]}>
                            Search
                        </Text>
                    </TouchableOpacity>
                </View>
            </View>

            {/* Content */}
            <View style={styles.content}>
                {/* Friends Tab */}
                {activeTab === 'friends' && (
                    loading ? (
                        <View style={styles.loadingContainer}>
                            <LoadingSpinner size="lg" />
                        </View>
                    ) : (
                        <FlatList
                            data={friends}
                            renderItem={renderFriend}
                            keyExtractor={(item) => item.id}
                            contentContainerStyle={friends.length === 0 ? styles.emptyContainer : styles.listContent}
                            ListEmptyComponent={
                                <EmptyState
                                    icon="people"
                                    title="No friends yet"
                                    description="Search for users and send friend requests to start competing!"
                                />
                            }
                            showsVerticalScrollIndicator={false}
                        />
                    )
                )}

                {/* Requests Tab */}
                {activeTab === 'requests' && (
                    loading ? (
                        <View style={styles.loadingContainer}>
                            <LoadingSpinner size="lg" />
                        </View>
                    ) : (
                        <FlatList
                            data={pendingRequests}
                            renderItem={renderRequest}
                            keyExtractor={(item) => item.id}
                            contentContainerStyle={pendingRequests.length === 0 ? styles.emptyContainer : styles.listContent}
                            ListEmptyComponent={
                                <EmptyState
                                    icon="mail"
                                    title="No pending requests"
                                    description="Friend requests will appear here"
                                />
                            }
                            showsVerticalScrollIndicator={false}
                        />
                    )
                )}

                {/* Search Tab */}
                {activeTab === 'search' && (
                    <View style={styles.searchContainer}>
                        <View style={styles.searchInputContainer}>
                            <Ionicons name="search" size={20} color={colors.gray[500]} style={styles.searchIcon} />
                            <TextInput
                                style={styles.searchInput}
                                value={searchQuery}
                                onChangeText={handleSearch}
                                placeholder="Search by username..."
                                placeholderTextColor={colors.gray[600]}
                                autoCapitalize="none"
                                autoCorrect={false}
                            />
                        </View>

                        {searching ? (
                            <View style={styles.loadingContainer}>
                                <LoadingSpinner size="lg" />
                            </View>
                        ) : searchQuery.length < 2 ? (
                            <View style={styles.emptyContainer}>
                                <EmptyState
                                    icon="search"
                                    title="Search for users"
                                    description="Type at least 2 characters to search"
                                />
                            </View>
                        ) : (
                            <FlatList
                                data={searchResults}
                                renderItem={renderSearchResult}
                                keyExtractor={(item) => item.userId}
                                contentContainerStyle={searchResults.length === 0 ? styles.emptyContainer : styles.listContent}
                                ListEmptyComponent={
                                    <EmptyState
                                        icon="person"
                                        title="No users found"
                                        description="Try a different search term"
                                    />
                                }
                                showsVerticalScrollIndicator={false}
                            />
                        )}
                    </View>
                )}
            </View>
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: colors.brand.dark,
    },
    header: {
        backgroundColor: colors.brand.surface,
        padding: spacing.md,
        paddingBottom: 0,
    },
    title: {
        fontSize: 24,
        fontWeight: '900',
        fontStyle: 'italic',
        color: colors.text.primary,
        marginBottom: spacing.md,
    },
    tabs: {
        flexDirection: 'row',
        gap: spacing.xs,
    },
    tab: {
        flex: 1,
        paddingVertical: spacing.sm,
        borderTopLeftRadius: borderRadius.xl,
        borderTopRightRadius: borderRadius.xl,
        backgroundColor: colors.brand.surface,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: spacing.xs,
    },
    activeTab: {
        backgroundColor: colors.brand.dark,
    },
    tabTextContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.xs,
    },
    tabText: {
        fontWeight: 'bold',
        color: colors.gray[500],
        fontSize: 14,
    },
    activeTabText: {
        color: colors.text.primary,
    },
    badge: {
        backgroundColor: colors.brand.primary,
        borderRadius: borderRadius.full,
        paddingHorizontal: 6,
        paddingVertical: 2,
        minWidth: 20,
        alignItems: 'center',
    },
    badgeText: {
        color: '#FFFFFF',
        fontSize: 12,
        fontWeight: 'bold',
    },
    content: {
        flex: 1,
        paddingBottom: 80,
    },
    listContent: {
        padding: spacing.md,
        gap: spacing.sm,
    },
    emptyContainer: {
        flex: 1,
        justifyContent: 'center',
        minHeight: 400,
    },
    loadingContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: colors.brand.dark,
        paddingVertical: spacing.xxl,
    },
    friendCard: {
        backgroundColor: colors.brand.surface,
        borderRadius: borderRadius.xl,
        padding: spacing.md,
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.sm,
        borderWidth: 1,
        borderColor: colors.gray[800],
    },
    requestCard: {
        backgroundColor: colors.brand.surface,
        borderRadius: borderRadius.xl,
        padding: spacing.md,
        borderWidth: 1,
        borderColor: colors.gray[800],
    },
    requestHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.sm,
        marginBottom: spacing.sm,
    },
    avatarContainer: {
        width: 48,
        height: 48,
        borderRadius: borderRadius.full,
        overflow: 'hidden',
        backgroundColor: colors.gray[700],
    },
    avatar: {
        width: '100%',
        height: '100%',
    },
    friendInfo: {
        flex: 1,
        minWidth: 0,
    },
    requestInfo: {
        flex: 1,
    },
    friendName: {
        fontWeight: 'bold',
        color: colors.text.primary,
        marginBottom: spacing.xs / 2,
    },
    requestName: {
        fontWeight: 'bold',
        color: colors.text.primary,
    },
    friendStats: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.xs,
    },
    friendStat: {
        fontSize: 12,
        color: colors.gray[400],
    },
    friendStatSeparator: {
        fontSize: 12,
        color: colors.gray[400],
    },
    requestSubtext: {
        fontSize: 12,
        color: colors.gray[400],
        marginTop: spacing.xs / 2,
    },
    removeButton: {
        padding: spacing.sm,
    },
    requestActions: {
        flexDirection: 'row',
        gap: spacing.xs,
    },
    requestButton: {
        flex: 1,
        paddingVertical: spacing.xs,
        borderRadius: borderRadius.md,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: spacing.xs,
    },
    declineButton: {
        backgroundColor: colors.gray[700],
    },
    acceptButton: {
        backgroundColor: colors.brand.primary,
    },
    requestButtonText: {
        color: '#FFFFFF',
        fontWeight: 'bold',
    },
    addButton: {
        backgroundColor: colors.brand.primary,
        paddingHorizontal: spacing.md,
        paddingVertical: spacing.xs,
        borderRadius: borderRadius.md,
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.xs,
    },
    addButtonText: {
        color: '#FFFFFF',
        fontWeight: 'bold',
    },
    searchContainer: {
        flex: 1,
    },
    searchInputContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        margin: spacing.md,
        marginBottom: spacing.sm,
        position: 'relative',
    },
    searchIcon: {
        position: 'absolute',
        left: spacing.sm,
        zIndex: 1,
    },
    searchInput: {
        flex: 1,
        backgroundColor: colors.brand.surface,
        borderWidth: 1,
        borderColor: colors.gray[700],
        color: colors.text.primary,
        paddingLeft: spacing.xxl + spacing.xs,
        paddingRight: spacing.md,
        paddingVertical: spacing.sm,
        borderRadius: borderRadius.xl,
    },
});

export default FriendsView;
