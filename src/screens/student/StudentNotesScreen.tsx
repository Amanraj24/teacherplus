// src/screens/student/StudentNotesScreen.tsx
// ==============================================

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  StatusBar,
  Alert,
  RefreshControl,
  ActivityIndicator,
  Linking,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import Icon from 'react-native-vector-icons/Ionicons';
import { StackNavigationProp } from '@react-navigation/stack';
import { RouteProp } from '@react-navigation/native';
import { RootStackParamList } from '../../types';
import { COLORS, SIZES, GRADIENTS, SHADOWS } from '../../utils/colors';
import ApiService, { StudentNote } from '../../services/api';

type StudentNotesNavigationProp = StackNavigationProp<RootStackParamList, 'StudentNotes'>;
type StudentNotesRouteProp = RouteProp<RootStackParamList, 'StudentNotes'>;

interface Props {
  navigation: StudentNotesNavigationProp;
  route: StudentNotesRouteProp;
}

const StudentNotesScreen: React.FC<Props> = ({ navigation, route }) => {
  const { classId, className } = route.params;
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [notes, setNotes] = useState<StudentNote[]>([]);
  const [filteredNotes, setFilteredNotes] = useState<StudentNote[]>([]);
  const [selectedSubject, setSelectedSubject] = useState<string>('all');
  const [subjects, setSubjects] = useState<string[]>([]);

  useEffect(() => {
    loadNotes();
  }, []);

  useEffect(() => {
    if (selectedSubject === 'all') {
      setFilteredNotes(notes);
    } else {
      setFilteredNotes(notes.filter(note => note.subject === selectedSubject));
    }
  }, [selectedSubject, notes]);

  const loadNotes = async () => {
    try {
      setLoading(true);
      const data = await ApiService.getStudentNotes(classId);
      setNotes(data);
      
      // Extract unique subjects
      const uniqueSubjects = Array.from(new Set(data.map(note => note.subject)));
      setSubjects(uniqueSubjects);
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Failed to load notes');
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = React.useCallback(() => {
    setRefreshing(true);
    loadNotes().finally(() => setRefreshing(false));
  }, []);

  const getFileTypeIcon = (fileType: string) => {
    switch (fileType) {
      case 'pdf':
        return 'document-text';
      case 'doc':
        return 'document';
      case 'ppt':
        return 'easel';
      case 'img':
        return 'image';
      case 'link':
        return 'link';
      default:
        return 'document';
    }
  };

  const getFileTypeColor = (fileType: string) => {
    switch (fileType) {
      case 'pdf':
        return ['#f44336', '#e91e63'];
      case 'doc':
        return ['#2196f3', '#1976d2'];
      case 'ppt':
        return ['#ff9800', '#f57c00'];
      case 'img':
        return ['#9c27b0', '#7b1fa2'];
      case 'link':
        return ['#00bcd4', '#0097a7'];
      default:
        return ['#667eea', '#764ba2'];
    }
  };

  const handleNotePress = (note: StudentNote) => {
    if (note.fileUrl) {
      Alert.alert(
        note.title,
        'Open this file?',
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Open',
            onPress: () => {
              Linking.openURL(note.fileUrl).catch(() => {
                Alert.alert('Error', 'Could not open file');
              });
            },
          },
        ]
      );
    } else {
      Alert.alert('No File', 'This note does not have an attached file');
    }
  };

  if (loading && !refreshing) {
    return (
      <View style={[styles.container, styles.centerContent]}>
        <ActivityIndicator size="large" color={COLORS.primary} />
        <Text style={styles.loadingText}>Loading notes...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor={COLORS.primary} />

      {/* Header */}
      <LinearGradient colors={GRADIENTS.primary} style={styles.header}>
        <View style={styles.headerContent}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
            <Icon name="arrow-back" size={24} color={COLORS.white} />
          </TouchableOpacity>
          <View style={styles.headerTextContainer}>
            <Text style={styles.headerTitle}>Notes</Text>
            <Text style={styles.headerSubtitle}>{className}</Text>
          </View>
          <View style={{ width: 40 }} />
        </View>
      </LinearGradient>

      <ScrollView
        style={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {/* Subject Filter */}
        {subjects.length > 0 && (
          <View style={styles.filterContainer}>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              <TouchableOpacity
                style={[
                  styles.filterButton,
                  selectedSubject === 'all' && styles.filterButtonActive,
                ]}
                onPress={() => setSelectedSubject('all')}
              >
                <Text
                  style={[
                    styles.filterButtonText,
                    selectedSubject === 'all' && styles.filterButtonTextActive,
                  ]}
                >
                  All Subjects
                </Text>
              </TouchableOpacity>
              {subjects.map((subject) => (
                <TouchableOpacity
                  key={subject}
                  style={[
                    styles.filterButton,
                    selectedSubject === subject && styles.filterButtonActive,
                  ]}
                  onPress={() => setSelectedSubject(subject)}
                >
                  <Text
                    style={[
                      styles.filterButtonText,
                      selectedSubject === subject && styles.filterButtonTextActive,
                    ]}
                  >
                    {subject}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        )}

        {/* Notes List */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>
            Study Materials ({filteredNotes.length})
          </Text>

          {filteredNotes.length > 0 ? (
            filteredNotes.map((note) => (
              <TouchableOpacity
                key={note.id}
                style={[styles.noteCard, SHADOWS.small]}
                activeOpacity={0.7}
                onPress={() => handleNotePress(note)}
              >
                <View style={styles.noteHeader}>
                  <LinearGradient
                    colors={getFileTypeColor(note.fileType)}
                    style={styles.noteIcon}
                  >
                    <Icon
                      name={getFileTypeIcon(note.fileType)}
                      size={24}
                      color={COLORS.white}
                    />
                  </LinearGradient>
                  <View style={styles.noteHeaderText}>
                    <Text style={styles.noteTitle}>{note.title}</Text>
                    <View style={styles.noteMetaRow}>
                      <View style={styles.subjectBadge}>
                        <Text style={styles.subjectBadgeText}>{note.subject}</Text>
                      </View>
                      <Text style={styles.noteDate}>{note.uploadDate}</Text>
                    </View>
                  </View>
                </View>

                {note.description && (
                  <Text style={styles.noteDescription} numberOfLines={2}>
                    {note.description}
                  </Text>
                )}

                <View style={styles.noteFooter}>
                  <View style={styles.noteStats}>
                    <View style={styles.noteStat}>
                      <Icon name="eye" size={14} color={COLORS.textSecondary} />
                      <Text style={styles.noteStatText}>{note.views} views</Text>
                    </View>
                    <View style={styles.noteStat}>
                      <Icon name="download" size={14} color={COLORS.textSecondary} />
                      <Text style={styles.noteStatText}>
                        {note.downloads} downloads
                      </Text>
                    </View>
                  </View>

                  {note.fileSize && (
                    <View style={styles.fileSizeBadge}>
                      <Icon name="document" size={12} color={COLORS.textSecondary} />
                      <Text style={styles.fileSizeText}>{note.fileSize}</Text>
                    </View>
                  )}
                </View>

                <View style={styles.uploadedBy}>
                  <Icon name="person" size={14} color={COLORS.textSecondary} />
                  <Text style={styles.uploadedByText}>
                    Uploaded by {note.uploadedBy}
                  </Text>
                </View>
              </TouchableOpacity>
            ))
          ) : (
            <View style={styles.emptyContainer}>
              <Icon name="document-text-outline" size={64} color={COLORS.textSecondary} />
              <Text style={styles.emptyTitle}>No Notes Found</Text>
              <Text style={styles.emptySubtitle}>
                {selectedSubject === 'all'
                  ? 'No study materials available yet'
                  : `No notes found for ${selectedSubject}`}
              </Text>
            </View>
          )}
        </View>

        <View style={{ height: SIZES.xl }} />
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  centerContent: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 16,
    color: COLORS.textSecondary,
    marginTop: SIZES.md,
  },
  header: {
    paddingTop: 50,
    paddingBottom: 20,
    paddingHorizontal: SIZES.lg,
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  backButton: {
    padding: SIZES.xs,
  },
  headerTextContainer: {
    flex: 1,
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: COLORS.white,
  },
  headerSubtitle: {
    fontSize: 14,
    color: COLORS.white,
    opacity: 0.9,
    marginTop: 2,
  },
  content: {
    flex: 1,
    paddingHorizontal: SIZES.lg,
  },
  filterContainer: {
    marginTop: SIZES.lg,
    marginBottom: SIZES.md,
  },
  filterButton: {
    paddingHorizontal: SIZES.lg,
    paddingVertical: SIZES.sm,
    backgroundColor: COLORS.white,
    borderRadius: 20,
    marginRight: SIZES.sm,
    borderWidth: 1,
    borderColor: COLORS.gray100,
  },
  filterButtonActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  filterButtonText: {
    fontSize: 14,
    fontWeight: '500',
    color: COLORS.textPrimary,
  },
  filterButtonTextActive: {
    color: COLORS.white,
  },
  section: {
    marginTop: SIZES.lg,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: COLORS.textPrimary,
    marginBottom: SIZES.md,
  },
  noteCard: {
    backgroundColor: COLORS.white,
    borderRadius: SIZES.radiusLg,
    padding: SIZES.lg,
    marginBottom: SIZES.md,
  },
  noteHeader: {
    flexDirection: 'row',
    marginBottom: SIZES.sm,
  },
  noteIcon: {
    width: 56,
    height: 56,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: SIZES.md,
  },
  noteHeaderText: {
    flex: 1,
    justifyContent: 'center',
  },
  noteTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.textPrimary,
    marginBottom: SIZES.xs,
  },
  noteMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  subjectBadge: {
    backgroundColor: '#e3f2fd',
    paddingHorizontal: SIZES.sm,
    paddingVertical: 2,
    borderRadius: 12,
    marginRight: SIZES.sm,
  },
  subjectBadgeText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#1976d2',
  },
  noteDate: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  noteDescription: {
    fontSize: 14,
    color: COLORS.textSecondary,
    lineHeight: 20,
    marginBottom: SIZES.sm,
  },
  noteFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: SIZES.sm,
    borderTopWidth: 1,
    borderTopColor: COLORS.gray100,
    marginBottom: SIZES.xs,
  },
  noteStats: {
    flexDirection: 'row',
    gap: SIZES.md,
  },
  noteStat: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  noteStatText: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginLeft: 4,
  },
  fileSizeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.gray50,
    paddingHorizontal: SIZES.sm,
    paddingVertical: 4,
    borderRadius: 12,
  },
  fileSizeText: {
    fontSize: 11,
    color: COLORS.textSecondary,
    marginLeft: 4,
  },
  uploadedBy: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: SIZES.xs,
  },
  uploadedByText: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginLeft: 4,
    fontStyle: 'italic',
  },
  emptyContainer: {
    alignItems: 'center',
    paddingVertical: SIZES.xxl,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: COLORS.textPrimary,
    marginTop: SIZES.md,
  },
  emptySubtitle: {
    fontSize: 14,
    color: COLORS.textSecondary,
    marginTop: SIZES.xs,
    textAlign: 'center',
  },
});

export default StudentNotesScreen;