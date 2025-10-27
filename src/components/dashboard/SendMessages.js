import React, { useEffect, useState } from "react";
import { getFirestore, collection, getDocs } from "firebase/firestore";
import { getAuth } from "firebase/auth";
import "../dashboardCSS/Chat.css";

const SendMessages = () => {
  const [users, setUsers] = useState([]);
  const auth = getAuth();
  const db = getFirestore();

  useEffect(() => {
    const fetchUsers = async () => {
      const snap = await getDocs(collection(db, "users"));
      setUsers(snap.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    };
    fetchUsers();
  }, [db]);

  return (
    <div className="send-messages-page">
      <h2>Select User to Chat</h2>
      <div className="users-list">
        {users
          .filter(u => u.id !== auth.currentUser.uid) // exclude self
          .map(user => (
            <div
              key={user.id}
              className="user-item"
              onClick={() => window.location.href = `/chat/${user.id}`}
            >
              <div className="user-name">{user.name}</div>
              <div className="user-role">{user.role}</div>
            </div>
          ))}
      </div>
    </div>
  );
};

export default SendMessages;
