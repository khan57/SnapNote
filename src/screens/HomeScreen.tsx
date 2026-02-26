import React, {useState, useCallback, useMemo, useEffect} from 'react';
import {
  PermissionsAndroid,
  Alert,
  View,
  Text,
  FlatList,
  Image,
  TouchableOpacity,
  StyleSheet,
  Dimensions,
  TextInput,
  ActivityIndicator,
  Platform,
  ScrollView,
  Modal,
} from 'react-native';
import {useFocusEffect} from '@react-navigation/native';
import {NativeStackScreenProps} from '@react-navigation/native-stack';
import {SafeAreaView} from 'react-native-safe-area-context';
import {launchCamera, launchImageLibrary} from 'react-native-image-picker';
import {openSettings} from 'react-native-permissions';
import {RootStackParamList, SnapNote} from '../types';
import {
  getAllLabels,
  getAllNotes,
  searchNotes,
} from '../storage/noteStorage';
import {Colors} from '../utils/colors';
import {useTheme} from '../utils/ThemeContext';

const {width} = Dimensions.get('window');
const COLUMN_COUNT = 2;
const CARD_MARGIN = 8;
const CARD_WIDTH = (width - CARD_MARGIN * (COLUMN_COUNT + 1)) / COLUMN_COUNT;
const ALL_FILTER = 'All';

type Props = NativeStackScreenProps<RootStackParamList, 'Home'>;

