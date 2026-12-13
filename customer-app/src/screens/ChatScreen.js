import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, FlatList, KeyboardAvoidingView, Platform, StyleSheet, Text, TextInput, TouchableOpacity, View, StatusBar } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import api from '../config/api';
import { wp, hp, rfs, getStatusBarHeight, getBottomSpace, spacing } from '../utils/responsive';

export default function ChatScreen({ navigation }) {
  const [loading, setLoading] = useState(true);
  const [threadId, setThreadId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const flatListRef = useRef(null);

  const handleBack = () => {
    if (navigation.canGoBack()) {
      navigation.goBack();
    } else {
      navigation.replace('MainTabs', { screen: 'Home' });
    }
  };

  useEffect(() => {
    const init = async () => {
      try {
        const res = await api.get('/chats/customer/thread');
        const thread = res?.data?.data?.thread;
        if (thread?._id) {
          setThreadId(thread._id);
        }
      } catch (e) {
        console.log('Customer chat thread fetch error:', e?.response?.data || e?.message || e);
      } finally {
        setLoading(false);
      }
    };

    init();
  }, []);

  useEffect(() => {
    if (!threadId) return undefined;

    const fetchMessages = async () => {
      try {
        const res = await api.get(`/chats/${threadId}/messages`);
        setMessages(res?.data?.data?.messages || []);
      } catch (e) {
        console.log('Customer chat messages error:', e?.response?.data || e?.message || e);
      }
    };

    fetchMessages();
    const interval = setInterval(fetchMessages, 3000);
    return () => clearInterval(interval);
  }, [threadId]);

  const sendMessage = async () => {
    const trimmed = text.trim();
    if (!trimmed) return;

    setText('');

    try {
      const res = await api.post('/chats/customer/send', {
        message: trimmed,
        type: 'message',
      });

      const newThread = res?.data?.data?.thread;
      if (!threadId && newThread?._id) {
        setThreadId(newThread._id);
      } else if (threadId) {
        const messagesRes = await api.get(`/chats/${threadId}/messages`);
        setMessages(messagesRes?.data?.data?.messages || []);
      }
    } catch (e) {
      console.log('Customer send message error:', e?.response?.data || e?.message || e);
      setText(trimmed);
    }
  };

  const renderItem = ({ item }) => {
    const isMine = item.senderRole === 'customer';

    return (
      <View style={[styles.bubbleRow, isMine ? styles.bubbleRowMine : styles.bubbleRowOther]}>
        <View style={[styles.bubble, isMine ? styles.bubbleMine : styles.bubbleOther]}>
          <Text style={[styles.bubbleText, isMine ? styles.bubbleTextMine : styles.bubbleTextOther]}>
            {item.message}
          </Text>
        </View>
      </View>
    );
  };

  if (loading) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator size="large" color="#1453b4" />
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={0}
    >
      <StatusBar translucent backgroundColor="transparent" barStyle="light-content" />
      <View style={styles.header}>
        <View style={styles.headerBar}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={handleBack}
          >
            <Ionicons name="arrow-back" size={24} color="#fff" />
          </TouchableOpacity>
          <View style={styles.headerTextContainer}>
            <Text style={styles.headerTitle}>Chat Support</Text>
            <Text style={styles.headerSubtitle}>Message admin for help</Text>
          </View>
          <View style={styles.headerSpacer} />
        </View>
      </View>

      <FlatList
        ref={flatListRef}
        data={messages}
        keyExtractor={(item, index) =>
          `${item.id || item._id || 'message'}-${index}`
        }
        renderItem={renderItem}
        contentContainerStyle={styles.listContent}
        onContentSizeChange={() => flatListRef.current?.scrollToEnd({ animated: true })}
        onLayout={() => flatListRef.current?.scrollToEnd({ animated: true })}
      />

      <View style={styles.composer}>
        <TextInput
          value={text}
          onChangeText={setText}
          placeholder="Type your message..."
          style={styles.input}
          placeholderTextColor="#94a3b8"
          multiline
          maxLength={500}
        />
        <TouchableOpacity style={styles.sendButton} onPress={sendMessage} activeOpacity={0.9}>
          <Ionicons name="send" size={18} color="#fff" />
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#EFF6FF' },
  loading: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#EFF6FF' },
  header: { 
    paddingTop: getStatusBarHeight() + spacing.md,
    paddingHorizontal: spacing.lg, 
    paddingBottom: spacing.md, 
    backgroundColor: '#1453b4',
    shadowColor: '#1453b4',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
  },
  headerBar: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  backButton: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTextContainer: {
    flex: 1,
    alignItems: 'center',
  },
  headerSpacer: { width: 40 },
  headerTitle: { fontSize: rfs(20), fontWeight: '800', color: '#FFFFFF' },
  headerSubtitle: { marginTop: spacing.xs, fontSize: rfs(13), color: '#DBEAFE', fontWeight: '500' },
  listContent: { padding: spacing.md, paddingBottom: spacing.md },
  bubbleRow: { marginBottom: spacing.md, flexDirection: 'row' },
  bubbleRowMine: { justifyContent: 'flex-end' },
  bubbleRowOther: { justifyContent: 'flex-start' },
  bubble: { 
    maxWidth: '80%', 
    paddingVertical: spacing.md, 
    paddingHorizontal: spacing.md, 
    borderRadius: wp(4),
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  bubbleMine: { 
    backgroundColor: '#1453b4', 
    borderTopRightRadius: wp(1),
    shadowColor: '#1453b4',
    shadowOpacity: 0.3,
  },
  bubbleOther: { 
    backgroundColor: '#FFFFFF', 
    borderTopLeftRadius: wp(1),
    shadowColor: '#000',
    shadowOpacity: 0.08,
  },
  bubbleText: { fontSize: rfs(14), lineHeight: rfs(20), fontWeight: '500' },
  bubbleTextMine: { color: '#FFFFFF' },
  bubbleTextOther: { color: '#1F2937' },
  composer: { 
    flexDirection: 'row', 
    alignItems: 'flex-end', 
    paddingHorizontal: spacing.md, 
    paddingTop: spacing.md, 
    paddingBottom: spacing.sm + getBottomSpace(),
    backgroundColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 8,
  },
  input: { 
    flex: 1, 
    minHeight: hp(5.5), 
    maxHeight: hp(15), 
    backgroundColor: '#EFF6FF', 
    borderRadius: wp(5), 
    paddingHorizontal: spacing.md, 
    paddingVertical: spacing.sm, 
    fontSize: rfs(14), 
    color: '#1F2937',
    borderWidth: 1,
    borderColor: '#DBEAFE',
  },
  sendButton: { 
    marginLeft: spacing.md, 
    width: wp(12), 
    height: wp(12), 
    borderRadius: wp(6), 
    backgroundColor: '#1453b4', 
    alignItems: 'center', 
    justifyContent: 'center',
    shadowColor: '#1453b4',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
});
