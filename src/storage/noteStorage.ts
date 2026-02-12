import AsyncStorage from '@react-native-async-storage/async-storage';
import RNFS from 'react-native-fs';
import {v4 as uuidv4} from 'uuid';
import {SnapNote} from '../types';

const STORAGE_KEY = '@snapnote_items';
const LABELS_STORAGE_KEY = '@snapnote_labels';
const IMAGE_DIR = `${RNFS.DocumentDirectoryPath}/snapnote_images`;

function normalizeLabel(label?: string | null): string | undefined {
  const normalized = (label ?? '').trim();
  return normalized ? normalized : undefined;
}

function dedupeLabels(labels: string[]): string[] {
  const seen = new Set<string>();
  const result: string[] = [];

  labels.forEach(rawLabel => {
    const label = rawLabel.trim();
    const key = label.toLowerCase();
    if (!label || seen.has(key)) {
      return;
    }
    seen.add(key);
    result.push(label);
  });

  return result;
}

/**
 * Ensure the image directory exists on device filesystem.
 */
async function ensureImageDir(): Promise<void> {
  const exists = await RNFS.exists(IMAGE_DIR);
  if (!exists) {
    await RNFS.mkdir(IMAGE_DIR);
  }
}

/**
 * Get all saved SnapNotes sorted by createdAt descending.
 */
export async function getAllNotes(): Promise<SnapNote[]> {
  try {
    const json = await AsyncStorage.getItem(STORAGE_KEY);
    if (!json) {
      return [];
    }
    const notes: SnapNote[] = JSON.parse(json);
    return notes.sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    );
  } catch (error) {
    console.error('Error reading notes:', error);
    return [];
  }
}

/**
 * Get all saved labels (deduplicated, case-insensitive).
 */
export async function getAllLabels(): Promise<string[]> {
  try {
    const [json, notes] = await Promise.all([
      AsyncStorage.getItem(LABELS_STORAGE_KEY),
      getAllNotes(),
    ]);

    const storedLabels: string[] = json ? JSON.parse(json) : [];
    const labelsFromNotes = notes
      .map(n => normalizeLabel(n.label))
      .filter((label): label is string => !!label);

    return dedupeLabels([...storedLabels, ...labelsFromNotes]);
  } catch (error) {
    console.error('Error reading labels:', error);
    return [];
  }
}

/**
 * Create and persist a label if it doesn't already exist (case-insensitive).
 * Returns the canonical saved label.
 */
export async function createLabel(label: string): Promise<string> {
  const normalized = normalizeLabel(label);
  if (!normalized) {
    throw new Error('Label cannot be empty');
  }

  const labels = await getAllLabels();
  const existingMatch = labels.find(
    existing => existing.toLowerCase() === normalized.toLowerCase(),
  );
  const canonicalLabel = existingMatch ?? normalized;
  const nextLabels = existingMatch ? labels : [...labels, canonicalLabel];

  await AsyncStorage.setItem(LABELS_STORAGE_KEY, JSON.stringify(nextLabels));
  return canonicalLabel;
}

async function ensureLabel(label?: string): Promise<string | undefined> {
  const normalized = normalizeLabel(label);
  if (!normalized) {
    return undefined;
  }
  return createLabel(normalized);
}

/**
 * Get a single SnapNote by id.
 */
export async function getNoteById(id: string): Promise<SnapNote | null> {
  const notes = await getAllNotes();
  return notes.find(n => n.id === id) || null;
}

/**
 * Save an image from a temporary path to the app's persistent storage.
 * Returns the new persistent file path.
 */
export async function saveImage(tempPath: string): Promise<string> {
  await ensureImageDir();
  const ext = tempPath.split('.').pop() || 'jpg';
  const filename = `${uuidv4()}.${ext}`;
  const destPath = `${IMAGE_DIR}/${filename}`;
  await RNFS.copyFile(tempPath, destPath);
  return destPath;
}

/**
 * Create a new SnapNote with an image and optional title/note.
 */
export async function createNote(
  imagePath: string,
  title: string,
  note: string,
  label?: string,
): Promise<SnapNote> {
  const persistentPath = await saveImage(imagePath);
  const savedLabel = await ensureLabel(label);
  const newNote: SnapNote = {
    id: uuidv4(),
    imagePath: persistentPath,
    title: title.trim(),
    note: note.trim(),
    ...(savedLabel ? {label: savedLabel} : {}),
    createdAt: new Date().toISOString(),
  };

  const existing = await getAllNotes();
  existing.push(newNote);
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(existing));
  return newNote;
}

/**
 * Update an existing SnapNote's title and note.
 */
export async function updateNote(
  id: string,
  title: string,
  note: string,
  label?: string,
): Promise<SnapNote | null> {
  const notes = await getAllNotes();
  const index = notes.findIndex(n => n.id === id);
  if (index === -1) {
    return null;
  }
  const savedLabel = await ensureLabel(label);
  notes[index].title = title.trim();
  notes[index].note = note.trim();
  notes[index].label = savedLabel;
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(notes));
  return notes[index];
}

/**
 * Delete a SnapNote by id, also removing the image file from disk.
 */
export async function deleteNote(id: string): Promise<boolean> {
  const notes = await getAllNotes();
  const noteToDelete = notes.find(n => n.id === id);
  if (!noteToDelete) {
    return false;
  }

  // Delete image file
  try {
    const exists = await RNFS.exists(noteToDelete.imagePath);
    if (exists) {
      await RNFS.unlink(noteToDelete.imagePath);
    }
  } catch (error) {
    console.error('Error deleting image file:', error);
  }

  const filtered = notes.filter(n => n.id !== id);
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(filtered));
  return true;
}

/**
 * Search notes by title or note text (case-insensitive).
 */
export async function searchNotes(query: string): Promise<SnapNote[]> {
  const notes = await getAllNotes();
  const lowerQuery = query.toLowerCase().trim();
  if (!lowerQuery) {
    return notes;
  }
  return notes.filter(
    n =>
      n.title.toLowerCase().includes(lowerQuery) ||
      n.note.toLowerCase().includes(lowerQuery) ||
      (n.label ?? '').toLowerCase().includes(lowerQuery),
  );
}
