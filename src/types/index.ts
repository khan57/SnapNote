export interface SnapNote {
  id: string;
  imagePath: string;
  title: string;
  note: string;
  label?: string;
  createdAt: string; // ISO timestamp
}

export type RootStackParamList = {
  Home: undefined;
  AddNote: {imagePath: string; noteId?: string};
  ImageDetail: {noteId: string};
};
