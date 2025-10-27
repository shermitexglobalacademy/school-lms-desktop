import React, { useEffect, useState } from "react";
import {
  getFirestore,
  collection,
  getDocs,
  doc,
  updateDoc,
} from "firebase/firestore";
import Swal from "sweetalert2";
import "../dashboardCSS/AddUsers.css";

const AssignRoles = () => {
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

  const handleRoleChange = async (userId, newRole, currentRole) => {
    // If role didn't change, do nothing
    if (newRole === currentRole) return;

    // Ask for password confirmation
    const { value: password } = await Swal.fire({
      title: "Enter Password to Confirm",
      input: "password",
      inputPlaceholder: "Enter your password",
      inputAttributes: { autocapitalize: "off" },
      showCancelButton: true,
    });

    if (!password) return; // cancelled
    if (password !== "chantel@22") {
      Swal.fire("Incorrect Password", "Role was not changed.", "error");
      return;
    }

    try {
      await updateDoc(doc(db, "users", userId), { role: newRole });

      // Update local state
      setUsers((prev) =>
        prev.map((u) => (u.id === userId ? { ...u, role: newRole } : u))
      );

      Swal.fire("Success!", "Role updated successfully.", "success");
    } catch (error) {
      console.error("Error updating role:", error.message);
      Swal.fire("Error", "Could not update role.", "error");
    }
  };

  return (
    <div className="assign-roles-container">
      <h2>Assign Roles</h2>
      {loading ? (
        <p>Loading users...</p>
      ) : users.length === 0 ? (
        <p>No users found.</p>
      ) : (
        <table className="assign-roles-table">
          <thead>
            <tr>
              <th>Full Name</th>
              <th>Email</th>
              <th>Current Role</th>
              <th>Change Role</th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id}>
                <td>{u.name}</td>
                <td>{u.email}</td>
                <td>{u.role}</td>
                <td>
                  <select
                    value={u.role}
                    onChange={(e) => handleRoleChange(u.id, e.target.value, u.role)}
                    disabled={u.role === "admin"} // disable if user is admin
                  >
                    <option value="admin">Admin</option>
                    <option value="school principal">School Principal</option>
                    <option value="secretary">Secretary</option>
                    <option value="teacher">Teacher</option>
                    <option value="director">Director</option>
                    <option value="accounts office">Accounts Office</option>
                    <option value="front manager">Front Manager</option>
                    <option value="deputy principal">Deputy Principal</option>
                    <option value="admissions officer">Admissions Officer</option>
                    <option value="receptionist">Receptionist</option>
                    <option value="parent">Parent</option>
                  </select>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
};

export default AssignRoles;
