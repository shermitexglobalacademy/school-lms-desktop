import React, { useEffect, useState, useRef } from "react";
import {
  getFirestore,
  doc,
  setDoc,
  addDoc,
  deleteDoc,
  collection,
  onSnapshot,
  query,
  orderBy,
  getDocs,
} from "firebase/firestore";
import { getAuth } from "firebase/auth";
import "../dashboardCSS/Chat.css";

const Chat = () => {
  const auth = getAuth();
  const db = getFirestore();
  const currentUser = auth.currentUser.uid;

  const [users, setUsers] = useState([]);        // 👈 all users list
  const [selectedUser, setSelectedUser] = useState(null); 
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState("");

  const messagesEndRef = useRef(null);

  // Load all users
  useEffect(() => {
    const fetchUsers = async () => {
      const snapshot = await getDocs(collection(db, "users"));
      const allUsers = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      // Exclude self
      setUsers(allUsers.filter(u => u.id !== currentUser));
    };
    fetchUsers();
  }, [db, currentUser]);

  // Load messages for selected user
  useEffect(() => {
    if (!selectedUser) return;

    const chatId =
      currentUser < selectedUser.id
        ? `chat_${currentUser}_${selectedUser.id}`
        : `chat_${selectedUser.id}_${currentUser}`;

    const q = query(
      collection(db, "chats", chatId, "messages"),
      orderBy("timestamp", "asc")
    );
    const unsub = onSnapshot(q, (snapshot) => {
      setMessages(snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() })));
    });
    return () => unsub();
  }, [selectedUser, db, currentUser]);

  // Auto scroll down
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const sendMessage = async () => {
    if (!text.trim() || !selectedUser) return;

    const chatId =
      currentUser < selectedUser.id
        ? `chat_${currentUser}_${selectedUser.id}`
        : `chat_${selectedUser.id}_${currentUser}`;

    const newMsg = {
      senderId: currentUser,
      text,
      timestamp: new Date(),
      readBy: [currentUser],
    };

    // Optimistically update local state so message appears instantly
    setMessages(prev => [...prev, newMsg]);
    setText("");

    // Ensure chat doc exists
    await setDoc(
      doc(db, "chats", chatId),
      {
        participants: [currentUser, selectedUser.id],
        lastMessage: newMsg.text,
        lastMessageTime: new Date(),
        lastMessageSender: currentUser,
      },
      { merge: true }
    );

    // Save message to Firestore
    await addDoc(collection(db, "chats", chatId, "messages"), newMsg);
  };

  const deleteMessage = async (msgId) => {
    if (!selectedUser) return;

    const chatId =
      currentUser < selectedUser.id
        ? `chat_${currentUser}_${selectedUser.id}`
        : `chat_${selectedUser.id}_${currentUser}`;

    await deleteDoc(doc(db, "chats", chatId, "messages", msgId));
  };

  return (
    <div className="chat-container">
      {/* Left: Users list */}
      <div className="chat-users-panel">
        <h3>All Users</h3>
        {users.map((u) => (
          <div
            key={u.id}
            className={`chat-user ${selectedUser?.id === u.id ? "active" : ""}`}
            onClick={() => setSelectedUser(u)}
          >
            <strong>{u.displayName || u.name || "Unnamed"}</strong>
            <span className="chat-role">{u.role}</span>
          </div>
        ))}
      </div>

      {/* Right: Chat messages */}
      <div className="chat-messages-panel">
        {selectedUser ? (
          <>
            <div className="chat-header">
              Chat with {selectedUser.displayName || selectedUser.name}
            </div>
            <div className="chat-body">
              {messages.length === 0 ? (
                <p className="no-messages">Type a message to start a chat</p>
              ) : (
                messages.map((msg) => (
                  <div
                    key={msg.id || msg.timestamp} // temp key if optimistic
                    className={`chat-bubble ${msg.senderId === currentUser ? "self" : "other"}`}
                  >
                    <div className="chat-text">{msg.text}</div>
                    <div className="chat-time">
                      {new Date(msg.timestamp?.toDate?.() || msg.timestamp).toLocaleTimeString()}
                    </div>
                    {msg.senderId === currentUser && msg.id && (
                      <button className="delete-btn" onClick={() => deleteMessage(msg.id)}>🗑</button>
                    )}
                  </div>
                ))
              )}
              <div ref={messagesEndRef}></div>
            </div>

            <div className="chat-input-area">
              <input
                type="text"
                placeholder="Type a message..."
                className="chat-input"
                value={text}
                onChange={(e) => setText(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && sendMessage()}
              />
              <button className="chat-send-btn" onClick={sendMessage}>
                Send
              </button>
            </div>
          </>
        ) : (
          <div className="no-user-selected">
            <p>Select a user to start chatting</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default Chat;
