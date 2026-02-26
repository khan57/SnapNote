import React, {useState, useCallback, useMemo} from 'react';
import {
  View,
  Text,
  Image,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Alert,
  ActivityIndicator,
  Dimensions,
  Platform,
} from 'react-native';
import {useFocusEffect} from '@react-navigation/native';
import {NativeStackScreenProps} from '@react-navigation/native-stack';
import {RootStackParamList, SnapNote} from '../types';
import {getNoteById, deleteNote} from '../storage/noteStorage';
import {Colors} from '../utils/colors';
import {useTheme} from '../utils/ThemeContext';

const {width} = Dimensions.get('window');

type Props = NativeStackScreenProps<RootStackParamList, 'ImageDetail'>;

export default function ImageDetailScreen({route, navigation}: Props) {
  const {isDarkMode} = useTheme();
  const {noteId} = route.params;
  const [noteData, setNoteData] = useState<SnapNote | null>(null);
  const [loading, setLoading] = useState(true);

  const styles = useMemo(() => getStyles(Colors), [isDarkMode]);

  const loadNote = useCallback(async () => {
    setLoading(true);
    try {
      const data = await getNoteById(noteId);
      setNoteData(data);
    } catch (error) {
      console.error('Error loading note:', error);
    } finally {
      setLoading(false);
    }
  }, [noteId]);

  useFocusEffect(
    useCallback(() => {
      loadNote();
    }, [loadNote]),
  );

  const handleEdit = () => {
    if (noteData) {
      navigation.navigate('AddNote', {
        imagePath:
          Platform.OS === 'android'
            ? `file://${noteData.imagePath}`
            : noteData.imagePath,
        noteId: noteData.id,
      });
    }
  };

  const handleDelete = () => {
    Alert.alert(
      'Delete Photo',
      'Are you sure you want to delete this photo and its note? This cannot be undone.',
      [
        {text: 'Cancel', style: 'cancel'},
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteNote(noteId);
              navigation.goBack();
            } catch (error) {
              console.error('Error deleting note:', error);
              Alert.alert('Error', 'Failed to delete. Please try again.');
            }
          },
        },
      ],
    );
  };

  const formatDateTime = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString(undefined, {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={Colors.primary} />
      </View>
    );
  }

  if (!noteData) {
    return (
      <View style={styles.loadingContainer}>
        <Text style={styles.errorText}>Note not found</Text>
      </View>
    );
  }

  const imageUri =
    Platform.OS === 'android'
      ? `file://${noteData.imagePath}`
      : noteData.imagePath;

  return (
    <View style={styles.container}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}>
        {/* Full-size Image */}
        <Image
          source={{uri: imageUri}}
          style={styles.fullImage}
          resizeMode="contain"
        />

        {/* Info Section */}
        <View style={styles.infoContainer}>
          {noteData.title ? (
            <Text style={styles.title}>{noteData.title}</Text>
          ) : null}

          {noteData.note ? (
            <Text style={styles.note}>{noteData.note}</Text>
          ) : null}

          {!noteData.title && !noteData.note && (
            <Text style={styles.noNoteText}>No title or note added</Text>
          )}

          <View style={styles.dateContainer}>
            <Text style={styles.dateLabel}>Taken on</Text>
            <Text style={styles.dateText}>
              {formatDateTime(noteData.createdAt)}
            </Text>
          </View>
        </View>
      </ScrollView>

      {/* Action Buttons */}
      <View style={styles.actionContainer}>
        <TouchableOpacity
          style={styles.editButton}
          onPress={handleEdit}
          activeOpacity={0.7}>
          <Text style={styles.editButtonText}>Edit Note</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.deleteButton}
          onPress={handleDelete}
          activeOpacity={0.7}>
          <Text style={styles.deleteButtonText}>Delete</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const getStyles = (colors: any) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Colors.background,
  },
  errorText: {
    fontSize: 17,
    color: Colors.textSecondary,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 24,
  },
  fullImage: {
    width: width,
    height: width,
    backgroundColor: Colors.text,
  },
  infoContainer: {
    padding: 24,
  },
  title: {
    fontSize: 26,
    fontWeight: '800',
    color: Colors.text,
    marginBottom: 12,
    letterSpacing: -0.5,
  },
  note: {
    fontSize: 17,
    color: Colors.textSecondary,
    lineHeight: 28,
    marginBottom: 20,
  },
  noNoteText: {
    fontSize: 15,
    color: Colors.textLight,
    fontStyle: 'italic',
    marginBottom: 20,
  },
  dateContainer: {
    paddingTop: 20,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  dateLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.textLight,
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: 6,
  },
  dateText: {
    fontSize: 15,
    color: Colors.textSecondary,
    fontWeight: '500',
  },
  actionContainer: {
    flexDirection: 'row',
    padding: 20,
    paddingBottom: 36,
    backgroundColor: Colors.surface,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    gap: 14,
    elevation: 8,
    shadowColor: Colors.shadow,
    shadowOffset: {width: 0, height: -4},
    shadowOpacity: 0.1,
    shadowRadius: 12,
  },
  editButton: {
    flex: 2,
    backgroundColor: Colors.primary,
    paddingVertical: 18,
    borderRadius: 14,
    alignItems: 'center',
    elevation: 4,
    shadowColor: Colors.primary,
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
  editButtonText: {
    color: Colors.white,
    fontSize: 17,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  deleteButton: {
    flex: 1,
    backgroundColor: Colors.danger,
    paddingVertical: 18,
    borderRadius: 14,
    alignItems: 'center',
    elevation: 4,
    shadowColor: Colors.danger,
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
  deleteButtonText: {
    color: Colors.white,
    fontSize: 17,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
});
