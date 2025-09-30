// src/screens/teacher/NotesScreen.tsx
import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Alert,
  StatusBar,
  Modal,
  TextInput,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import Icon from 'react-native-vector-icons/Ionicons';
import {launchImageLibrary, launchCamera, Asset} from 'react-native-image-picker';
import { StackNavigationProp } from '@react-navigation/stack';
import { RouteProp } from '@react-navigation/native';
import { RootStackParamList } from '../../types';
import { COLORS, SIZES, GRADIENTS, SHADOWS } from '../../utils/colors';
import AsyncStorage from '@react-native-async-storage/async-storage';

const API_URL = 'http://your-api-url.com/api';

type NotesScreenNavigationProp = StackNavigationProp<RootStackParamList, 'Notes'>;
type NotesScreenRouteProp = RouteProp<RootStackParamList, 'Notes'>;

interface Props {
  navigation: NotesScreenNavigationProp;
  route: NotesScreenRouteProp;
}

interface Note {
  id: string;
  title: string;
  subject: string;
  description: string;
  fileType: 'pdf' | 'doc' | 'ppt' | 'img' | 'link';
  fileName?: string;
  fileSize?: string;
  fileUrl?: string;
  uploadedBy: string;
  uploadDate: string;
  downloads: number;
  views: number;
  className?: string;
}