export default function HomeScreen({navigation}: Props) {
  const {isDarkMode, toggleTheme} = useTheme();
  const [notes, setNotes] = useState<SnapNote[]>([]);
  const [labels, setLabels] = useState<string[]>([]);
  const [selectedLabel, setSelectedLabel] = useState(ALL_FILTER);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [imagePickerVisible, setImagePickerVisible] = useState(false);

  const styles = useMemo(() => getStyles(Colors), [isDarkMode]);

  const loadNotes = useCallback(async () => {
    setLoading(true);
    try {
      const [noteData, labelData] = await Promise.all([
        getAllNotes(),
        getAllLabels(),
      ]);
      setNotes(noteData);
      setLabels(labelData);
      setSelectedLabel(prev =>
        prev === ALL_FILTER ||
        labelData.some(label => label.toLowerCase() === prev.toLowerCase())
          ? prev
          : ALL_FILTER,
      );
    } catch (error) {
      console.error('Error loading notes:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadNotes();
    }, [loadNotes]),
  );

  const handleSearch = async (query: string) => {
    setSearchQuery(query);
    try {
      if (query.trim()) {
        const results = await searchNotes(query);
        setNotes(results);
      } else {
        const data = await getAllNotes();
        setNotes(data);
      }
    } catch (error) {
      console.error('Error searching notes:', error);
    }
  };

  const requestCameraPermission = async () => {
    if (Platform.OS === 'android') {
      try {
        const granted = await PermissionsAndroid.request(
          PermissionsAndroid.PERMISSIONS.CAMERA,
          {
            title: 'Camera Permission',
            message:
              'SnapNote needs access to your camera so you can take photos.',
            buttonNeutral: 'Ask Me Later',
            buttonNegative: 'Cancel',
            buttonPositive: 'OK',
          },
        );

        if (granted === PermissionsAndroid.RESULTS.GRANTED) {
          return true;
        } else if (granted === PermissionsAndroid.RESULTS.NEVER_ASK_AGAIN) {
          Alert.alert(
            'Permission Required',
            'You have permanently denied camera access. Please enable it in the app settings to use this feature.',
            [
              {text: 'Cancel', style: 'cancel'},
              {text: 'Open Settings', onPress: () => openSettings()},
            ],
          );
        }
        return false;
      } catch (err) {
        console.warn(err);
        return false;
      }
    }
    return true;
  };

  const requestGalleryPermission = async () => {
    if (Platform.OS === 'android') {
      try {
        // For Android 13+, we need READ_MEDIA_IMAGES
        // For older versions, we need READ_EXTERNAL_STORAGE
        const androidVersion = Platform.Version;
        const permission = androidVersion >= 33 
          ? PermissionsAndroid.PERMISSIONS.READ_MEDIA_IMAGES 
          : PermissionsAndroid.PERMISSIONS.READ_EXTERNAL_STORAGE;

        const granted = await PermissionsAndroid.request(permission, {
          title: 'Photo Library Permission',
          message:
            'SnapNote needs access to your photo library so you can select images.',
          buttonNeutral: 'Ask Me Later',
          buttonNegative: 'Cancel',
          buttonPositive: 'OK',
        });

        if (granted === PermissionsAndroid.RESULTS.GRANTED) {
          return true;
        } else if (granted === PermissionsAndroid.RESULTS.NEVER_ASK_AGAIN) {
          Alert.alert(
            'Permission Required',
            'You have permanently denied photo library access. Please enable it in the app settings to use this feature.',
            [
              {text: 'Cancel', style: 'cancel'},
              {text: 'Open Settings', onPress: () => openSettings()},
            ],
          );
        }
        return false;
      } catch (err) {
        console.warn(err);
        return false;
      }
    }
    return true;
  };

  const handleCameraPress = async () => {
    setImagePickerVisible(false);
    const hasPermission = await requestCameraPermission();
    if (!hasPermission) {
      return;
    }

    try {
      const result = await launchCamera({
        mediaType: 'photo',
        quality: 0.8,
        saveToPhotos: false,
      });

      if (result.assets && result.assets.length > 0) {
        const asset = result.assets[0];
        if (asset.uri) {
          navigation.navigate('AddNote', {imagePath: asset.uri});
        }
      }
    } catch (error) {
      console.error('Camera error:', error);
    }
  };

  const handleGalleryPress = async () => {
    setImagePickerVisible(false);

    const hasPermission = await requestGalleryPermission();
    if (!hasPermission) {
      return;
    }

    try {
      const result = await launchImageLibrary({
        mediaType: 'photo',
        quality: 0.8,
      });

      if (result.assets && result.assets.length > 0) {
        const asset = result.assets[0];
        if (asset.uri) {
          navigation.navigate('AddNote', {imagePath: asset.uri});
        }
      }
    } catch (error) {
      console.error('Gallery error:', error);
    }
  };

  const handleImagePickerOption = () => {
    if (Platform.OS === 'ios') {
      Alert.alert(
        'Add Photo',
        'Choose an option',
        [
          {
            text: 'Take Photo',
            onPress: handleCameraPress,
          },
          {
            text: 'Choose from Gallery',
            onPress: handleGalleryPress,
          },
          {
            text: 'Cancel',
            style: 'cancel',
            onPress: () => setImagePickerVisible(false),
          },
        ],
        {cancelable: true},
      );
    } else {
      setImagePickerVisible(true);
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString(undefined, {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  const filteredNotes = useMemo(() => {
    if (selectedLabel === ALL_FILTER) {
      return notes;
    }
    return notes.filter(noteItem => {
      if (!noteItem.label) {
        return false;
      }
      return noteItem.label.toLowerCase() === selectedLabel.toLowerCase();
    });
  }, [notes, selectedLabel]);

  const filterOptions = useMemo(
    () => [ALL_FILTER, ...labels],
    [labels],
  );

  const renderItem = ({item}: {item: SnapNote}) => (
    <TouchableOpacity
      style={styles.card}
      onPress={() => navigation.navigate('ImageDetail', {noteId: item.id})}
      activeOpacity={0.7}>
      <Image
        source={{
          uri:
            Platform.OS === 'android'
              ? `file://${item.imagePath}`
              : item.imagePath,
        }}
        style={styles.thumbnail}
        resizeMode="cover"
      />
      <View style={styles.cardContent}>
        {item.label ? (
          <View style={styles.cardLabelChip}>
            <Text style={styles.cardLabelText} numberOfLines={1}>
              {item.label}
            </Text>
          </View>
        ) : null}
        {item.title ? (
          <Text style={styles.cardTitle} numberOfLines={1}>
            {item.title}
          </Text>
        ) : null}
        {item.note ? (
          <Text style={styles.cardNote} numberOfLines={2}>
            {item.note}
          </Text>
        ) : null}
        <Text style={styles.cardDate}>{formatDate(item.createdAt)}</Text>
      </View>
    </TouchableOpacity>
  );

  const renderEmptyState = () => {
    const hasFilter = selectedLabel !== ALL_FILTER;
    const hasSearch = !!searchQuery.trim();

    return (
      <View style={styles.emptyContainer}>
        <Text style={styles.emptyIcon}>{hasFilter || hasSearch ? '🗂️' : '📷'}</Text>
        <Text style={styles.emptyTitle}>
          {hasFilter ? 'No notes for this label' : 'No photos yet'}
        </Text>
        <Text style={styles.emptySubtitle}>
          {hasFilter
            ? 'Try a different label or switch back to All.'
            : 'Tap the camera button to capture or choose a photo'}
        </Text>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.searchContainer}>
        <TouchableOpacity
          onPress={() => setIsSearching(!isSearching)}
          style={styles.searchToggle}>
          <Text style={styles.searchIcon}>🔍</Text>
        </TouchableOpacity>
        {isSearching ? (
          <TextInput
            style={styles.searchInput}
            placeholder="Search notes..."
            placeholderTextColor={Colors.textLight}
            value={searchQuery}
            onChangeText={handleSearch}
            autoFocus
          />
        ) : (
          <>
            <Text style={styles.headerTitle}>Snap Note</Text>
            <TouchableOpacity
              onPress={toggleTheme}
              style={styles.themeToggle}>
              <Text style={styles.themeIcon}>{isDarkMode ? '☀️' : '🌙'}</Text>
            </TouchableOpacity>
          </>
        )}
      </View>

      <View style={styles.filterContainer}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterScrollContent}>
          {filterOptions.map(filterLabel => {
            const isActive =
              filterLabel.toLowerCase() === selectedLabel.toLowerCase();
            return (
              <TouchableOpacity
                key={filterLabel}
                style={[styles.filterChip, isActive && styles.filterChipActive]}
                onPress={() => setSelectedLabel(filterLabel)}
                activeOpacity={0.8}>
                <Text
                  style={[
                    styles.filterChipText,
                    isActive && styles.filterChipTextActive,
                  ]}>
                  {filterLabel}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={Colors.primary} />
        </View>
      ) : (
        <FlatList
          data={filteredNotes}
          renderItem={renderItem}
          keyExtractor={item => item.id}
          numColumns={COLUMN_COUNT}
          contentContainerStyle={styles.listContent}
          ListEmptyComponent={renderEmptyState}
          showsVerticalScrollIndicator={false}
        />
      )}

      <TouchableOpacity
        style={styles.fab}
        onPress={handleImagePickerOption}
        activeOpacity={0.8}>
        <Text style={styles.fabIcon}>📷</Text>
      </TouchableOpacity>

      <Modal
        visible={imagePickerVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setImagePickerVisible(false)}>
        <View style={styles.modalBackdrop}>
          <TouchableOpacity
            style={StyleSheet.absoluteFill}
            activeOpacity={1}
            onPress={() => setImagePickerVisible(false)}
          />
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Add Photo</Text>

            <TouchableOpacity
              style={styles.modalOption}
              onPress={handleCameraPress}>
              <Text style={styles.modalOptionText}>📷 Take Photo</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.modalOption}
              onPress={handleGalleryPress}>
              <Text style={styles.modalOptionText}>🖼️ Choose from Gallery</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.modalOption, styles.cancelOption]}
              onPress={() => setImagePickerVisible(false)}>
              <Text style={styles.cancelOptionText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const getStyles = (colors: any) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    elevation: 4,
    shadowColor: colors.shadow,
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.1,
    shadowRadius: 8,
  },
  searchToggle: {
    padding: 8,
    marginRight: 16,
    borderRadius: 12,
    backgroundColor: colors.chipBg,
  },
  searchIcon: {
    fontSize: 20,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    color: colors.text,
    paddingVertical: 8,
    backgroundColor: colors.chipBg,
    borderRadius: 12,
    paddingHorizontal: 12,
  },
  headerTitle: {
    flex: 1,
    fontSize: 24,
    fontWeight: '800',
    color: colors.text,
    letterSpacing: -0.5,
  },
  themeToggle: {
    padding: 8,
    marginLeft: 12,
    borderRadius: 12,
    backgroundColor: colors.chipBg,
  },
  themeIcon: {
    fontSize: 20,
  },
  filterContainer: {
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  filterScrollContent: {
    paddingHorizontal: 16,
    paddingVertical: 16,
    gap: 12,
  },
  filterChip: {
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.chipBg,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  filterChipActive: {
    borderColor: colors.primary,
    backgroundColor: colors.chipActiveBg,
    borderWidth: 2,
  },
  filterChipText: {
    fontSize: 14,
    color: colors.textSecondary,
    fontWeight: '600',
  },
  filterChipTextActive: {
    color: colors.primaryDark,
    fontWeight: '700',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  listContent: {
    padding: CARD_MARGIN,
    paddingBottom: 120,
    flexGrow: 1,
  },
  card: {
    width: CARD_WIDTH,
    margin: CARD_MARGIN,
    backgroundColor: colors.cardBg,
    borderRadius: 16,
    overflow: 'hidden',
    elevation: 5,
    shadowColor: colors.shadow,
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.1,
    shadowRadius: 12,
  },
  thumbnail: {
    width: '100%',
    height: CARD_WIDTH,
    backgroundColor: colors.border,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  cardContent: {
    padding: 16,
  },
  cardLabelChip: {
    alignSelf: 'flex-start',
    backgroundColor: colors.chipActiveBg,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 4,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: colors.primaryLight,
  },
  cardLabelText: {
    color: colors.primaryDark,
    fontSize: 12,
    fontWeight: '700',
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.text,
    marginBottom: 4,
    letterSpacing: -0.2,
  },
  cardNote: {
    fontSize: 14,
    color: colors.textSecondary,
    marginBottom: 8,
    lineHeight: 20,
  },
  cardDate: {
    fontSize: 12,
    color: colors.textLight,
    fontStyle: 'italic',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 40,
    paddingTop: 80,
  },
  emptyIcon: {
    fontSize: 72,
    marginBottom: 24,
    opacity: 0.5,
  },
  emptyTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: colors.text,
    marginBottom: 12,
    textAlign: 'center',
    letterSpacing: -0.5,
  },
  emptySubtitle: {
    fontSize: 16,
    color: colors.textSecondary,
    textAlign: 'center',
    lineHeight: 24,
  },
  fab: {
    position: 'absolute',
    bottom: 30,
    alignSelf: 'center',
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: colors.cameraBtnBg,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 10,
    shadowColor: colors.shadow,
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.3,
    shadowRadius: 6,
  },
  fabIcon: {
    fontSize: 28,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: colors.overlay,
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  modalCard: {
    backgroundColor: colors.surface,
    borderRadius: 20,
    overflow: 'hidden',
    elevation: 24,
    shadowColor: colors.shadow,
    shadowOffset: {width: 0, height: 8},
    shadowOpacity: 0.25,
    shadowRadius: 16,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: colors.text,
    paddingHorizontal: 24,
    paddingVertical: 20,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    letterSpacing: -0.5,
  },
  modalOption: {
    paddingHorizontal: 24,
    paddingVertical: 18,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  modalOptionText: {
    fontSize: 17,
    color: colors.text,
    fontWeight: '500',
  },
  cancelOption: {
    borderBottomWidth: 0,
    backgroundColor: colors.chipBg,
  },
  cancelOptionText: {
    fontSize: 17,
    color: colors.textSecondary,
    textAlign: 'center',
    fontWeight: '700',
  },
});
