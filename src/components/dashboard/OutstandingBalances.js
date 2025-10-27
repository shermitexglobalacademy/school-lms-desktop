import React, { useEffect, useState } from "react";
import {
  getFirestore,
  collection,
  getDocs,
  doc,
  getDoc,
  addDoc,
  query,
  where,
  serverTimestamp,
} from "firebase/firestore";
import { getAuth } from "firebase/auth";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import Swal from "sweetalert2";
import { FaUserCircle } from "react-icons/fa";
import "../dashboardCSS/Payments.css";

const db = getFirestore();
const auth = getAuth();

const months = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December"
];
const gradeOptions = ["Grade R", ...Array.from({ length: 12 }, (_, i) => `Grade ${i + 1}`)];
const PAGE_SIZE = 10;

const capitalize = (str) => str.charAt(0).toUpperCase() + str.slice(1);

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
    const usernamesQuery = query(
      collection(db, "usernames"),
      where("email", "==", user.email)
    );
    const snapshot = await getDocs(usernamesQuery);

    if (!snapshot.empty) {
      username = snapshot.docs[0].id;
    } else {
      username = user.displayName || user.email;
    }
  } catch (err) {
    username = user.displayName || user.email || "Unknown User";
  }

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

const OutstandingBalances = () => {
  const [students, setStudents] = useState([]);
  const [feeSettingsMap, setFeeSettingsMap] = useState({});
  const [searchTerm, setSearchTerm] = useState("");
  const [filters, setFilters] = useState({ grade: "", month: "", year: "" });
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [filteredStudents, setFilteredStudents] = useState([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedStu, setSelectedStu] = useState(null);
  const [sortBy, setSortBy] = useState("name");
  const [sortAsc, setSortAsc] = useState(true);

  useEffect(() => {
    const loadData = async () => {
      const stuSnap = await getDocs(collection(db, "students"));
      const feesSnap = await getDocs(collection(db, "feeSettings"));

      const feesMap = {};
      feesSnap.forEach(doc => feesMap[doc.id] = doc.data());
      setFeeSettingsMap(feesMap);

      const stuList = [];
      for (let sdoc of stuSnap.docs) {
        const sdata = sdoc.data();
        const paymentsSnap = await getDocs(collection(db, "students", sdoc.id, "payments"));
        const payList = paymentsSnap.docs.map(d => d.data());
        stuList.push({
          id: sdoc.id,
          name: sdata.learnerDetails.name,
          surname: sdata.learnerDetails.surname,
          grade: sdata.learnerDetails.grade,
          regNumber: sdata.learnerDetails.registrationNumber,
          className: sdata.className || "",
          payments: payList,
        });
      }

      setStudents(stuList);
      setFilteredStudents(stuList);
    };

    loadData();
  }, []);

  useEffect(() => {
    let filtered = students;
    if (filters.grade) filtered = filtered.filter(s => s.grade === filters.grade);
    setFilteredStudents(filtered.filter(s =>
      `${s.name} ${s.surname}`.toLowerCase().includes(searchTerm.toLowerCase()) ||
      s.regNumber.toLowerCase().includes(searchTerm.toLowerCase())
    ));
  }, [searchTerm, filters, students]);

  const computeBalances = (stu) => {
    const feeSetting = feeSettingsMap[stu.grade] || {};
    const paymentTotals = {};

    // Step 1: Group schoolFees payments per month using reason like "schoolFees-January"
    stu.payments.forEach(p => {
      if (typeof p.reason === "string" && p.reason.trim().toLowerCase().startsWith("schoolfees-")) {
        const split = p.reason.split("-");
        if (split.length === 2) {
          let month = split[1].trim();
          month = month.charAt(0).toUpperCase() + month.slice(1).toLowerCase(); // Normalize

          if (months.includes(month)) {
            // Force amount to number, even if stored as string
            paymentTotals[month] = (paymentTotals[month] || 0) + Number(p.amount || 0);
          }
        }
      }
    });

    // Step 2: Calculate school fee balance per month
    const schoolFees = {};
    months.forEach(month => {
      const expected = feeSetting.monthlyFees?.[month] || 0;
      const paid = paymentTotals[month] || 0;
      schoolFees[month] = expected - paid;
    });

    // Step 3: Other items like uniform, stationery, etc.
    const others = {};
    Object.entries(feeSetting).forEach(([key, value]) => {
      if (key !== "monthlyFees" && key !== "grade" && key !== "timestamp") {
        const normalizedKey = key.toLowerCase().trim();

        const paid = stu.payments
          .filter(p =>
            p.reason &&
            p.reason.toLowerCase().trim().includes(normalizedKey)
          )
          .reduce((sum, p) => sum + Number(p.amount || 0), 0);

        others[key] = value - paid;
      }
    });

    return { schoolFees, others };
  };

  const sortedPaged = [...filteredStudents]
    .sort((a, b) => {
      if (sortBy === "name") {
        return sortAsc ? a.name.localeCompare(b.name) : b.name.localeCompare(a.name);
      }
      return 0;
    })
    .slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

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
      title: "Export Balances Report?",
      text: "This will generate a PDF with visible data for the current page.",
      showCancelButton: true,
      confirmButtonText: "Export"
    });

    if (!confirm.isConfirmed) return;

    const doc = new jsPDF();
    doc.setFontSize(14);
    doc.text("Outstanding Balances Report", 14, 15);

    const tableData = sortedPaged.map(stu => {
      const { schoolFees, others } = computeBalances(stu);
      const total = Object.values(schoolFees)
      .reduce((a, b) => a + (typeof b === "number" && !isNaN(b) ? b : 0), 0);
      return [
        `${stu.name} ${stu.surname}`,
        stu.grade,
        stu.className,
        stu.regNumber,
        `R${total.toFixed(2)}`
      ];
    });

    doc.autoTable({
      head: [["Learner Name", "Grade", "Class", "Reg #", "Total Owing"]],
      body: tableData,
      startY: 20,
      styles: { fontSize: 8 }
    });

    doc.save("outstanding_balances.pdf");
    await createNotification("exported outstanding balances PDF");
  };

  return (
    <div className="page-container">
      <div className="payment-content-container">
        <h2>Outstanding Balances</h2>

        {/* Search and suggestions */}
        <div className="search-container">
          <input
            type="text"
            placeholder="Search by learner name or reg number..."
            className="search-input"
            value={searchTerm}
            onChange={e => { setSearchTerm(e.target.value); setShowSuggestions(true); }}
            onFocus={() => setShowSuggestions(true)}
            onBlur={() => setTimeout(() => setShowSuggestions(false), 200)}
          />
          {showSuggestions && searchTerm && (
            <ul className="suggestion-list">
              {filteredStudents.slice(0, 5).map((s, i) => (
                <li key={i} className="suggestion-item" onClick={() => {
                  setSearchTerm(`${s.name} ${s.surname}`);
                  setShowSuggestions(false);
                }}>
                  <FaUserCircle style={{ marginRight: 8 }} />
                  {s.name} {s.surname} – {s.regNumber} ({s.grade})
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Filters */}
        <div className="payment-date-filter-row" style={{ justifyContent: "center" }}>
          <select value={filters.grade} onChange={e => setFilters({ ...filters, grade: e.target.value })}>
            <option value="">-- Grade --</option>
            {gradeOptions.map(g => <option key={g} value={g}>{g}</option>)}
          </select>
          <select value={filters.month} onChange={e => setFilters({ ...filters, month: e.target.value })}>
            <option value="">-- Month --</option>
            {months.map(m => <option key={m} value={m}>{m}</option>)}
          </select>
          <select value={filters.year} onChange={e => setFilters({ ...filters, year: e.target.value })}>
            <option value="">-- Year --</option>
            {[2023, 2024, 2025].map(y => <option key={y} value={y}>{y}</option>)}
          </select>
        </div>

        <div style={{ textAlign: "center", marginTop: 8 }}>
          <button
            className="edit-button"
            style={{ width: 160 }}
            onClick={() => setFilters({ grade: "", month: "", year: "" })}
          >
            ❌ Clear Filters
          </button>
        </div>

        {/* Table */}
        <div className="payments-table-wrapper">
          <table className="payments-table">
            <thead>
              <tr>
                <th onClick={() => { setSortBy("name"); setSortAsc(!sortAsc); }} style={{ cursor: "pointer" }}>Learner Name</th>
                <th>Grade</th>
                <th>Class</th>
                <th>Reg #</th>
                <th>Total Owing</th>
              </tr>
            </thead>
            <tbody>
              {sortedPaged.map((stu, idx) => {
                const { schoolFees, others } = computeBalances(stu);
                const total = Object.values(schoolFees)
                .reduce((a, b) => a + (typeof b === "number" && !isNaN(b) ? b : 0), 0);
                return (
                  <tr key={idx} onClick={() => setSelectedStu(stu)}>
                    <td style={{ cursor: "pointer" }}>{stu.name} {stu.surname}</td>
                    <td>{stu.grade}</td>
                    <td>{stu.className}</td>
                    <td>{stu.regNumber}</td>
                    <td style={{ color: total > 0 ? "red" : "green" }}>
                      R{total.toFixed(2)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          <div className="pagination-controls">
            <button onClick={() => setCurrentPage(p => Math.max(1, p - 1))} disabled={currentPage === 1}>Prev</button>
            <span>Page {currentPage} of {Math.ceil(filteredStudents.length / PAGE_SIZE)}</span>
            <button onClick={() => setCurrentPage(p => Math.min(Math.ceil(filteredStudents.length / PAGE_SIZE), p + 1))} disabled={currentPage === Math.ceil(filteredStudents.length / PAGE_SIZE)}>Next</button>
          </div>

          <div style={{ textAlign: "center", marginTop: 15 }}>
            <div style={{ display: "inline-flex", gap: "10px" }}>
              <button className="edit-button" style={{ width: 140, height: 36 }}>🖨️ Print Data</button>
              <button className="edit-button" style={{ width: 140, height: 36 }} onClick={exportToPDF}>📄 Export To PDF</button>
            </div>
          </div>
        </div>

        {/* Detailed breakdown */}
        {selectedStu && (
          <div className="detailed-student-breakdown">
            <h3 style={{ textAlign: "center" }}>Monthly Breakdown for {selectedStu.name} {selectedStu.surname}</h3>
            <div style={{ width: "100%", margin: "0 auto" }}>
              <table className="payments-table">
                <thead><tr>{months.map(m => <th key={m}>{m}</th>)}</tr></thead>
                <tbody>
                  <tr>
                    {months.map(m => {
                      const bal = computeBalances(selectedStu).schoolFees[m];
                      return <td key={m} style={{ color: bal > 0 ? "red" : "green" }}>R{Math.max(bal, 0).toFixed(2)}</td>;
                    })}
                  </tr>
                </tbody>
              </table>
            </div>

            <div style={{ marginTop: 20 }}>
              <h4 style={{ textAlign: "center" }}>Other Fees Balances</h4>
              <table className="payments-table">
                <thead>
                  <tr>
                    <th>Item</th>
                    <th>Paid</th>
                    <th>Balance</th>
                  </tr>
                </thead>
                <tbody>
                  {Object.entries(computeBalances(selectedStu).others).map(([item, balance]) => {
                    const normalizedItemKey = item.toLowerCase().trim();
                    const paid = selectedStu.payments
                      .filter(p => {
                        const reason = p.reason?.toLowerCase().trim();
                        // Match if the reason includes the item OR item includes the reason (reverse match)
                        return reason && (
                          reason.includes(normalizedItemKey) ||
                          normalizedItemKey.includes(reason)
                        );
                      })
                      .reduce((sum, p) => sum + Number(p.amount || 0), 0);

                    return (
                      <tr key={item}>
                        <td>{item}</td>
                        <td style={{ color: "green" }}>R{paid.toFixed(2)}</td>
                        <td style={{ color: balance > 0 ? "red" : "green" }}>
                          R{Math.max(balance, 0).toFixed(2)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* summary section */}
        {filteredStudents.length > 0 && (
          <div className="summary-totals" style={{ marginTop: "40px", textAlign: "center" }}>
            <h3>Total Outstanding Summary</h3>

            {/* By Grade */}
            <h4>By Grade</h4>
            <table className="payments-table" style={{ margin: "0 auto", width: "fit-content" }}>
              <thead>
                <tr>
                  <th>Grade</th>
                  <th>Total Owing</th>
                </tr>
              </thead>
              <tbody>
                {gradeOptions.map(grade => {
                  const total = filteredStudents
                    .filter(s => s.grade === grade)
                    .reduce((sum, stu) => {
                      const { schoolFees, others } = computeBalances(stu);
                      const totalOwing = Object.values(schoolFees)
                        .reduce((a, b) => a + (typeof b === "number" && !isNaN(b) ? b : 0), 0);
                      return sum + totalOwing;
                    }, 0);
                  return total > 0 ? (
                    <tr key={grade}>
                      <td>{grade}</td>
                      <td style={{ color: "red" }}>R{total.toFixed(2)}</td>
                    </tr>
                  ) : null;
                })}
              </tbody>
            </table>

            {/* By Month */}
            {filters.month && (
              <>
                <h4 style={{ marginTop: "30px" }}>By Month ({filters.month})</h4>
                <table className="payments-table" style={{ margin: "0 auto", width: "fit-content" }}>
                  <thead>
                    <tr>
                      <th>Grade</th>
                      <th>Month Total Owing</th>
                    </tr>
                  </thead>
                  <tbody>
                    {gradeOptions.map(grade => {
                      const totalMonthOwing = filteredStudents
                      .filter(s => s.grade === grade)
                      .reduce((sum, stu) => {
                        const bal = computeBalances(stu).schoolFees[filters.month];
                        const monthBal = typeof bal === "number" && !isNaN(bal) ? bal : 0;
                        return sum + monthBal;
                      }, 0);
                      return totalMonthOwing > 0 ? (
                        <tr key={grade}>
                          <td>{grade}</td>
                          <td style={{ color: "red" }}>R{totalMonthOwing.toFixed(2)}</td>
                        </tr>
                      ) : null;
                    })}
                  </tbody>
                </table>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default OutstandingBalances;