const NotesScreen: React.FC<Props> = ({ navigation, route }) => {
  const classId = route.params?.classId || '1';
  const className = route.params?.className || 'Class 10 - A';

  const [notes, setNotes] = useState<Note[]>([]);
  const [subjects, setSubjects] = useState<string[]>(['All']);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [showAddNote, setShowAddNote] = useState(false);
  const [showNoteDetails, setShowNoteDetails] = useState(false);
  const [selectedNote, setSelectedNote] = useState<Note | null>(null);
  const [filterSubject, setFilterSubject] = useState<string>('All');

  // Form states
  const [noteTitle, setNoteTitle] = useState('');
  const [noteSubject, setNoteSubject] = useState('');
  const [noteDescription, setNoteDescription] = useState('');
  const [noteFileType, setNoteFileType] = useState<'pdf' | 'doc' | 'ppt' | 'img' | 'link'>('pdf');
  const [selectedFile, setSelectedFile] = useState<any>(null);

  useEffect(() => {
    fetchNotes();
    fetchSubjects();
  }, [classId, filterSubject]);

  const getAuthToken = async () => {
    return await AsyncStorage.getItem('authToken');
  };

  const fetchNotes = async () => {
    try {
      setLoading(true);
      const token = await getAuthToken();
      const response = await fetch(
        `${API_URL}/teacher/notes?classId=${classId}&subject=${filterSubject}`,
        {
          headers: {
            'Authorization': `Bearer ${token}`,
          },
        }
      );
      const data = await response.json();
      if (data.success) {
        setNotes(data.data);
      }
    } catch (error) {
      console.error('Fetch notes error:', error);
      Alert.alert('Error', 'Failed to fetch notes');
    } finally {
      setLoading(false);
    }
  };

  const fetchSubjects = async () => {
    try {
      const token = await getAuthToken();
      const response = await fetch(`${API_URL}/teacher/notes/subjects`, {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });
      const data = await response.json();
      if (data.success) {
        setSubjects(data.data);
      }
    } catch (error) {
      console.error('Fetch subjects error:', error);
    }
  };

  const pickFile = async () => {
    Alert.alert(
      'Upload File',
      'Choose an option',
      [
        {
          text: 'Take Photo',
          onPress: async () => {
            const result = await launchCamera({
              mediaType: 'photo',
              quality: 0.8,
              saveToPhotos: true,
            });
            handleImageResult(result);
          },
        },
        {
          text: 'Choose from Gallery',
          onPress: async () => {
            const result = await launchImageLibrary({
              mediaType: 'photo',
              quality: 0.8,
              selectionLimit: 1,
            });
            handleImageResult(result);
          },
        },
        {
          text: 'Cancel',
          style: 'cancel',
        },
      ]
    );
  };

  const handleImageResult = (result: any) => {
    if (result.didCancel) {
      return;
    }

    if (result.errorCode) {
      Alert.alert('Error', result.errorMessage || 'Failed to pick image');
      return;
    }

    if (result.assets && result.assets[0]) {
      const asset = result.assets[0];
      setSelectedFile({
        uri: asset.uri,
        name: asset.fileName || 'image.jpg',
        type: asset.type || 'image/jpeg',
        size: asset.fileSize || 0,
      });
      setNoteFileType('img');
    }
  };

  const uploadFile = async (file: any) => {
    const formData = new FormData();
    formData.append('file', {
      uri: file.uri,
      type: file.type,
      name: file.name,
    });

    const token = await getAuthToken();
    const response = await fetch(`${API_URL}/upload`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'multipart/form-data',
      },
      body: formData,
    });

    const data = await response.json();
    if (data.success) {
      return data.data; // { fileName, fileUrl, fileSize }
    }
    throw new Error('Upload failed');
  };

  const handleAddNote = async () => {
    if (!noteTitle.trim() || !noteSubject.trim()) {
      Alert.alert('Error', 'Please fill in title and subject');
      return;
    }

    if (!selectedFile) {
      Alert.alert('Error', 'Please select a file');
      return;
    }

    try {
      setUploading(true);
      
      // Upload file first
      const fileData = await uploadFile(selectedFile);

      // Create note
      const token = await getAuthToken();
      const response = await fetch(`${API_URL}/teacher/notes`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          title: noteTitle,
          subject: noteSubject,
          description: noteDescription,
          fileType: noteFileType,
          fileName: fileData.fileName,
          fileSize: fileData.fileSize,
          fileUrl: fileData.fileUrl,
          classId: classId === 'all' ? null : classId,
        }),
      });

      const data = await response.json();
      if (data.success) {
        Alert.alert('Success', 'Note added successfully');
        setShowAddNote(false);
        fetchNotes();
        resetForm();
      } else {
        Alert.alert('Error', data.message);
      }
    } catch (error) {
      console.error('Add note error:', error);
      Alert.alert('Error', 'Failed to add note');
    } finally {
      setUploading(false);
    }
  };

  const handleDeleteNote = async (noteId: string) => {
    Alert.alert(
      'Delete Note',
      'Are you sure you want to delete this note?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              const token = await getAuthToken();
              const response = await fetch(`${API_URL}/teacher/notes`, {
                method: 'DELETE',
                headers: {
                  'Authorization': `Bearer ${token}`,
                  'Content-Type': 'application/json',
                },
                body: JSON.stringify({ id: noteId }),
              });

              const data = await response.json();
              if (data.success) {
                Alert.alert('Success', 'Note deleted successfully');
                setShowNoteDetails(false);
                fetchNotes();
              } else {
                Alert.alert('Error', data.message);
              }
            } catch (error) {
              console.error('Delete note error:', error);
              Alert.alert('Error', 'Failed to delete note');
            }
          },
        },
      ]
    );
  };

  const handleShareNote = async (note: Note, method: 'whatsapp' | 'email') => {
    try {
      const token = await getAuthToken();
      const response = await fetch(`${API_URL}/teacher/notes/share`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          noteId: note.id,
          shareMethod: method,
        }),
      });

      const data = await response.json();
      if (data.success) {
        Alert.alert('Success', data.message);
      } else {
        Alert.alert('Error', data.message);
      }
    } catch (error) {
      console.error('Share note error:', error);
      Alert.alert('Error', 'Failed to share note');
    }
  };

  const handleDownload = async (noteId: string) => {
    try {
      const token = await getAuthToken();
      await fetch(`${API_URL}/teacher/notes/${noteId}/download`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });
      fetchNotes(); // Refresh to update download count
    } catch (error) {
      console.error('Download error:', error);
    }
  };

  const resetForm = () => {
    setNoteTitle('');
    setNoteSubject('');
    setNoteDescription('');
    setNoteFileType('pdf');
    setSelectedFile(null);
  };

  const openAddNote = () => {
    resetForm();
    setShowAddNote(true);
  };

  const openNoteDetails = (note: Note) => {
    setSelectedNote(note);
    setShowNoteDetails(true);
  };

  const getFileIcon = (type: string) => {
    switch (type) {
      case 'pdf': return 'document-text';
      case 'doc': return 'document';
      case 'ppt': return 'easel';
      case 'img': return 'image';
      case 'link': return 'link';
      default: return 'document';
    }
  };

  const getFileColor = (type: string) => {
    switch (type) {
      case 'pdf': return ['#f44336', '#e91e63'];
      case 'doc': return ['#2196f3', '#1976d2'];
      case 'ppt': return ['#ff9800', '#f57c00'];
      case 'img': return ['#4caf50', '#388e3c'];
      case 'link': return ['#9c27b0', '#7b1fa2'];
      default: return ['#607d8b', '#455a64'];
    }
  };

  const filteredNotes = filterSubject === 'All' ? notes : notes.filter(n => n.subject === filterSubject);

  const renderNote = ({ item }: { item: Note }) => (
    <TouchableOpacity
      style={[styles.noteCard, SHADOWS.medium]}
      onPress={() => openNoteDetails(item)}
      activeOpacity={0.7}
    >
      <View style={styles.noteCardContent}>
        <LinearGradient colors={getFileColor(item.fileType)} style={styles.noteIcon}>
          <Icon name={getFileIcon(item.fileType)} size={28} color={COLORS.white} />
        </LinearGradient>
        
        <View style={styles.noteInfo}>
          <Text style={styles.noteTitle} numberOfLines={1}>{item.title}</Text>
          <Text style={styles.noteSubject}>{item.subject}</Text>
          {item.description && (
            <Text style={styles.noteDescription} numberOfLines={2}>{item.description}</Text>
          )}
          
          <View style={styles.noteMetaContainer}>
            <View style={styles.noteMeta}>
              <Icon name="calendar-outline" size={12} color={COLORS.textSecondary} />
              <Text style={styles.noteMetaText}>{item.uploadDate}</Text>
            </View>
            <View style={styles.noteMeta}>
              <Icon name="download-outline" size={12} color={COLORS.textSecondary} />
              <Text style={styles.noteMetaText}>{item.downloads}</Text>
            </View>
            <View style={styles.noteMeta}>
              <Icon name="eye-outline" size={12} color={COLORS.textSecondary} />
              <Text style={styles.noteMetaText}>{item.views}</Text>
            </View>
          </View>
        </View>
      </View>

      {item.fileName && (
        <View style={styles.fileInfo}>
          <Icon name="document-attach" size={14} color={COLORS.textSecondary} />
          <Text style={styles.fileName} numberOfLines={1}>{item.fileName}</Text>
          <Text style={styles.fileSize}>{item.fileSize}</Text>
        </View>
      )}
    </TouchableOpacity>
  );

  if (loading) {
    return (
      <View style={[styles.container, styles.centerContent]}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor={COLORS.primary} />

      <LinearGradient colors={GRADIENTS.primary} style={styles.header}>
        <View style={styles.headerContent}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
            <Icon name="arrow-back" size={24} color={COLORS.white} />
          </TouchableOpacity>
          <View style={styles.headerTextContainer}>
            <Text style={styles.headerTitle}>Notes & Resources</Text>
            <Text style={styles.headerSubtitle}>{className}</Text>
          </View>
          <TouchableOpacity onPress={openAddNote} style={styles.addButton}>
            <Icon name="add" size={24} color={COLORS.white} />
          </TouchableOpacity>
        </View>
      </LinearGradient>

      <View style={styles.statsContainer}>
        <View style={[styles.statCard, SHADOWS.small]}>
          <Icon name="document-text" size={24} color="#667eea" />
          <Text style={styles.statNumber}>{notes.length}</Text>
          <Text style={styles.statLabel}>Total Notes</Text>
        </View>
        <View style={[styles.statCard, SHADOWS.small]}>
          <Icon name="download" size={24} color="#43e97b" />
          <Text style={styles.statNumber}>{notes.reduce((sum, n) => sum + n.downloads, 0)}</Text>
          <Text style={styles.statLabel}>Downloads</Text>
        </View>
        <View style={[styles.statCard, SHADOWS.small]}>
          <Icon name="eye" size={24} color="#2196f3" />
          <Text style={styles.statNumber}>{notes.reduce((sum, n) => sum + n.views, 0)}</Text>
          <Text style={styles.statLabel}>Total Views</Text>
        </View>
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filterContainer}>
        {subjects.map(subject => (
          <TouchableOpacity
            key={subject}
            style={[styles.filterChip, filterSubject === subject && styles.filterChipActive]}
            onPress={() => setFilterSubject(subject)}
          >
            <Text style={[styles.filterText, filterSubject === subject && styles.filterTextActive]}>
              {subject}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <FlatList
        data={filteredNotes}
        keyExtractor={item => item.id}
        renderItem={renderNote}
        contentContainerStyle={styles.listContainer}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Icon name="document-text-outline" size={60} color={COLORS.textSecondary} />
            <Text style={styles.emptyText}>No notes available</Text>
            <Text style={styles.emptySubtext}>Add notes to share with students</Text>
          </View>
        }
      />

      {/* Add Note Modal */}
      <Modal visible={showAddNote} transparent animationType="slide" onRequestClose={() => setShowAddNote(false)}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Add New Note</Text>
              <TouchableOpacity onPress={() => setShowAddNote(false)}>
                <Icon name="close" size={24} color={COLORS.textPrimary} />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.formContainer}>
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Title *</Text>
                <TextInput style={styles.input} placeholder="Enter note title" value={noteTitle} onChangeText={setNoteTitle} />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Subject *</Text>
                <TextInput style={styles.input} placeholder="e.g., Mathematics, Science" value={noteSubject} onChangeText={setNoteSubject} />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Description</Text>
                <TextInput
                  style={[styles.input, styles.textArea]}
                  placeholder="Enter description (optional)"
                  value={noteDescription}
                  onChangeText={setNoteDescription}
                  multiline
                  numberOfLines={3}
                />
              </View>

              <TouchableOpacity style={styles.uploadButton} onPress={pickFile}>
                <Icon name="cloud-upload-outline" size={20} color={COLORS.primary} />
                <Text style={styles.uploadButtonText}>
                  {selectedFile ? selectedFile.name : 'Choose File to Upload'}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity style={styles.submitButton} onPress={handleAddNote} disabled={uploading}>
                <LinearGradient colors={GRADIENTS.primary} style={styles.submitButtonGradient}>
                  {uploading ? (
                    <ActivityIndicator color={COLORS.white} />
                  ) : (
                    <>
                      <Icon name="checkmark-circle" size={24} color={COLORS.white} />
                      <Text style={styles.submitButtonText}>Add Note</Text>
                    </>
                  )}
                </LinearGradient>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Note Details Modal */}
      <Modal visible={showNoteDetails} transparent animationType="slide" onRequestClose={() => setShowNoteDetails(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Note Details</Text>
              <TouchableOpacity onPress={() => setShowNoteDetails(false)}>
                <Icon name="close" size={24} color={COLORS.textPrimary} />
              </TouchableOpacity>
            </View>

            {selectedNote && (
              <ScrollView style={styles.detailsContainer}>
                <View style={styles.detailsHeader}>
                  <LinearGradient colors={getFileColor(selectedNote.fileType)} style={styles.detailsIcon}>
                    <Icon name={getFileIcon(selectedNote.fileType)} size={40} color={COLORS.white} />
                  </LinearGradient>
                  <Text style={styles.detailsTitle}>{selectedNote.title}</Text>
                  <View style={styles.detailsSubjectBadge}>
                    <Text style={styles.detailsSubject}>{selectedNote.subject}</Text>
                  </View>
                </View>

                {selectedNote.description && (
                  <View style={styles.detailsSection}>
                    <Text style={styles.detailsSectionTitle}>Description</Text>
                    <Text style={styles.detailsDescription}>{selectedNote.description}</Text>
                  </View>
                )}

                <View style={styles.actionButtons}>
                  <TouchableOpacity
                    style={[styles.actionButton, { backgroundColor: '#e3f2fd' }]}
                    onPress={() => {
                      Alert.alert('Share Note', 'Choose sharing method', [
                        { text: 'Cancel', style: 'cancel' },
                        { text: 'WhatsApp', onPress: () => handleShareNote(selectedNote, 'whatsapp') },
                        { text: 'Email', onPress: () => handleShareNote(selectedNote, 'email') },
                      ]);
                    }}
                  >
                    <Icon name="share-social" size={20} color="#2196f3" />
                    <Text style={[styles.actionButtonText, { color: '#2196f3' }]}>Share</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[styles.actionButton, { backgroundColor: '#ffebee' }]}
                    onPress={() => handleDeleteNote(selectedNote.id)}
                  >
                    <Icon name="trash" size={20} color="#f44336" />
                    <Text style={[styles.actionButtonText, { color: '#f44336' }]}>Delete</Text>
                  </TouchableOpacity>
                </View>
              </ScrollView>
            )}
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  centerContent: { justifyContent: 'center', alignItems: 'center' },
  header: { paddingTop: 50, paddingBottom: 20, paddingHorizontal: SIZES.lg },
  headerContent: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  backButton: { padding: SIZES.xs },
  headerTextContainer: { flex: 1, marginLeft: SIZES.md },
  headerTitle: { fontSize: 22, fontWeight: 'bold', color: COLORS.white },
  headerSubtitle: { fontSize: 14, color: COLORS.white, opacity: 0.9, marginTop: 2 },
  addButton: { padding: SIZES.sm, backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: 12 },
  statsContainer: { flexDirection: 'row', paddingHorizontal: SIZES.lg, marginTop: -10, marginBottom: SIZES.md, gap: SIZES.sm },
  statCard: { flex: 1, backgroundColor: COLORS.white, padding: SIZES.md, borderRadius: SIZES.radiusMd, alignItems: 'center' },
  statNumber: { fontSize: 20, fontWeight: 'bold', color: COLORS.textPrimary, marginTop: SIZES.xs },
  statLabel: { fontSize: 11, color: COLORS.textSecondary, marginTop: 4, textAlign: 'center' },
  filterContainer: { paddingHorizontal: SIZES.lg, marginBottom: SIZES.md, maxHeight: 45 },
  filterChip: { paddingHorizontal: SIZES.md, paddingVertical: SIZES.sm, borderRadius: 20, backgroundColor: COLORS.gray50, marginRight: SIZES.sm, maxHeight: 40 },
  filterChipActive: { backgroundColor: COLORS.primary },
  filterText: { fontSize: 14, color: COLORS.textSecondary, fontWeight: '500' },
  filterTextActive: { color: COLORS.white, fontWeight: '600' },
  listContainer: { paddingHorizontal: SIZES.lg, paddingBottom: SIZES.xl },
  noteCard: { backgroundColor: COLORS.white, borderRadius: SIZES.radiusLg, padding: SIZES.md, marginBottom: SIZES.md },
  noteCardContent: { flexDirection: 'row', marginBottom: SIZES.sm },
  noteIcon: { width: 60, height: 60, borderRadius: 12, alignItems: 'center', justifyContent: 'center', marginRight: SIZES.md },
  noteInfo: { flex: 1 },
  noteTitle: { fontSize: 16, fontWeight: '600', color: COLORS.textPrimary, marginBottom: 4 },
  noteSubject: { fontSize: 13, color: COLORS.primary, fontWeight: '500', marginBottom: 4 },
  noteDescription: { fontSize: 13, color: COLORS.textSecondary, marginBottom: 6 },
  noteMetaContainer: { flexDirection: 'row', gap: SIZES.md },
  noteMeta: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  noteMetaText: { fontSize: 12, color: COLORS.textSecondary },
  fileInfo: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.gray50, padding: SIZES.sm, borderRadius: SIZES.radiusSm, gap: 6 },
  fileName: { flex: 1, fontSize: 12, color: COLORS.textPrimary },
  fileSize: { fontSize: 11, color: COLORS.textSecondary },
  emptyContainer: { alignItems: 'center', justifyContent: 'center', paddingVertical: SIZES.xl * 2 },
  emptyText: { fontSize: 18, fontWeight: '600', color: COLORS.textPrimary, marginTop: SIZES.md },
  emptySubtext: { fontSize: 14, color: COLORS.textSecondary, marginTop: SIZES.xs },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modalContent: { backgroundColor: COLORS.white, borderTopLeftRadius: 30, borderTopRightRadius: 30, paddingTop: SIZES.lg, maxHeight: '85%' },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: SIZES.lg, marginBottom: SIZES.lg },
  modalTitle: { fontSize: 20, fontWeight: 'bold', color: COLORS.textPrimary },
  formContainer: { paddingHorizontal: SIZES.lg },
  inputGroup: { marginBottom: SIZES.md },
  inputLabel: { fontSize: 14, fontWeight: '600', color: COLORS.textPrimary, marginBottom: SIZES.xs },
  input: { backgroundColor: COLORS.gray50, borderRadius: SIZES.radiusMd, paddingHorizontal: SIZES.md, paddingVertical: SIZES.sm, fontSize: 16, borderWidth: 1, borderColor: COLORS.gray100 },
  textArea: { height: 80, textAlignVertical: 'top' },
  uploadButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: COLORS.gray50, paddingVertical: SIZES.md, borderRadius: SIZES.radiusMd, gap: SIZES.sm, marginBottom: SIZES.lg, borderWidth: 1, borderColor: COLORS.gray100, borderStyle: 'dashed' },
  uploadButtonText: { fontSize: 15, fontWeight: '600', color: COLORS.primary },
  submitButton: { marginBottom: SIZES.lg },
  submitButtonGradient: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: SIZES.md, borderRadius: SIZES.radiusLg, gap: SIZES.sm },
  submitButtonText: { color: COLORS.white, fontSize: 16, fontWeight: 'bold' },
  detailsContainer: { paddingHorizontal: SIZES.lg },
  detailsHeader: { alignItems: 'center', paddingVertical: SIZES.lg },
  detailsIcon: { width: 80, height: 80, borderRadius: 16, alignItems: 'center', justifyContent: 'center', marginBottom: SIZES.md },
  detailsTitle: { fontSize: 20, fontWeight: 'bold', color: COLORS.textPrimary, textAlign: 'center', marginBottom: SIZES.sm },
  detailsSubjectBadge: { backgroundColor: COLORS.primaryLight, paddingHorizontal: SIZES.md, paddingVertical: 6, borderRadius: 16 },
  detailsSubject: { fontSize: 14, fontWeight: '600', color: COLORS.primary },
  detailsSection: { marginBottom: SIZES.lg },
  detailsSectionTitle: { fontSize: 16, fontWeight: '600', color: COLORS.textPrimary, marginBottom: SIZES.md },
  detailsDescription: { fontSize: 14, color: COLORS.textSecondary, lineHeight: 20 },
  actionButtons: { flexDirection: 'row', gap: SIZES.md, marginBottom: SIZES.xl },
  actionButton: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: SIZES.md, borderRadius: SIZES.radiusMd, gap: SIZES.xs },
  actionButtonText: { fontSize: 15, fontWeight: '600' },
});

export default NotesScreen;