// services/messageService.js

import {
  addDoc,
  collection,
  doc,
  getDoc,
  serverTimestamp,
  updateDoc
} from "firebase/firestore";

import { db } from "../config/firebase";

/**
 * SEND MESSAGE (User or Consultant)
 * Ensures lastMessageAt exists so chat appears in lists correctly.
 */
export const sendMessage = async (roomId, senderId, senderType, text) => {
  if (!roomId) throw new Error("sendMessage: roomId missing");
  if (!senderId) throw new Error("sendMessage: senderId missing");
  if (!senderType) throw new Error("sendMessage: senderType missing");
  if (!text || !text.trim()) return null;

  // ⭐ ENFORCE VALID TYPES (THIS FIXES YOUR ALIGNMENT PROBLEM)
  senderType = senderType.trim().toLowerCase();
  if (senderType !== "user" && senderType !== "consultant") {
    throw new Error("Invalid senderType: must be 'user' or 'consultant'");
  }

  // 1. Get chatRoom (needed for Firestore rules)
  const roomRef = doc(db, "chatRooms", roomId);
  const snap = await getDoc(roomRef);

  if (!snap.exists()) {
    throw new Error("Chat room does not exist.");
  }

  const room = snap.data();
  const userId = room.userId;
  const consultantId = room.consultantId;

  if (!userId || !consultantId) {
    throw new Error("chatRooms document missing userId or consultantId");
  }

  // 2. Add message
  const msgRef = collection(db, "chatRooms", roomId, "messages");

  const messageData = {
    text: text.trim(),
    senderId,
    senderType,   // ⭐ now ALWAYS correct
    createdAt: serverTimestamp(),

    // Required by your Firestore rules
    userId,
    consultantId,
  };

  const messageDoc = await addDoc(msgRef, messageData);

  // 3. Update chatRoom metadata
  await updateDoc(roomRef, {
    lastMessage: text.trim(),
    lastSenderId: senderId,
    lastSenderType: senderType, // ⭐ also add consistency
    lastMessageAt: serverTimestamp(),  

    unreadForUser: senderType === "consultant",
    unreadForConsultant: senderType === "user",
  });

  return messageDoc.id;
};
