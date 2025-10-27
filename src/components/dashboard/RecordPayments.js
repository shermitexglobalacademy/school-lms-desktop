import React, { useState, useEffect } from "react";
import {
  getFirestore,
  collection,
  getDocs,
  addDoc,
  deleteDoc,
  doc,
  serverTimestamp,
} from "firebase/firestore";
import { getAuth } from "firebase/auth";
import Swal from "sweetalert2";
import { FaUserCircle, FaTrashAlt, FaUndo } from "react-icons/fa";

const db = getFirestore();
const auth = getAuth();

const months = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December"
];

const predefinedItems = {
  registrationFee: "R500",
  schoolFees: "",
  uniforms: "",
  stationery: "",
  textbooks: "",
  transport: "",
  aftercare: "",
};

const RecordPayments = () => {
  const [students, setStudents] = useState([]);
  const [search, setSearch] = useState("");
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [selectedItem, setSelectedItem] = useState("");
  const [customItem, setCustomItem] = useState("");
  const [amount, setAmount] = useState("");
  const [paymentType, setPaymentType] = useState("");
  const [paymentItems, setPaymentItems] = useState([]);
  const [existingPayments, setExistingPayments] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [schoolFeesMonth, setSchoolFeesMonth] = useState("");

  useEffect(() => {
    getDocs(collection(db, "students")).then(snapshot => {
      setStudents(snapshot.docs.map(d => ({ id: d.id, ...d.data() })));
    });
  }, []);

  const fetchExistingPayments = async (studentId) => {
    const snap = await getDocs(collection(db, "students", studentId, "payments"));
    setExistingPayments(snap.docs.map(d => ({ id: d.id, ...d.data() })));
  };

  const handleAddItem = () => {
    const isSchoolFees = selectedItem === "schoolFees";
    const finalItem = isSchoolFees ? `schoolFees-${schoolFeesMonth}` : (customItem || selectedItem);

    if (!finalItem || !amount || isNaN(amount) || !paymentType) {
      return Swal.fire("Please fill all fields & select a payment method", "", "warning");
    }

    setPaymentItems(prev => [...prev, {
      item: finalItem,
      amount,
      paymentType,
    }]);

    // Reset fields
    setSelectedItem("");
    setCustomItem("");
    setSchoolFeesMonth("");
    setAmount("");
    setPaymentType("");
  };

  const confirmRemoveNew = async (index) => {
    const result = await Swal.fire({
      title: "Remove this added item?",
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Yes, remove",
      cancelButtonText: "Cancel"
    });
    if (result.isConfirmed) {
      setPaymentItems(items => items.filter((_, i) => i !== index));
    }
  };

  const confirmAndSave = async () => {
    if (paymentItems.length === 0) return;
    const result = await Swal.fire({
      title: "Save payments?",
      icon: "question",
      showCancelButton: true,
      confirmButtonText: "Save",
      cancelButtonText: "Cancel"
    });
    if (!result.isConfirmed) return;

    try {
      const ref = collection(db, "students", selectedStudent.id, "payments");
      await Promise.all(paymentItems.map(p =>
        addDoc(ref, {
          reason: p.item,
          amount: p.amount,
          paymentType: p.paymentType,
          submittedAt: serverTimestamp()
        })
      ));
      await createNotification(`${selectedStudent.learnerDetails?.name} ${selectedStudent.learnerDetails?.surname}`);
      Swal.fire("Saved!", "", "success");
      setPaymentItems([]);
      fetchExistingPayments(selectedStudent.id);
    } catch (err) {
      console.error(err);
      Swal.fire("Error saving payments", err.message, "error");
    }
  };

  const deleteExisting = async (pay) => {
    const { value: pwd } = await Swal.fire({
      title: "Enter admin password to delete",
      input: "password",
      inputPlaceholder: "Password",
      showCancelButton: true,
      inputAttributes: { autocapitalize: "off" }
    });

    if (pwd !== "chantel@22") {
      return Swal.fire("Wrong password", "", "error");
    }

    const confirm = await Swal.fire({
      icon: "warning",
      title: "Delete this payment?",
      showCancelButton: true,
      confirmButtonText: "Yes, delete"
    });

    if (!confirm.isConfirmed) return;

    try {
      await deleteDoc(doc(db, "students", selectedStudent.id, "payments", pay.id));

      // 🔔 Log deletion in notifications
      await createNotification(
        `deleted a payment (${pay.reason}, R${pay.amount}) for ${selectedStudent.learnerDetails?.name} ${selectedStudent.learnerDetails?.surname}`
      );

      Swal.fire("Deleted!", "", "success");
      fetchExistingPayments(selectedStudent.id);
    } catch (err) {
      console.error(err);
      Swal.fire("Error deleting payment", err.message, "error");
    }
  };

  const createNotification = async (studentName) => {
    const user = auth.currentUser;
    if (!user) return;
    const snap = await getDocs(collection(db, "usernames"));
    let username = user.email;
    snap.forEach(d => { if (d.data().email === user.email) username = d.id; });
    await addDoc(collection(db, "notifications"), {
      user: `Admin: ${username}`,
      action: `added payment(s) for ${studentName}`,
      timestamp: serverTimestamp(),
      image: user.photoURL || null,
      read: false
    });
  };

  return (
    <div className="page-container">
      <div className="payment-content-container">
        <h2>Record Payments</h2>
        <div className="search-container">
          <input
            className="search-input"
            placeholder="Search learner by name or reg number..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            onFocus={() => setShowSuggestions(true)}
            onBlur={() => setTimeout(() => setShowSuggestions(false), 200)}
          />
          {showSuggestions && search && (
            <ul className="suggestion-list">
              {students.filter(s =>
                (`${s.learnerDetails?.name} ${s.learnerDetails?.surname}`).toLowerCase().includes(search.toLowerCase()) ||
                s.learnerDetails?.registrationNumber.toLowerCase().includes(search.toLowerCase()) ||
                s.learnerDetails?.grade.toLowerCase().includes(search.toLowerCase())
              ).slice(0,5).map(s => {
                const fn = `${s.learnerDetails.name} ${s.learnerDetails.surname}`;
                return (
                  <li key={s.id} className="suggestion-item"
                    onClick={() => {
                      setSelectedStudent(s);
                      setSearch(fn);
                      setShowSuggestions(false);
                      setSelectedItem("");
                      setCustomItem("");
                      setAmount("");
                      setPaymentType("");
                      setPaymentItems([]);
                      fetchExistingPayments(s.id);
                    }}>
                    <FaUserCircle style={{ marginRight: 8, color: "#555" }} />
                    {fn} – {s.learnerDetails.registrationNumber} ({s.learnerDetails.grade})
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {selectedStudent && (
          <div className="payment-form">
            <h4>
              <span style={{ color:"#800000", fontWeight:"bold" }}>
                Selected:
              </span>{" "}
              {selectedStudent.learnerDetails.name} {selectedStudent.learnerDetails.surname} (
              {selectedStudent.learnerDetails.grade}) – {selectedStudent.learnerDetails.registrationNumber}
            </h4>

            <div className="payment-date-filter-row">
              <select value={selectedItem} onChange={e => setSelectedItem(e.target.value)}>
                <option value="">Select Item</option>
                {Object.keys(predefinedItems).map(key => (
                  <option key={key} value={key} disabled={key==="registrationFee"}>{key}</option>
                ))}
              </select>
              {selectedItem === "schoolFees" ? (
                <select
                  value={schoolFeesMonth}
                  onChange={e => setSchoolFeesMonth(e.target.value)}
                  style={{ minWidth: 150 }}
                >
                  <option value="">-- Select Month --</option>
                  {months.map(m => <option key={m} value={m}>{m}</option>)}
                </select>
              ) : (
                <input
                  type="text"
                  placeholder="Or enter custom item"
                  value={customItem}
                  onChange={e => setCustomItem(e.target.value)}
                />
              )}
              <input
                type="number"
                placeholder="Amount"
                value={amount}
                onChange={e => setAmount(e.target.value)}
              />
              <select
                value={paymentType}
                onChange={e => setPaymentType(e.target.value)}
                style={{ minWidth: 150 }}
              >
                <option value="">-- Select Payment Type --</option>
                <option value="cash">Cash</option>
                <option value="atm">ATM Deposit</option>
                <option value="card">Card Payment at Office</option>
                <option value="online">Online Payment</option>
              </select>
              <button
                className="clear-date-btn"
                style={{ width: 110 }}
                onClick={handleAddItem}
              >
                Add Payment
              </button>
            </div>

            {paymentItems.length > 0 && (
              <div className="monthly-summary">
                <h4 style={{ marginTop:"25px", textAlign:"center" }}>Items to be Recorded</h4>
                <div className="monthly-summary-table-wrapper">
                  <table className="monthly-summary-table">
                    <thead>
                      <tr>
                        <th>Item</th>
                        <th>Amount</th>
                        <th>Payment Type</th>
                        <th>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {paymentItems.map((p,i) => (
                        <tr key={i}>
                          <td>
                            <input
                              type="text"
                              value={p.item}
                              onChange={e => {
                                const u=[...paymentItems]; u[i].item=e.target.value;
                                setPaymentItems(u);
                              }}
                              style={{ width:"100%" }}
                            />
                          </td>
                          <td>
                            <input
                              type="number"
                              value={p.amount}
                              onChange={e => {
                                const u=[...paymentItems]; u[i].amount=e.target.value;
                                setPaymentItems(u);
                              }}
                              style={{ width:"100%" }}
                            />
                          </td>
                          <td>
                            <select
                              value={p.paymentType}
                              onChange={e => {
                                const u=[...paymentItems]; u[i].paymentType=e.target.value;
                                setPaymentItems(u);
                              }}
                              style={{ width:"100%" }}
                            >
                              <option value="">-- Type --</option>
                              <option value="cash">Cash</option>
                              <option value="atm">ATM Deposit</option>
                              <option value="card">Card Payment at Office</option>
                              <option value="online">Online Payment</option>
                            </select>
                          </td>
                          <td>
                            <button
                              title="Remove this item"
                              onClick={() => confirmRemoveNew(i)}
                              style={{
                                background: "transparent",
                                border: "none",
                                cursor: "pointer",
                                color: "#800000"
                              }}
                            >
                              <FaTrashAlt />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div style={{ textAlign:"center", marginTop:10 }}>
                  <button className="save-button" onClick={confirmAndSave}>
                    Save Payments
                  </button>
                </div>
              </div>
            )}

            {existingPayments.length > 0 && (
              <div className="monthly-summary">
                <h4 style={{ marginTop:"25px", textAlign:"center" }}>Existing Payments</h4>
                <div className="monthly-summary-table-wrapper">
                  <table className="monthly-summary-table">
                    <thead>
                      <tr>
                        <th>Reason</th>
                        <th>Amount</th>
                        <th>Type</th>
                        <th>Date</th>
                        <th>Undo</th>
                      </tr>
                    </thead>
                    <tbody>
                      {existingPayments.map(p => (
                        <tr key={p.id}>
                          <td>
                            {p.reason.startsWith("schoolFees-")
                              ? `School Fees (${p.reason.split("-")[1]})`
                              : p.reason}
                          </td>
                          <td>R{p.amount}</td>
                          <td>{p.paymentType}</td>
                          <td>{p.submittedAt?.toDate()?.toLocaleDateString() || "N/A"}</td>
                          <td>
                            <button
                              title="Delete payment"
                              onClick={() => deleteExisting(p)}
                              style={{
                                background: "transparent",
                                border: "none",
                                cursor: "pointer",
                                color: "#800000"
                              }}
                            >
                              <FaUndo />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default RecordPayments;
