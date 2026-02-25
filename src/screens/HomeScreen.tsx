import React, {useState, useCallback, useMemo} from 'react';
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

const {width} = Dimensions.get('window');
const COLUMN_COUNT = 2;
const CARD_MARGIN = 8;
const CARD_WIDTH = (width - CARD_MARGIN * (COLUMN_COUNT + 1)) / COLUMN_COUNT;
const ALL_FILTER = 'All';

type Props = NativeStackScreenProps<RootStackParamList, 'Home'>;

export default function HomeScreen({navigation}: Props) {
  const [notes, setNotes] = useState<SnapNote[]>([]);
  const [labels, setLabels] = useState<string[]>([]);
  const [selectedLabel, setSelectedLabel] = useState(ALL_FILTER);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [imagePickerVisible, setImagePickerVisible] = useState(false);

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
          <Text style={styles.headerTitle}>Snap Note</Text>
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

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    elevation: 2,
    shadowColor: Colors.shadow,
    shadowOffset: {width: 0, height: 1},
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  searchToggle: {
    padding: 4,
    marginRight: 12,
  },
  searchIcon: {
    fontSize: 20,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    color: Colors.text,
    paddingVertical: 4,
  },
  headerTitle: {
    flex: 1,
    fontSize: 22,
    fontWeight: '700',
    color: Colors.text,
  },
  filterContainer: {
    backgroundColor: Colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  filterScrollContent: {
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 8,
  },
  filterChip: {
    borderRadius: 999,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surface,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  filterChipActive: {
    borderColor: Colors.primary,
    backgroundColor: '#EAF3FD',
  },
  filterChipText: {
    fontSize: 13,
    color: Colors.textSecondary,
    fontWeight: '500',
  },
  filterChipTextActive: {
    color: Colors.primaryDark,
    fontWeight: '700',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  listContent: {
    padding: CARD_MARGIN,
    paddingBottom: 100,
    flexGrow: 1,
  },
  card: {
    width: CARD_WIDTH,
    margin: CARD_MARGIN,
    backgroundColor: Colors.surface,
    borderRadius: 12,
    overflow: 'hidden',
    elevation: 3,
    shadowColor: Colors.shadow,
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.15,
    shadowRadius: 4,
  },
  thumbnail: {
    width: '100%',
    height: CARD_WIDTH,
    backgroundColor: Colors.border,
  },
  cardContent: {
    padding: 10,
  },
  cardLabelChip: {
    alignSelf: 'flex-start',
    backgroundColor: '#EAF3FD',
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 3,
    marginBottom: 6,
  },
  cardLabelText: {
    color: Colors.primaryDark,
    fontSize: 11,
    fontWeight: '600',
  },
  cardTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.text,
    marginBottom: 2,
  },
  cardNote: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginBottom: 4,
    lineHeight: 16,
  },
  cardDate: {
    fontSize: 10,
    color: Colors.textLight,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 40,
    paddingTop: 80,
  },
  emptyIcon: {
    fontSize: 56,
    marginBottom: 16,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: Colors.text,
    marginBottom: 8,
    textAlign: 'center',
  },
  emptySubtitle: {
    fontSize: 14,
    color: Colors.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
  },
  fab: {
    position: 'absolute',
    bottom: 30,
    alignSelf: 'center',
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: Colors.cameraBtnBg,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 8,
    shadowColor: Colors.shadow,
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.3,
    shadowRadius: 6,
  },
  fabIcon: {
    fontSize: 28,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: Colors.overlay,
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
  modalCard: {
    backgroundColor: Colors.surface,
    borderRadius: 12,
    overflow: 'hidden',
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: Colors.text,
    paddingHorizontal: 16,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  modalOption: {
    paddingHorizontal: 16,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  modalOptionText: {
    fontSize: 16,
    color: Colors.text,
  },
  cancelOption: {
    borderBottomWidth: 0,
  },
  cancelOptionText: {
    fontSize: 16,
    color: Colors.textSecondary,
    textAlign: 'center',
    fontWeight: '600',
  },
});
