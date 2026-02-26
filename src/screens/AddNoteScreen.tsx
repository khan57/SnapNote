import React, {useEffect, useState, useMemo} from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Image,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Alert,
  ActivityIndicator,
  Modal,
} from 'react-native';
import {NativeStackScreenProps} from '@react-navigation/native-stack';
import {RootStackParamList} from '../types';
import {
  createLabel,
  createNote,
  getAllLabels,
  getNoteById,
  updateNote,
} from '../storage/noteStorage';
import {Colors} from '../utils/colors';
import {useTheme} from '../utils/ThemeContext';

type Props = NativeStackScreenProps<RootStackParamList, 'AddNote'>;

export default function AddNoteScreen({route, navigation}: Props) {
  const {isDarkMode} = useTheme();
  const {imagePath, noteId} = route.params;
  const isEditing = !!noteId;

  const [title, setTitle] = useState('');
  const [note, setNote] = useState('');
  const [labels, setLabels] = useState<string[]>([]);
  const [selectedLabel, setSelectedLabel] = useState<string | undefined>();
  const [saving, setSaving] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [labelPickerVisible, setLabelPickerVisible] = useState(false);
  const [createLabelVisible, setCreateLabelVisible] = useState(false);
  const [newLabelName, setNewLabelName] = useState('');
  const [creatingLabel, setCreatingLabel] = useState(false);

  const styles = useMemo(() => getStyles(Colors), [isDarkMode]);

  useEffect(() => {
    let isMounted = true;

    const loadData = async () => {
      try {
        const savedLabels = await getAllLabels();
        if (isMounted) {
          setLabels(savedLabels);
        }

        if (isEditing && noteId) {
          const existingNote = await getNoteById(noteId);
          if (isMounted && existingNote) {
            setTitle(existingNote.title);
            setNote(existingNote.note);
            setSelectedLabel(existingNote.label);
          }
        }
      } catch (error) {
        console.error('Error loading note data:', error);
      } finally {
        if (isMounted) {
          setLoaded(true);
        }
      }
    };

    loadData();

    return () => {
      isMounted = false;
    };
  }, [isEditing, noteId]);

  const handleSave = async () => {
    setSaving(true);
    try {
      if (isEditing && noteId) {
        await updateNote(noteId, title, note, selectedLabel);
      } else {
        await createNote(imagePath, title, note, selectedLabel);
      }
      navigation.goBack();
    } catch (error) {
      console.error('Error saving note:', error);
      Alert.alert('Error', 'Failed to save. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const handleCreateLabel = async () => {
    const labelInput = newLabelName.trim();
    if (!labelInput) {
      Alert.alert('Label required', 'Please enter a label name.');
      return;
    }

    setCreatingLabel(true);
    try {
      const savedLabel = await createLabel(labelInput);
      const updatedLabels = await getAllLabels();

      setLabels(updatedLabels);
      setSelectedLabel(savedLabel);
      setNewLabelName('');
      setCreateLabelVisible(false);
    } catch (error) {
      console.error('Error creating label:', error);
      Alert.alert('Error', 'Failed to create label. Please try again.');
    } finally {
      setCreatingLabel(false);
    }
  };

  const closeCreateLabelModal = () => {
    if (creatingLabel) {
      return;
    }
    setCreateLabelVisible(false);
    setNewLabelName('');
  };

  const handleLabelSelection = (label?: string) => {
    setSelectedLabel(label);
    setLabelPickerVisible(false);
  };

  if (!loaded) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={Colors.primary} />
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={100}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled">
        <View style={styles.imageContainer}>
          <Image
            source={{uri: imagePath}}
            style={styles.imagePreview}
            resizeMode="cover"
          />
        </View>

        <View style={styles.formContainer}>
          <Text style={styles.label}>Title (optional)</Text>
          <TextInput
            style={styles.titleInput}
            placeholder="e.g. Medicine reference"
            placeholderTextColor={Colors.textLight}
            value={title}
            onChangeText={setTitle}
            maxLength={100}
            returnKeyType="next"
          />

          <Text style={styles.label}>Note (optional)</Text>
          <TextInput
            style={styles.noteInput}
            placeholder="Why did you take this photo?"
            placeholderTextColor={Colors.textLight}
            value={note}
            onChangeText={setNote}
            multiline
            numberOfLines={4}
            maxLength={500}
            textAlignVertical="top"
          />
          <Text style={styles.charCount}>{note.length}/500</Text>

          <Text style={styles.label}>Label (optional)</Text>
          <TouchableOpacity
            style={styles.dropdownTrigger}
            onPress={() => setLabelPickerVisible(true)}
            disabled={saving}
            activeOpacity={0.8}>
            <Text
              style={[
                styles.dropdownText,
                !selectedLabel && styles.dropdownPlaceholder,
              ]}>
              {selectedLabel || 'Select label'}
            </Text>
            <Text style={styles.dropdownChevron}>▾</Text>
          </TouchableOpacity>

          {selectedLabel ? (
            <View style={styles.selectedLabelRow}>
              <View style={styles.labelChip}>
                <Text style={styles.labelChipText}>{selectedLabel}</Text>
              </View>
              <TouchableOpacity
                onPress={() => setSelectedLabel(undefined)}
                activeOpacity={0.7}>
                <Text style={styles.clearLabelText}>Clear</Text>
              </TouchableOpacity>
            </View>
          ) : null}
        </View>
      </ScrollView>

      <View style={styles.buttonContainer}>
        <TouchableOpacity
          style={styles.cancelButton}
          onPress={() => navigation.goBack()}
          disabled={saving}>
          <Text style={styles.cancelButtonText}>Cancel</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.saveButton, saving && styles.saveButtonDisabled]}
          onPress={handleSave}
          disabled={saving}
          activeOpacity={0.8}>
          {saving ? (
            <ActivityIndicator size="small" color={Colors.white} />
          ) : (
            <Text style={styles.saveButtonText}>
              {isEditing ? 'Update' : 'Save'}
            </Text>
          )}
        </TouchableOpacity>
      </View>

      <Modal
        visible={labelPickerVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setLabelPickerVisible(false)}>
        <View style={styles.modalBackdrop}>
          <TouchableOpacity
            style={StyleSheet.absoluteFill}
            activeOpacity={1}
            onPress={() => setLabelPickerVisible(false)}
          />
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Choose Label</Text>

            <TouchableOpacity
              style={styles.modalOption}
              onPress={() => handleLabelSelection(undefined)}>
              <Text style={styles.modalOptionText}>No label</Text>
            </TouchableOpacity>

            {labels.map(labelItem => (
              <TouchableOpacity
                key={labelItem}
                style={styles.modalOption}
                onPress={() => handleLabelSelection(labelItem)}>
                <Text style={styles.modalOptionText}>{labelItem}</Text>
              </TouchableOpacity>
            ))}

            <TouchableOpacity
              style={[styles.modalOption, styles.createLabelOption]}
              onPress={() => {
                setLabelPickerVisible(false);
                setCreateLabelVisible(true);
              }}>
              <Text style={styles.createLabelOptionText}>+ Create New Label</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      <Modal
        visible={createLabelVisible}
        transparent
        animationType="fade"
        onRequestClose={closeCreateLabelModal}>
        <View style={styles.modalBackdrop}>
          <TouchableOpacity
            style={StyleSheet.absoluteFill}
            activeOpacity={1}
            onPress={closeCreateLabelModal}
          />
          <View style={styles.createModalCard}>
            <Text style={styles.modalTitle}>Create New Label</Text>
            <TextInput
              style={styles.createLabelInput}
              placeholder="e.g. Groceries"
              placeholderTextColor={Colors.textLight}
              value={newLabelName}
              onChangeText={setNewLabelName}
              autoFocus
              maxLength={40}
              editable={!creatingLabel}
              returnKeyType="done"
              onSubmitEditing={handleCreateLabel}
            />

            <View style={styles.createModalActions}>
              <TouchableOpacity
                style={styles.createCancelButton}
                onPress={closeCreateLabelModal}
                disabled={creatingLabel}>
                <Text style={styles.createCancelButtonText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.createSaveButton,
                  creatingLabel && styles.saveButtonDisabled,
                ]}
                onPress={handleCreateLabel}
                disabled={creatingLabel}
                activeOpacity={0.8}>
                {creatingLabel ? (
                  <ActivityIndicator size="small" color={Colors.white} />
                ) : (
                  <Text style={styles.createSaveButtonText}>Save Label</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </KeyboardAvoidingView>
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
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 24,
  },
  imageContainer: {
    width: '100%',
    height: 280,
    backgroundColor: Colors.text,
  },
  imagePreview: {
    width: '100%',
    height: '100%',
  },
  formContainer: {
    padding: 24,
  },
  label: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.textSecondary,
    marginBottom: 10,
    marginTop: 20,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  titleInput: {
    backgroundColor: Colors.surface,
    borderRadius: 14,
    paddingHorizontal: 18,
    paddingVertical: 16,
    fontSize: 17,
    color: Colors.text,
    borderWidth: 1.5,
    borderColor: Colors.border,
  },
  noteInput: {
    backgroundColor: Colors.surface,
    borderRadius: 14,
    paddingHorizontal: 18,
    paddingVertical: 16,
    fontSize: 17,
    color: Colors.text,
    borderWidth: 1.5,
    borderColor: Colors.border,
    minHeight: 120,
  },
  charCount: {
    fontSize: 13,
    color: Colors.textLight,
    textAlign: 'right',
    marginTop: 8,
    fontWeight: '500',
  },
  dropdownTrigger: {
    backgroundColor: Colors.surface,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: Colors.border,
    paddingHorizontal: 18,
    paddingVertical: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  dropdownText: {
    fontSize: 17,
    color: Colors.text,
  },
  dropdownPlaceholder: {
    color: Colors.textLight,
  },
  dropdownChevron: {
    fontSize: 18,
    color: Colors.textSecondary,
  },
  selectedLabelRow: {
    marginTop: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  labelChip: {
    alignSelf: 'flex-start',
    backgroundColor: Colors.chipActiveBg,
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: Colors.primaryLight,
  },
  labelChipText: {
    color: Colors.primaryDark,
    fontSize: 13,
    fontWeight: '700',
  },
  clearLabelText: {
    color: Colors.textSecondary,
    fontSize: 13,
    fontWeight: '700',
  },
  buttonContainer: {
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
  cancelButton: {
    flex: 1,
    paddingVertical: 18,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: Colors.border,
    alignItems: 'center',
    backgroundColor: Colors.chipBg,
  },
  cancelButtonText: {
    fontSize: 17,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  saveButton: {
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
  saveButtonDisabled: {
    opacity: 0.6,
  },
  saveButtonText: {
    color: Colors.white,
    fontSize: 17,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: Colors.overlay,
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  modalCard: {
    backgroundColor: Colors.surface,
    borderRadius: 20,
    paddingVertical: 12,
    overflow: 'hidden',
    elevation: 24,
    shadowColor: Colors.shadow,
    shadowOffset: {width: 0, height: 8},
    shadowOpacity: 0.25,
    shadowRadius: 16,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: Colors.text,
    paddingHorizontal: 24,
    paddingVertical: 20,
    letterSpacing: -0.5,
  },
  modalOption: {
    paddingHorizontal: 24,
    paddingVertical: 18,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  modalOptionText: {
    fontSize: 17,
    color: Colors.text,
    fontWeight: '500',
  },
  createLabelOption: {
    backgroundColor: Colors.chipActiveBg,
  },
  createLabelOptionText: {
    fontSize: 17,
    color: Colors.primaryDark,
    fontWeight: '700',
  },
  createModalCard: {
    backgroundColor: Colors.surface,
    borderRadius: 20,
    padding: 24,
    elevation: 24,
    shadowColor: Colors.shadow,
    shadowOffset: {width: 0, height: 8},
    shadowOpacity: 0.25,
    shadowRadius: 16,
  },
  createLabelInput: {
    borderWidth: 1.5,
    borderColor: Colors.border,
    borderRadius: 14,
    paddingHorizontal: 18,
    paddingVertical: 16,
    fontSize: 17,
    color: Colors.text,
    marginTop: 8,
    backgroundColor: Colors.surface,
  },
  createModalActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginTop: 24,
    gap: 12,
  },
  createCancelButton: {
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderRadius: 12,
    backgroundColor: Colors.chipBg,
  },
  createCancelButtonText: {
    fontSize: 15,
    color: Colors.textSecondary,
    fontWeight: '700',
  },
  createSaveButton: {
    backgroundColor: Colors.primary,
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderRadius: 12,
    minWidth: 100,
    alignItems: 'center',
    elevation: 3,
    shadowColor: Colors.primary,
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.3,
    shadowRadius: 6,
  },
  createSaveButtonText: {
    fontSize: 15,
    color: Colors.white,
    fontWeight: '700',
  },
});
