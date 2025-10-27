import React, { useEffect, useState } from "react";
import {
  getFirestore,
  collection,
  getDocs,
  doc,
  getDoc,
  deleteDoc,
} from "firebase/firestore";
import Swal from "sweetalert2";
import "../dashboardCSS/AddUsers.css";

const ViewUsers = () => {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);

  const db = getFirestore();

  useEffect(() => {
    const fetchUsers = async () => {
      try {
        const usersCollection = await getDocs(collection(db, "users"));
        const userData = [];

        for (const userDoc of usersCollection.docs) {
          const user = userDoc.data();

          // Get username from `usernames` collection
          let username = "";
          const usernameSnap = await getDocs(collection(db, "usernames"));
          usernameSnap.forEach((docSnap) => {
            if (docSnap.data().email === user.email) {
              username = docSnap.id; // doc ID is the username
            }
          });

          userData.push({
            id: userDoc.id,
            name: user.name,
            email: user.email,
            role: user.role,
            username: username,
          });
        }

        setUsers(userData);
      } catch (error) {
        console.error("Error fetching users:", error.message);
        Swal.fire({
          icon: "error",
          title: "Failed to load users",
          text: error.message,
        });
      } finally {
        setLoading(false);
      }
    };

    fetchUsers();
  }, [db]);

  // 🔴 Delete User
  const handleDeleteUser = async (user) => {
    const confirmResult = await Swal.fire({
      title: "Are you sure?",
      text: `Delete user: ${user.name}?`,
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Yes, Delete",
      cancelButtonText: "No, Cancel",
    });

    if (!confirmResult.isConfirmed) return;

    const { value: reason } = await Swal.fire({
      title: "Reason for Deletion",
      input: "text",
      inputPlaceholder: "Enter reason for deletion",
      inputValidator: (value) => {
        if (!value) return "Reason is required!";
      },
      showCancelButton: true,
    });

    if (!reason) return;

    const { value: password } = await Swal.fire({
      title: "Enter Password to Confirm",
      input: "password",
      inputPlaceholder: "Enter your password",
      inputAttributes: { autocapitalize: "off" },
      showCancelButton: true,
    });

    if (password !== "chantel@22") {
      Swal.fire("Incorrect Password", "User was not deleted.", "error");
      return;
    }

    try {
      // ✅ Delete from users collection
      await deleteDoc(doc(db, "users", user.id));

      // ✅ Delete from usernames collection
      if (user.username) {
        await deleteDoc(doc(db, "usernames", user.username));
      }

      // ✅ Remove from local state
      setUsers((prev) => prev.filter((u) => u.id !== user.id));

      Swal.fire("Deleted!", `${user.name} has been deleted.`, "success");
    } catch (error) {
      console.error("Error deleting user:", error);
      Swal.fire("Error", "Could not delete user.", "error");
    }
  };

  return (
    <div className="view-users-container">
      <h2>All Users</h2>
      {loading ? (
        <p>Loading users...</p>
      ) : users.length === 0 ? (
        <p>No users found.</p>
      ) : (
        <table className="users-table">
          <thead>
            <tr>
              <th>Full Name</th>
              <th>Username</th>
              <th>Email</th>
              <th>Role</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id}>
                <td>{u.name}</td>
                <td>{u.username}</td>
                <td>{u.email}</td>
                <td>{u.role}</td>
                <td>
                  <button
                    className="delete-btn"
                    onClick={() => handleDeleteUser(u)}
                    disabled={u.role === "admin"} // disable if user is admin
                    title={u.role === "admin" ? "Cannot delete admin user" : ""}
                  >
                    Delete
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
};

export default ViewUsers;
