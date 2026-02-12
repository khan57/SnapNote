# Snap Note 📸

**Snap Note** is a sleek, lightweight personal photo reference app designed for people who need to quickly capture visual reminders and organize them with short notes. 

Whether it's a medicine prescription, a parking spot, a product barcode, or a handwritten note, Snap Note helps you keep those "snapshots of information" organized and searchable in one place.

---

## ✨ Features

- **Quick Capture**: One-tap access to your camera to snap a reference photo.
- **Labels (Grouping)**: Categorize and group related notes using custom labels for effortless organization.
- **Visual Organization**: Notes are displayed in a beautiful gallery format with intuitive label chips.
- **Notes & Titles**: Add descriptive titles and detailed notes to any photo for better context.
- **Fast Search**: Instantly find your notes by title, content, or label using the case-insensitive search bar.
- **Local Persistence**: All photos and data are stored locally on your device for privacy and speed.
- **Smart Formatting**: Automatic date tracking for every snapshot.
- **Full-Screen View**: Detailed view for photos with pinch-to-zoom support for reading fine text.
- **Settings Integration**: Easy access to system settings if permissions are missing.

---

## 📱 Usage

1. **Capture**: Tap the **Camera Icon** at the bottom center of the home screen.
2. **Annotate**: After taking a photo, add an optional **Title** and **Note** to describe what you're saving.
3. **Label**: Assign a **Label** (e.g., "Medical", "Receipts", "Personal") to group related snapshots together.
4. **Save**: Tap **Save** to add it to your persistent gallery.
5. **Browse & Filter**: Scroll through your gallery or tap on the **Label Chips** at the top to filter by specific groups.
6. **Search**: Tap the **Search Icon** (🔍) at the top left to find notes by title, content, or label.
7. **Detailed View**: Tap any card to view the photo full-screen, read longer notes, or **Edit/Delete** the entry.

---

## 🚀 Getting Started

### Prerequisites
- Node.js (>= 22.11.0)
- Android SDK & Emulator/Physical Device
- CocoaPods (for iOS development)

### Installation

1. **Clone the repository**:
   ```sh
   git clone https://github.com/Haseeb/snapNote.git
   cd snapNote/SnapNote
   ```

2. **Install dependencies**:
   ```sh
   npm install
   ```

3. **Start the Metro Bundler**:
   ```sh
   npm start
   ```

4. **Run on Android**:
   ```sh
   npm run android
   ```

---

## 📦 Building for Release

To generate a production-ready APK for Android:

1. Navigate to the android directory:
   ```sh
   cd android
   ```

2. Run the Gradle build:
   ```sh
   ./gradlew assembleRelease
   ```

3. Find your APK at:
   `android/app/build/outputs/apk/release/app-release.apk`

---

## 🛠 Tech Stack

- **React Native**: Core framework
- **TypeScript**: Type safety
- **React Navigation**: Seamless screen transitions
- **Async Storage**: Local data persistence
- **React Native FS**: Filesystem management for photos
- **Image Picker**: Native camera integration
- **Get Random Values**: Secure UUID generation

---

Developed with ❤️ for high-speed information capture.
