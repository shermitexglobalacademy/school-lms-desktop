import React, { useEffect, useState } from "react";
import {
  getFirestore,
  collection,
  getDocs,
  setDoc,
  doc,
  deleteDoc,
  serverTimestamp,
  addDoc,
  getDoc,
  query,
  where,
} from "firebase/firestore";
import { getAuth } from "firebase/auth";
import Swal from "sweetalert2";
import jsPDF from "jspdf";
import "jspdf-autotable";
import "../dashboardCSS/Payments.css";

const db = getFirestore();
const auth = getAuth();

const defaultItems = [
  "Monthly school fees",
  "Uniforms",
  "Textbooks",
  "Stationery",
  "Transport (if applicable)",
  "Exam fees",
  "Other custom charges",
];

const months = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December"
];

const gradeOptions = ["Grade R", ...Array.from({ length: 12 }, (_, i) => `Grade ${i + 1}`)];

const AllFeesSettings = () => {
  const [feeSettings, setFeeSettings] = useState([]);
  const [grade, setGrade] = useState("");
  const [selectedItem, setSelectedItem] = useState("");
  const [amount, setAmount] = useState("");
  const [customInput, setCustomInput] = useState("");
  const [otherNote, setOtherNote] = useState("");
  const [customItems, setCustomItems] = useState([]);
  const [fees, setFees] = useState({});

  useEffect(() => {
    fetchFees();
  }, []);

  const fetchFees = async () => {
    const snapshot = await getDocs(collection(db, "feeSettings"));
    const list = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
    setFeeSettings(list);
  };

  const handleAddCustomItem = async () => {
    if (!customInput) return Swal.fire("Missing", "Enter custom item name", "warning");
    if (customItems.includes(customInput)) return Swal.fire("Exists", "This item already exists", "info");

    const result = await Swal.fire({
      title: `Add "${customInput}" as a custom fee item? Cannot be Undone!`,
      icon: "question",
      showCancelButton: true,
      confirmButtonText: "Yes, add it",
      cancelButtonText: "Cancel",
    });

    if (!result.isConfirmed) return;

    try {
      setCustomItems((prev) => [...prev, customInput]);
      setCustomInput("");
      Swal.fire("Added!", "Custom item added successfully", "success");
    } catch (err) {
      Swal.fire("Error", "Failed to add custom item", "error");
    }
  };

  const handleAddFee = () => {
    if (!selectedItem || !amount) {
      return Swal.fire("Incomplete", "Select item and enter amount", "warning");
    }

    if (selectedItem === "Monthly school fees") {
      const monthlyData = {};
      months.forEach((month) => {
        monthlyData[month] = Number(amount);
      });
      setFees((prev) => ({ ...prev, monthlyFees: monthlyData }));
    } else {
      const key = selectedItem === "Other custom charges" && otherNote ? `Other: ${otherNote}` : selectedItem;
      setFees((prev) => ({ ...prev, [key]: Number(amount) }));
    }

    setSelectedItem("");
    setAmount("");
    setOtherNote("");
  };

  const handleRemoveFeeItem = (keyToRemove) => {
    Swal.fire({
      title: "Remove this fee item?",
      text: `You are about to remove "${keyToRemove}" from the settings.`,
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Yes, remove",
      cancelButtonText: "Cancel",
    }).then((result) => {
      if (result.isConfirmed) {
        const newFees = { ...fees };
        delete newFees[keyToRemove];
        setFees(newFees);
        Swal.fire("Removed!", "Fee item removed.", "success");
      }
    });
  };

  const deleteGradeFeeSetting = async (gradeId) => {
    const result = await Swal.fire({
      title: `Delete all fee settings for ${gradeId}?`,
      text: "This action cannot be undone.",
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Yes, delete it",
      cancelButtonText: "Cancel",
    });

    if (!result.isConfirmed) return;

    try {
      await deleteDoc(doc(db, "feeSettings", gradeId));
      await createNotification(`deleted all fee settings for ${gradeId}`);
      fetchFees();
      Swal.fire("Deleted!", "Fee settings removed.", "success");
    } catch (err) {
      Swal.fire("Error", "Failed to delete settings", "error");
    }
  };

  const saveFeeSetting = async () => {
    if (!grade) return Swal.fire("Grade required", "Please select a grade", "warning");

    const result = await Swal.fire({
      title: `Save settings for ${grade}? cannot be undone!`,
      icon: "question",
      showCancelButton: true,
      confirmButtonText: "Yes, save it",
      cancelButtonText: "Cancel",
    });

    if (!result.isConfirmed) return;

    try {
      const docRef = doc(db, "feeSettings", grade);
      const existingDoc = await getDoc(docRef);
      let mergedFees = { ...fees };

      if (existingDoc.exists()) {
        const existingData = existingDoc.data();

        for (const [key, value] of Object.entries(existingData)) {
          if (["grade", "timestamp"].includes(key)) continue;

          if (key === "monthlyFees") {
            // Merge monthlyFees preserving calendar order
            mergedFees.monthlyFees = {
              ...(value || {}),
              ...(fees.monthlyFees || {})
            };
          } else if (!mergedFees[key]) {
            mergedFees[key] = value;
          }
        }
      }

      await setDoc(docRef, {
        ...mergedFees,
        grade,
        timestamp: serverTimestamp(),
      });

      await createNotification(`updated fee settings for ${grade}`);
      Swal.fire("Saved!", "Fee settings updated.", "success");

      setGrade("");
      setFees({});
      const snapshot = await getDocs(collection(db, "feeSettings"));
      const updatedList = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
      setFeeSettings(updatedList);
    } catch (err) {
      console.error("Save error:", err);
      Swal.fire("Error", "Failed to save settings", "error");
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
    } catch {}

    let username = user.displayName || user.email || "Unknown";
    try {
      const usernamesQuery = query(collection(db, "usernames"), where("email", "==", user.email));
      const snapshot = await getDocs(usernamesQuery);
      if (!snapshot.empty) username = snapshot.docs[0].id;
    } catch {}

    await addDoc(collection(db, "notifications"), {
      user: `${capitalize(role)}: ${username}`,
      action: actionText,
      timestamp: serverTimestamp(),
      image: user.photoURL || null,
      read: false,
    });
  };

  const capitalize = (txt) => txt.charAt(0).toUpperCase() + txt.slice(1);

  const exportFeeSettings = async () => {
    const { value: password } = await Swal.fire({
      title: "Enter admin password to export",
      input: "password",
      inputPlaceholder: "Password",
      showCancelButton: true,
    });

    if (password !== "chantel@22") {
      return Swal.fire("Wrong password", "", "error");
    }

    try {
      const docPDF = new jsPDF();
      docPDF.setFontSize(16);
      docPDF.text(`Fee Settings for ${grade}`, 14, 20);
      docPDF.setFontSize(12);

      const gradeData = feeSettings.find((f) => f.grade === grade);
      if (!gradeData) return Swal.fire("No data", "No fee data found for this grade.", "info");

      const rows = [];
      for (const [key, val] of Object.entries(gradeData)) {
        if (["id", "grade", "timestamp"].includes(key)) continue;
        if (key === "monthlyFees") {
          for (const [month, mVal] of Object.entries(val)) {
            rows.push([`Monthly - ${month}`, `R${mVal}`]);
          }
        } else {
          rows.push([key, `R${val}`]);
        }
      }

      docPDF.autoTable({
        head: [["Item", "Amount"]],
        body: rows,
        startY: 30,
        styles: { fontSize: 10 },
      });

      docPDF.save(`${grade}_FeeSettings.pdf`);
      await createNotification(`exported fee settings for ${grade}`);
      Swal.fire("Exported!", "PDF exported successfully.", "success");
    } catch (err) {
      console.error("Export error:", err);
      Swal.fire("Error", "Failed to generate PDF.", "error");
    }
  };

  return (
    <div className="page-container">
      <div className="generate-invoice-container">
        <h2>All Fees Settings</h2>

        <div className="payment-row">
          <select value={grade} onChange={(e) => setGrade(e.target.value)}>
            <option value="">-- Select Grade --</option>
            {gradeOptions.map((g) => (
              <option key={g} value={g}>{g}</option>
            ))}
          </select>

          <select value={selectedItem} onChange={(e) => setSelectedItem(e.target.value)}>
            <option value="">-- Select Fee Item --</option>
            {[...defaultItems, ...customItems].map((item, i) => (
              <option key={i} value={item}>{item}</option>
            ))}
          </select>

          {selectedItem === "Other custom charges" && (
            <input
              type="text"
              placeholder="Specify other charge"
              value={otherNote}
              onChange={(e) => setOtherNote(e.target.value)}
              style={{ width: "200px" }}
            />
          )}

          <input
            type="number"
            placeholder="Amount"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
          />

          <button className="edit-button" style={{ width: "120px" }} onClick={handleAddFee}>
            ➕ Add
          </button>
        </div>

        <div className="payment-row" style={{ marginTop: "1rem", gap: "10px" }}>
          <input
            type="text"
            className="custom-label"
            placeholder="Add new item if not listed"
            value={customInput}
            onChange={(e) => setCustomInput(e.target.value)}
          />
          <button className="edit-button" style={{ width: "140px" }} onClick={handleAddCustomItem}>
            ➕ Add Item
          </button>
        </div>

        {Object.keys(fees).length > 0 && (
          <>
            <div className="invoice-student-details">
              <h4>Preview for Grade: {grade}</h4>
              <table className="student-info-table">
                <tbody>
                  {Object.entries(fees).map(([key, val]) => (
                    key === "monthlyFees" ? (
                      <React.Fragment key={key}>
                        <tr>
                          <td colSpan="3"><strong>Monthly school fees:</strong></td>
                        </tr>
                        {Object.entries(val).map(([month, mVal]) => (
                          <tr key={month}>
                            <td>{month}</td>
                            <td>R{mVal}</td>
                            <td>
                              <button
                                className="edit-button"
                                style={{ width: "80px" }}
                                onClick={() => handleRemoveFeeItem("monthlyFees")}
                              >
                                ❌ Remove
                              </button>
                            </td>
                          </tr>
                        ))}
                      </React.Fragment>
                    ) : (
                      <tr key={key}>
                        <td><strong>{key}</strong></td>
                        <td>R{val}</td>
                        <td>
                          <button
                            className="edit-button"
                            style={{ width: "80px" }}
                            onClick={() => handleRemoveFeeItem(key)}
                          >
                            ❌ Remove
                          </button>
                        </td>
                      </tr>
                    )
                  ))}
                </tbody>
              </table>
            </div>

            <div style={{ textAlign: "center", marginTop: "1rem" }}>
              <button className="edit-button" style={{ width: "150px" }} onClick={saveFeeSetting}>
                💾 Save Fee
              </button>
            </div>
          </>
        )}

        {grade && (
          <>
            <div className="payments-table-wrapper">
              <h3>Saved Fee Settings for {grade}</h3>
              <table className="payments-table">
                <thead>
                  <tr>
                    <th>Grade</th>
                    <th>Items</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {feeSettings
                    .filter((fee) => fee.grade === grade)
                    .map((fee) => (
                      <tr key={fee.grade}>
                        <td>{fee.grade}</td>
                        <td>
                          <ul>
                            {Object.entries(fee)
                              .filter(([key]) => !["id", "grade", "timestamp"].includes(key))
                              .map(([key, val]) =>
                                key === "monthlyFees" ? (
                                  <li key={key}>
                                    <strong>Monthly school fees:</strong>
                                    <ul>
                                      {months.map((month) =>
                                        val[month] ? <li key={month}>{month}: R{val[month]}</li> : null
                                      )}
                                    </ul>
                                  </li>
                                ) : (
                                  <li key={key}>{key}: R{val}</li>
                                )
                              )}
                          </ul>
                        </td>
                        <td>
                          <button
                            className="edit-button"
                            onClick={() => deleteGradeFeeSetting(fee.grade)}
                          >
                            ❌ Delete
                          </button>
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>

            {/* ✅ Buttons below the fee settings table */}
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
                  onClick={exportFeeSettings}
                >
                  📄 Export Invoice
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default AllFeesSettings;
