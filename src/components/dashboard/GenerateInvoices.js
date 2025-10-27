import React, { useEffect, useState } from "react";
import {
  getFirestore,
  collection,
  getDocs,
  addDoc,
  serverTimestamp,
  getDoc,
  doc,
  query,
  where,
} from "firebase/firestore";
import { getAuth } from "firebase/auth";
import jsPDF from "jspdf";
import "jspdf-autotable";
import Swal from "sweetalert2";
import { FaUserCircle } from "react-icons/fa";
import "../dashboardCSS/Payments.css";

const db = getFirestore();
const auth = getAuth();

const GenerateInvoices = () => {
  const [students, setStudents] = useState([]);
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [search, setSearch] = useState("");
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [payments, setPayments] = useState([]);

  useEffect(() => {
    const fetchStudents = async () => {
      const snapshot = await getDocs(collection(db, "students"));
      const list = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      }));
      setStudents(list);
    };
    fetchStudents();
  }, []);

  const fetchPayments = async (studentId) => {
    const paymentsRef = collection(db, "students", studentId, "payments");
    const paymentsSnap = await getDocs(paymentsRef);
    const data = paymentsSnap.docs.map((doc) => doc.data());
    setPayments(data);
  };

  const exportInvoice = async () => {
    const { value: password } = await Swal.fire({
      title: "Enter admin password to export",
      input: "password",
      inputPlaceholder: "Password",
      showCancelButton: true,
    });

    if (password !== "chantel@22") {
      return Swal.fire("Wrong password", "", "error");
    }

    if (!selectedStudent) {
      return Swal.fire("No student selected", "", "warning");
    }

    try {
      const docPDF = new jsPDF();
      docPDF.setFontSize(16);
      docPDF.text("Invoice", 14, 20);

      docPDF.setFontSize(12);
      docPDF.text(
        `Learner Names: ${selectedStudent.learnerDetails?.name || ""} ${selectedStudent.learnerDetails?.surname || ""}`,
        14,
        30
      );
      docPDF.text(
        `Registration #: ${selectedStudent.learnerDetails?.registrationNumber || selectedStudent.id}`,
        14,
        38
      );
      docPDF.text(`Learner Grade: ${selectedStudent.learnerDetails?.grade || "N/A"}`, 14, 46);

      const rows = payments.map((p) => [
        p.reason,
        `R${p.amount}`,
        p.paymentType || "N/A",
        p.submittedAt?.toDate?.().toLocaleDateString() || "N/A",
      ]);

      docPDF.autoTable({
        head: [["Reason", "Amount", "Type", "Date"]],
        body: rows,
        startY: 55,
        styles: { fontSize: 10 },
      });

      docPDF.save("invoice.pdf");

      const learnerName = `${selectedStudent.learnerDetails?.name || ""} ${selectedStudent.learnerDetails?.surname || ""}`;
      await createNotification(`exported an invoice for ${learnerName}`);
      Swal.fire("Exported!", "Invoice exported successfully.", "success");
    } catch (err) {
      console.error("Export error:", err);
      Swal.fire("Error", "Failed to generate invoice.", "error");
    }
  };

  const createNotification = async (actionText) => {
    const user = auth.currentUser;
    if (!user) return;

    let role = "user";
    try {
      const userDoc = await getDoc(doc(db, "users", user.uid));
      if (userDoc.exists()) {
        role = userDoc.data()?.role || "user";
      }
    } catch (error) {
      console.warn("Error fetching role from 'users':", error);
    }

    let username = "Unknown User";
    try {
      const usernamesQuery = query(collection(db, "usernames"), where("email", "==", user.email));
      const snapshot = await getDocs(usernamesQuery);
      if (!snapshot.empty) {
        username = snapshot.docs[0].id;
      } else {
        username = user.displayName || user.email || "Unknown";
      }
    } catch (err) {
      username = user.displayName || user.email || "Unknown";
    }

    try {
      await addDoc(collection(db, "notifications"), {
        user: `${capitalize(role)}: ${username}`,
        action: actionText,
        timestamp: serverTimestamp(),
        image: user.photoURL || null,
        read: false,
      });
    } catch (err) {
      console.error("Notification error:", err);
    }
  };

  const capitalize = (txt) => txt.charAt(0).toUpperCase() + txt.slice(1);

  return (
    <div className="generate-invoice-page">
      <div className="generate-invoice-container">
        <h2>Generate Invoice</h2>

        <div className="search-container"> 
          <input
            type="text"
            placeholder="Search by learner name or reg number..."
            className="search-input"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onFocus={() => setShowSuggestions(true)}
            onBlur={() => setTimeout(() => setShowSuggestions(false), 200)}
          />

          {search && (
            <button
              onClick={() => {
                setSearch("");
                setSelectedStudent(null);
                setPayments([]);
              }}
              className="clear-filter-btn"
            >
              Clear Filter
            </button>
          )}

          {showSuggestions && search && (
            <ul className="suggestion-list">
              {students
                .filter((s) => {
                  const fullName = `${s.learnerDetails?.name} ${s.learnerDetails?.surname}`.toLowerCase();
                  const reg = s.learnerDetails?.registrationNumber?.toLowerCase();
                  return fullName.includes(search.toLowerCase()) || reg?.includes(search.toLowerCase());
                })
                .slice(0, 5)
                .map((s) => (
                  <li
                    key={s.id}
                    className="suggestion-item"
                    onClick={() => {
                      const fullName = `${s.learnerDetails?.name} ${s.learnerDetails?.surname}`;
                      setSelectedStudent(s);
                      setSearch(fullName);
                      setShowSuggestions(false);
                      fetchPayments(s.id);
                    }}
                  >
                    <FaUserCircle style={{ marginRight: "8px", color: "#555" }} />
                    {s.learnerDetails?.name} {s.learnerDetails?.surname} – {s.learnerDetails?.registrationNumber} ({s.learnerDetails?.grade || "N/A"})
                  </li>
                ))}
            </ul>
          )}
        </div>

        {selectedStudent && (
          <div className="invoice-preview">
            <h3 style={{ textAlign: "center" }}>Invoice Preview</h3>
              <p className="blink-reminder" style={{
                textAlign: 'center',
                marginTop: '-0.5rem',
                marginBottom: '1rem',
                fontStyle: 'italic',
                fontSize: '0.9rem',
                color: '#444'
              }}>
                Note: This is a visual preview. The final print or exported version may differ slightly in formatting or layout.
              </p>
            <div className="invoice-student-details">
              <table className="student-info-table">
                <tbody>
                  <tr>
                    <td><strong>Learner Names:</strong></td>
                    <td>{selectedStudent.learnerDetails?.name} {selectedStudent.learnerDetails?.surname}</td>
                  </tr>
                  <tr>
                    <td><strong>Registration #:</strong></td>
                    <td>{selectedStudent.learnerDetails?.registrationNumber}</td>
                  </tr>
                  <tr>
                    <td><strong>Learner Grade:</strong></td>
                    <td>{selectedStudent.learnerDetails?.grade}</td>
                  </tr>
                </tbody>
              </table>
            </div>

            <table className="payments-table">
              <thead>
                <tr>
                  <th>Reason</th>
                  <th>Amount</th>
                  <th>Type</th>
                  <th>Date</th>
                </tr>
              </thead>
              <tbody>
                {payments.map((payment, index) => (
                  <tr key={index}>
                    <td>{payment.reason}</td>
                    <td>R{payment.amount}</td>
                    <td>{payment.paymentType || "N/A"}</td>
                    <td>{payment.submittedAt?.toDate?.().toLocaleDateString() || "N/A"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div style={{ textAlign: "center", marginTop: "20px" }}>
          <div style={{ display: "inline-flex", gap: "10px" }}>
            <button
              className="edit-button"
              style={{ width: "160px", height: "36px" }}
              onClick={() => window.print()}
            >
              🖨️ Print Invoice
            </button>

            <button
              className="edit-button"
              style={{ width: "160px", height: "36px" }}
              onClick={exportInvoice}
            >
              📄 Export Invoice
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default GenerateInvoices;
