// src/screens/auth/LoginScreen.tsx
// ==============================================

import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Alert,
  TouchableOpacity,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import { StackNavigationProp } from '@react-navigation/stack';
import { RootStackParamList } from '../../types';
import Button from '../../components/Button';
import Input from '../../components/Input';
import { COLORS, SIZES, GRADIENTS } from '../../utils/colors';
import ApiService from '../../services/api';

type LoginScreenNavigationProp = StackNavigationProp<RootStackParamList, 'Login'>;

interface Props {
  navigation: LoginScreenNavigationProp;
}

const LoginScreen: React.FC<Props> = ({ navigation }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [userType, setUserType] = useState<'student' | 'teacher'>('student');
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    if (!email || !password) {
      Alert.alert('Error', 'Please fill all fields');
      return;
    }

    setLoading(true);
    try {
      const response = await ApiService.login(email, password, userType);
      if (response.success) {
        const screen = userType === 'teacher' ? 'TeacherDashboard' : 'StudentDashboard';
        navigation.replace(screen);
      }
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <LinearGradient colors={GRADIENTS.primary} style={styles.gradient}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.container}
      >
        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          <View style={styles.header}>
            <Text style={styles.title}>Welcome Back! 👋</Text>
            <Text style={styles.subtitle}>Sign in to continue</Text>
          </View>

          <View style={styles.card}>
            <View style={styles.typeContainer}>
              <TouchableOpacity
                style={[styles.typeButton, userType === 'student' && styles.activeType]}
                onPress={() => setUserType('student')}
              >
                <Text style={[styles.typeText, userType === 'student' && styles.activeTypeText]}>
                  Student
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.typeButton, userType === 'teacher' && styles.activeType]}
                onPress={() => setUserType('teacher')}
              >
                <Text style={[styles.typeText, userType === 'teacher' && styles.activeTypeText]}>
                  Teacher
                </Text>
              </TouchableOpacity>
            </View>

            <Input
              label="Email"
              placeholder="Enter your email"
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              icon="mail-outline"
            />

            <Input
              label="Password"
              placeholder="Enter your password"
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              icon="lock-closed-outline"
            />

            <Button
              title="Sign In"
              onPress={handleLogin}
              loading={loading}
              gradient
              style={styles.loginButton}
            />

            <TouchableOpacity onPress={() => navigation.navigate('Register')}>
              <Text style={styles.linkText}>
                Don't have an account? <Text style={styles.linkTextBold}>Sign Up</Text>
              </Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </LinearGradient>
  );
};

const styles = StyleSheet.create({
  gradient: { flex: 1 },
  container: { flex: 1 },
  scrollContent: { flexGrow: 1, justifyContent: 'center', padding: SIZES.lg },
  header: { marginBottom: SIZES.xxl, alignItems: 'center' },
  title: { fontSize: SIZES.h2, fontWeight: 'bold', color: COLORS.white, marginBottom: SIZES.xs },
  subtitle: { fontSize: SIZES.body, color: COLORS.white, opacity: 0.9 },
  card: { backgroundColor: COLORS.white, borderRadius: SIZES.radiusXl, padding: SIZES.xl },
  typeContainer: { flexDirection: 'row', marginBottom: SIZES.lg, gap: SIZES.sm },
  typeButton: { flex: 1, padding: SIZES.md, backgroundColor: COLORS.gray100, borderRadius: SIZES.radiusMd, alignItems: 'center' },
  activeType: { backgroundColor: COLORS.primary },
  typeText: { fontWeight: '600', color: COLORS.textPrimary },
  activeTypeText: { color: COLORS.white },
  loginButton: { marginTop: SIZES.md },
  linkText: { textAlign: 'center', marginTop: SIZES.lg, color: COLORS.textSecondary },
  linkTextBold: { color: COLORS.primary, fontWeight: '700' },
});

export default LoginScreen;
