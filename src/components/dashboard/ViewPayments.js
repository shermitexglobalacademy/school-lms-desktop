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
  where         
} from "firebase/firestore";
import { getAuth } from "firebase/auth";
import { FaUserCircle } from "react-icons/fa";
import jsPDF from "jspdf";
import "jspdf-autotable";
import Swal from "sweetalert2";
import "../dashboardCSS/Payments.css";

const db = getFirestore();
const auth = getAuth();

const ViewPayments = () => {
  const [allPayments, setAllPayments] = useState([]);
  const [filteredPayments, setFilteredPayments] = useState([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [searchTerm, setSearchTerm] = useState("");
  const [activeSearch, setActiveSearch] = useState("");
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [filters, setFilters] = useState({ year: "", month: "", day: "" });
  const itemsPerPage = 15;

  useEffect(() => {
    const fetchAllPayments = async () => {
      const db = getFirestore();
      const studentsRef = collection(db, "students");
      const paymentsList = [];

      try {
        const studentsSnapshot = await getDocs(studentsRef);

        for (const studentDoc of studentsSnapshot.docs) {
          const studentData = studentDoc.data();
          const learnerName = `${studentData.learnerDetails?.name || ""} ${studentData.learnerDetails?.surname || ""}`;
          const regNumber = studentData.learnerDetails?.registrationNumber || studentDoc.id;
          const grade = studentData.learnerDetails?.grade || "";
          const className = studentData.className || "";

          const paymentsRef = collection(db, "students", studentDoc.id, "payments");
          const paymentsSnapshot = await getDocs(paymentsRef);

          paymentsSnapshot.forEach((paymentDoc) => {
            const paymentData = paymentDoc.data();
            paymentsList.push({
              learnerName,
              regNumber,
              grade,
              className,
              ...paymentData
            });
          });
        }

        setAllPayments(paymentsList);
        setFilteredPayments(paymentsList);
      } catch (error) {
        console.error("Error fetching payments:", error);
      }
    };

    fetchAllPayments();
  }, []);

  useEffect(() => {
    let filtered = [...allPayments];

    if (searchTerm) {
      filtered = filtered.filter((p) =>
        p.learnerName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        p.regNumber.toLowerCase().includes(searchTerm.toLowerCase())||
        (p.grade || "").toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    if (filters.year) {
      filtered = filtered.filter((p) => {
        const date = p.submittedAt?.toDate?.();
        return date && date.getFullYear().toString() === filters.year;
      });
    }

    if (filters.month) {
      filtered = filtered.filter((p) => {
        const date = p.submittedAt?.toDate?.();
        return date && (date.getMonth() + 1).toString() === filters.month;
      });
    }

    if (filters.day) {
      filtered = filtered.filter((p) => {
        const date = p.submittedAt?.toDate?.();
        return date && date.getDate().toString() === filters.day;
      });
    }

    setFilteredPayments(filtered);
    setCurrentPage(1);
  }, [searchTerm, filters, allPayments]);

  const totalPages = Math.ceil(filteredPayments.length / itemsPerPage);
  const currentPayments = filteredPayments.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  const handlePageChange = (direction) => {
    if (direction === "next" && currentPage < totalPages) {
      setCurrentPage((prev) => prev + 1);
    } else if (direction === "prev" && currentPage > 1) {
      setCurrentPage((prev) => prev - 1);
    }
  };

  const exportToPDF = async () => {
    const { value: pwd } = await Swal.fire({
      title: "Enter admin password to export",
      input: "password",
      inputPlaceholder: "Password",
      showCancelButton: true,
      inputAttributes: { autocapitalize: "off" }
    });

    if (pwd !== "chantel@22") {
      return Swal.fire("Wrong password", "", "error");
    }

    const confirm = await Swal.fire({
      icon: "question",
      title: "Export Payments Report?",
      text: "This will generate a PDF with all visible payments for the current selected page only.",
      showCancelButton: true,
      confirmButtonText: "Export"
    });

    if (!confirm.isConfirmed) return;

    const doc = new jsPDF();
    doc.setFontSize(14);
    doc.text("All Payments Report", 14, 15);

    const tableData = filteredPayments.map(p => ([
      p.learnerName,
      p.grade || "N/A",
      p.className || "—", // ✅ add this
      p.regNumber,
      p.reason,
      `R${p.amount}`,
      p.paymentType || "N/A",
      p.submittedAt?.toDate
        ? p.submittedAt.toDate().toLocaleDateString()
        : "N/A"
    ]));

    doc.autoTable({
      head: [["Learner Name", "Grade", "Class", "Registration #", "Reason", "Amount", "Type", "Date"]],
      body: tableData,
      startY: 20,
      styles: { fontSize: 7 }
    });

    doc.save("payments_report.pdf");

    await createNotification("exported a PDF of payments");
  };

  // Monthly totals
  const monthlyTotals = {};
  filteredPayments.forEach(p => {
    const date = p.submittedAt?.toDate?.();
    if (date) {
      const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
      monthlyTotals[key] = (monthlyTotals[key] || 0) + Number(p.amount || 0);
    }
  });

  // Utility function to capitalize roles
  const capitalize = (str) => str.charAt(0).toUpperCase() + str.slice(1);

  const createNotification = async (actionText) => {
    const user = auth.currentUser;
    if (!user) return;

    // 1. Get user's role from the 'users' collection
    let role = "user";
    try {
      const userDoc = await getDoc(doc(db, "users", user.uid));
      if (userDoc.exists()) {
        role = userDoc.data()?.role || "user";
      }
    } catch (error) {
      console.warn("Error fetching role from 'users' collection:", error);
    }

    // 2. Get readable username from 'usernames' collection or fallback
    let username = "Unknown User";
    try {
      const usernamesQuery = query(
        collection(db, "usernames"),
        where("email", "==", user.email)
      );
      const snapshot = await getDocs(usernamesQuery);

      if (!snapshot.empty) {
        username = snapshot.docs[0].id; // e.g. "Brian Kabz"
      } else if (user.displayName) {
        username = user.displayName;
      } else {
        username = user.email;
      }
    } catch (err) {
      console.warn("Failed to fetch username from 'usernames' collection:", err);
      username = user.displayName || user.email || "Unknown User";
    }

    // 3. Write the notification
    try {
      await addDoc(collection(db, "notifications"), {
        user: `${capitalize(role)}: ${username}`,
        action: actionText,
        timestamp: serverTimestamp(),
        image: user.photoURL || null,
        read: false,
      });
    } catch (error) {
      console.error("Failed to add export notification:", error);
    }
  };

  return (
    <div className="page-container">
      <div className="payment-content-container">
        <h2>All Payments</h2>

        <div className="search-container">
          <input
            type="text"
            placeholder="Search by learner name or reg number..."
            className="search-input"
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              setActiveSearch("");
              setCurrentPage(1);
            }}
            onFocus={() => setShowSuggestions(true)}
            onBlur={() => setTimeout(() => setShowSuggestions(false), 200)}
          />

          {activeSearch && (
            <button
              onClick={() => {
                setActiveSearch("");
                setSearchTerm("");
              }}
              className="clear-filter-btn"
            >
              Clear Filter
            </button>
          )}

          {showSuggestions && searchTerm && (
            <ul className="suggestion-list">
              {allPayments
                .filter(p =>
                  p.learnerName.toLowerCase().includes(searchTerm.toLowerCase()) ||
                  p.regNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
                  (p.grade || "").toLowerCase().includes(searchTerm.toLowerCase())
                )
                .slice(0, 5)
                .map((p, index) => (
                  <li
                    key={index}
                    onClick={() => {
                      setSearchTerm(p.learnerName);
                      setActiveSearch(p.learnerName);
                      setShowSuggestions(false);
                      setCurrentPage(1);
                    }}
                    className="suggestion-item"
                  >
                    <FaUserCircle style={{ marginRight: "8px", color: "#555" }} />
                    {p.learnerName} – {p.regNumber} ({p.grade || "N/A"})
                  </li>
                ))}
            </ul>
          )}
        </div>

        <div className="payment-date-filter-row">
          <input
            type="number"
            placeholder="Year"
            onChange={(e) => setFilters({ ...filters, year: e.target.value })}
            value={filters.year}
          />
          <input
            type="number"
            placeholder="Month"
            onChange={(e) => setFilters({ ...filters, month: e.target.value })}
            value={filters.month}
          />
          <input
            type="number"
            placeholder="Day"
            onChange={(e) => setFilters({ ...filters, day: e.target.value })}
            value={filters.day}
          />
          <button
            className="clear-date-btn"
            onClick={() => setFilters({ year: "", month: "", day: "" })}
          >
            Clear Date Filters
          </button>
        </div>

        {currentPayments.length === 0 ? (
          <p>No payment records found.</p>
        ) : (
          <>
            <div className="payments-table-wrapper">
              <table className="payments-table">
                <thead>
                  <tr>
                    <th>Learner Name</th>
                    <th>Grade</th>
                    <th>Class</th>
                    <th>Registration #</th>
                    <th>Reason</th>
                    <th>Amount</th>
                    <th>Type</th>
                    <th>Date</th>
                  </tr>
                </thead>
                <tbody>
                  {currentPayments.map((payment, idx) => (
                    <tr key={idx}>
                      <td>{payment.learnerName}</td>
                      <td>{payment.grade}</td>
                      <td>{payment.className || "—"}</td>
                      <td>{payment.regNumber}</td>
                      <td>{payment.reason}</td>
                      <td>R{payment.amount}</td>
                      <td>{payment.paymentType || "N/A"}</td>
                      <td>
                        {payment.submittedAt?.toDate
                          ? payment.submittedAt.toDate().toLocaleDateString()
                          : "N/A"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <div className="pagination-controls">
                <button onClick={() => handlePageChange("prev")} disabled={currentPage === 1}>
                  Prev ⬅️
                </button>
                <span>Page {currentPage} of {totalPages}</span>
                <button onClick={() => handlePageChange("next")} disabled={currentPage === totalPages}>
                  Next ➡️
                </button>
              </div>

              <div style={{ textAlign: "center", marginTop: "15px" }}>
                <div style={{ display: "inline-flex", gap: "10px" }}>
                  <button
                    className="edit-button"
                    style={{ width: "160px", height: "36px" }}
                    onClick={() => {
                      /* to be implemented */
                    }}
                  >
                    🖨️ Print Data
                  </button>

                  <button
                    className="edit-button"
                    style={{ width: "160px", height: "36px" }}
                    onClick={() => exportToPDF()}
                  >
                    📄 Export To PDF
                  </button>
                </div>
              </div>
            </div>

            <div className="monthly-summary">
              <h4 style={{ marginTop: "25px", textAlign: "center" }}>Monthly Totals</h4>
              <div className="monthly-summary-table-wrapper">
                <table className="monthly-summary-table">
                  <thead>
                    <tr>
                      <th>Month</th>
                      <th>Total Amount</th>
                    </tr>
                  </thead>
                  <tbody>
                    {Object.entries(monthlyTotals).map(([month, total]) => (
                      <tr key={month}>
                        <td>{month}</td>
                        <td>R{total.toFixed(2)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default ViewPayments;
