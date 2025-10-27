import React, { useEffect, useState } from "react";
import { getFirestore, collection, getDocs, doc, updateDoc } from "firebase/firestore";
import Swal from "sweetalert2";
import "../dashboardCSS/AddUsers.css";

const ResetPasswords = () => {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const db = getFirestore();

  useEffect(() => {
    const fetchUsers = async () => {
      try {
        const usersCollection = await getDocs(collection(db, "users"));
        const userData = usersCollection.docs.map((docSnap) => ({
          id: docSnap.id,
          ...docSnap.data(),
        }));
        setUsers(userData);
      } catch (error) {
        console.error("Error fetching users:", error.message);
        Swal.fire("Error", "Could not load users.", "error");
      } finally {
        setLoading(false);
      }
    };
    fetchUsers();
  }, [db]);

  const handleResetPassword = async (user) => {
    const { value: newPassword } = await Swal.fire({
      title: `Reset password for ${user.name}`,
      input: "password",
      inputLabel: "Enter new password",
      inputPlaceholder: "New password",
      inputAttributes: { autocapitalize: "off" },
      showCancelButton: true,
    });

    if (!newPassword) return;

    const { value: adminPassword } = await Swal.fire({
      title: "Enter your password to confirm",
      input: "password",
      inputPlaceholder: "Admin password",
      inputAttributes: { autocapitalize: "off" },
      showCancelButton: true,
    });

    if (!adminPassword) return;
    if (adminPassword !== "chantel@22") {
      Swal.fire("Incorrect Password", "Password reset cancelled.", "error");
      return;
    }

    try {
      // Reset password (this would normally call a Firebase Auth function)
      await updateDoc(doc(db, "users", user.id), { tempPassword: newPassword }); 
      Swal.fire("Success!", `Password for ${user.name} has been reset.`, "success");
    } catch (error) {
      console.error("Error resetting password:", error);
      Swal.fire("Error", "Could not reset password.", "error");
    }
  };

  return (
    <div className="reset-passwords-container">
      <h2>Reset User Passwords</h2>
      {loading ? (
        <p>Loading users...</p>
      ) : users.length === 0 ? (
        <p>No users found.</p>
      ) : (
        <table className="reset-passwords-table">
          <thead>
            <tr>
              <th>Full Name</th>
              <th>Email</th>
              <th>Role</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id}>
                <td>{u.name}</td>
                <td>{u.email}</td>
                <td>{u.role}</td>
                <td>
                  <button
                    className="reset-btn"
                    onClick={() => handleResetPassword(u)}
                    disabled={u.role === "admin"} // optional: disable for admin
                  >
                    Reset Password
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

export default ResetPasswords;
