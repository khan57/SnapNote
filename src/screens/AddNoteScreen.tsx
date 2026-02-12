import React, {useEffect, useState} from 'react';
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

type Props = NativeStackScreenProps<RootStackParamList, 'AddNote'>;

export default function AddNoteScreen({route, navigation}: Props) {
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

const styles = StyleSheet.create({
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
    paddingBottom: 20,
  },
  imageContainer: {
    width: '100%',
    height: 250,
    backgroundColor: Colors.text,
  },
  imagePreview: {
    width: '100%',
    height: '100%',
  },
  formContainer: {
    padding: 20,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.textSecondary,
    marginBottom: 8,
    marginTop: 16,
  },
  titleInput: {
    backgroundColor: Colors.surface,
    borderRadius: 10,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 16,
    color: Colors.text,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  noteInput: {
    backgroundColor: Colors.surface,
    borderRadius: 10,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 16,
    color: Colors.text,
    borderWidth: 1,
    borderColor: Colors.border,
    minHeight: 100,
  },
  charCount: {
    fontSize: 12,
    color: Colors.textLight,
    textAlign: 'right',
    marginTop: 4,
  },
  dropdownTrigger: {
    backgroundColor: Colors.surface,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: 16,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  dropdownText: {
    fontSize: 16,
    color: Colors.text,
  },
  dropdownPlaceholder: {
    color: Colors.textLight,
  },
  dropdownChevron: {
    fontSize: 16,
    color: Colors.textSecondary,
  },
  selectedLabelRow: {
    marginTop: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  labelChip: {
    alignSelf: 'flex-start',
    backgroundColor: '#EAF3FD',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  labelChipText: {
    color: Colors.primaryDark,
    fontSize: 12,
    fontWeight: '600',
  },
  clearLabelText: {
    color: Colors.textSecondary,
    fontSize: 12,
    fontWeight: '600',
  },
  buttonContainer: {
    flexDirection: 'row',
    padding: 16,
    paddingBottom: 30,
    backgroundColor: Colors.surface,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    gap: 12,
  },
  cancelButton: {
    flex: 1,
    paddingVertical: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
  },
  cancelButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  saveButton: {
    flex: 2,
    backgroundColor: Colors.primary,
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
    elevation: 2,
    shadowColor: Colors.shadow,
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.2,
    shadowRadius: 4,
  },
  saveButtonDisabled: {
    opacity: 0.6,
  },
  saveButtonText: {
    color: Colors.white,
    fontSize: 16,
    fontWeight: '700',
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
    paddingVertical: 10,
    overflow: 'hidden',
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: Colors.text,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  modalOption: {
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  modalOptionText: {
    fontSize: 16,
    color: Colors.text,
  },
  createLabelOption: {
    backgroundColor: '#F7FBFF',
  },
  createLabelOptionText: {
    fontSize: 16,
    color: Colors.primaryDark,
    fontWeight: '600',
  },
  createModalCard: {
    backgroundColor: Colors.surface,
    borderRadius: 12,
    padding: 16,
  },
  createLabelInput: {
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
    color: Colors.text,
    marginTop: 4,
  },
  createModalActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginTop: 16,
    gap: 10,
  },
  createCancelButton: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 8,
  },
  createCancelButtonText: {
    fontSize: 14,
    color: Colors.textSecondary,
    fontWeight: '600',
  },
  createSaveButton: {
    backgroundColor: Colors.primary,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 8,
    minWidth: 96,
    alignItems: 'center',
  },
  createSaveButtonText: {
    fontSize: 14,
    color: Colors.white,
    fontWeight: '700',
  },
});
