import React, { useState, useEffect } from 'react';
import '../dashboardCSS/FoodMenu.css';
import { FaUtensils, FaPlusCircle, FaSave } from 'react-icons/fa';
import { FaClockRotateLeft } from 'react-icons/fa6';
import Swal from 'sweetalert2';
import {
  getFirestore,
  collection,
  addDoc,
  getDocs,
  serverTimestamp,
  query,
  doc,
  getDoc,
  where,
  Timestamp,
} from 'firebase/firestore';
import { getAuth } from 'firebase/auth';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

const db = getFirestore();
const auth = getAuth();


const FoodMenu = () => {
  const [menuItems, setMenuItems] = useState([{ foodType: '', itemName: '', day: '' }]);
  const [allMenus, setAllMenus] = useState([]);
  const [showHistory, setShowHistory] = useState(false);
  const [filters, setFilters] = useState({ day: '', type: '' });
  const [currentPage, setCurrentPage] = useState(1);
  const learnersPerPage = 10;

  // ✅ Define filteredMenus first
  const filteredMenus = allMenus.filter((item) => {
    const matchDay = filters.day ? item.day === filters.day : true;
    const matchType = filters.type ? item.foodType === filters.type : true;
    return matchDay && matchType;
  });

  // ✅ Now filteredMenus is safe to use
  const totalPages = Math.ceil(filteredMenus.length / learnersPerPage) || 1;

  const handleChange = (index, field, value) => {
    const updatedItems = [...menuItems];
    updatedItems[index][field] = value;
    setMenuItems(updatedItems);
  };

  const handlePageChange = (direction) => {
    if (direction === 'prev' && currentPage > 1) {
      setCurrentPage(currentPage - 1);
    } else if (direction === 'next' && currentPage < totalPages) {
      setCurrentPage(currentPage + 1);
    }
  };

  const addItemRow = () => {
    setMenuItems([...menuItems, { foodType: '', itemName: '', day: '' }]);
  };

  const handleSaveMenu = async () => {
    const confirm = await Swal.fire({
      title: 'Save Food Menu?',
      text: 'This will update the food menu.',
      icon: 'question',
      showCancelButton: true,
      confirmButtonText: 'Yes, save it!',
    });

    if (!confirm.isConfirmed) return;

    try {
      const menuRef = collection(db, 'foodMenu');

      for (const item of menuItems) {
        if (item.foodType && item.itemName && item.day) {
          await addDoc(menuRef, {
            ...item,
            foodType: capitalizeWords(item.foodType),
            itemName: capitalizeWords(item.itemName),
            day: capitalizeWords(item.day),
            timestamp: serverTimestamp(),
          });
        }
      }

      await createNotification('Food Menu');
      Swal.fire('Success!', 'Food menu saved successfully.', 'success');
      fetchMenuItems();
    } catch (error) {
      console.error('Failed to save menu:', error);
      Swal.fire('Error', 'Something went wrong while saving.', 'error');
    }
  };

  const fetchMenuItems = async () => {
    const snapshot = await getDocs(collection(db, 'foodMenu'));
    const sorted = snapshot.docs
      .map(doc => ({ id: doc.id, ...doc.data() }))
      .sort((a, b) => b.timestamp?.seconds - a.timestamp?.seconds);
    setAllMenus(sorted);
  };

  useEffect(() => {
    fetchMenuItems();
  }, []);

  const createNotification = async (context) => {
    const user = auth.currentUser;
    if (!user) return;

    const userDoc = await getDoc(doc(db, 'users', user.uid));
    const role = userDoc.exists() ? userDoc.data()?.role : 'user';

    let username = 'Unknown User';

    try {
      const usernamesQuery = query(collection(db, 'usernames'), where('email', '==', user.email));
      const usernameSnapshot = await getDocs(usernamesQuery);

      if (!usernameSnapshot.empty) {
        username = usernameSnapshot.docs[0].id;
      } else {
        username = user.displayName || user.email;
      }
    } catch (error) {
      console.warn('Username fetch error:', error);
      username = user.displayName || user.email || 'Unknown User';
    }

    try {
      await addDoc(collection(db, 'notifications'), {
        user: `${capitalize(role)}: ${username}`,
        action: `updated the ${context}`,
        timestamp: serverTimestamp(),
        image: user.photoURL || null,
        read: false,
      });
    } catch (error) {
      console.error('Notification error:', error);
    }
  };

  const capitalize = (text) => text.charAt(0).toUpperCase() + text.slice(1);
  const capitalizeWords = (text) =>
    text.replace(/\b\w+/g, (word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase());

  // const filteredMenus = allMenus.filter((item) => {
  //   const dayMatch = filters.day ? item.day?.toLowerCase() === filters.day.toLowerCase() : true;
  //   const typeMatch = filters.type ? item.foodType?.toLowerCase() === filters.type.toLowerCase() : true;
  //   return dayMatch && typeMatch;
  // });

  const handleDelete = (index) => {
    setMenuItems((prevItems) => prevItems.filter((_, i) => i !== index));
  };

  const exportFoodMenu = async () => {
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
      docPDF.text("Shermitex School Food Menu", 14, 20);
      docPDF.setFontSize(12);

      const visibleRows = filteredMenus
        .slice((currentPage - 1) * learnersPerPage, currentPage * learnersPerPage)
        .map((item, index) => [
          (currentPage - 1) * learnersPerPage + index + 1,
          item.day,
          item.foodType,
          item.itemName,
          item.timestamp?.toDate().toLocaleDateString() || "N/A",
        ]);

      docPDF.autoTable({
        head: [["#", "Day", "Type", "Item", "Date Added"]],
        body: visibleRows,
        startY: 30,
        styles: { fontSize: 10 },
      });

      docPDF.save("FoodMenu.pdf");
      await createNotification("exported food menu");
      Swal.fire("Exported!", "PDF exported successfully.", "success");
    } catch (err) {
      console.error("Export error:", err);
      Swal.fire("Error", "Failed to generate PDF.", "error");
    }
  };

  return (
    <div className="food-menu-wrapper">
      <div className="food-menu-container">
        <h2>
          <FaUtensils className="label-icon" />Shermitex Global - School Food Menu
        </h2>

        {/* Filters */}
        <div className="menu-row filter-row">
          <select
            value={filters.day}
            onChange={(e) => setFilters({ ...filters, day: e.target.value })}
            className="filter-select"
          >
            <option value="">Filter by Day</option>
            <option value="Monday">Monday</option>
            <option value="Tuesday">Tuesday</option>
            <option value="Wednesday">Wednesday</option>
            <option value="Thursday">Thursday</option>
            <option value="Friday">Friday</option>
            <option value="Saturday">Saturday</option>
            <option value="Sunday">Sunday</option>
          </select>

          <select
            value={filters.type}
            onChange={(e) => setFilters({ ...filters, type: e.target.value })}
            className="filter-select"
          >
            <option value="">Filter by Type</option>
            <option value="Breakfast">Breakfast</option>
            <option value="Lunch">Lunch</option>
            <option value="Snacks">Snacks</option>
          </select>
        </div>

        {/* Input Rows */}
        {menuItems.map((item, index) => (
          <div key={index} className="menu-row">
            <select
              value={item.foodType}
              onChange={(e) => handleChange(index, 'foodType', e.target.value)}
              className="menu-select"
            >
              <option value="">Select Food Type</option>
              <option>Breakfast</option>
              <option>Lunch</option>
              <option>Snacks</option>
              <option>Dinner</option>
            </select>

            <input
              type="text"
              placeholder="Item Name (e.g. Eggs & Toast)"
              value={item.itemName}
              onChange={(e) => handleChange(index, 'itemName', e.target.value)}
            />

            <select
              value={item.day}
              onChange={(e) => handleChange(index, 'day', e.target.value)}
              className="menu-select"
            >
              <option value="">Select Day</option>
              <option>Monday</option>
              <option>Tuesday</option>
              <option>Wednesday</option>
              <option>Thursday</option>
              <option>Friday</option>
              <option>Saturday</option>
              <option>Sunday</option>
            </select>

            <button
              className="delete-row-btn"
              onClick={() => handleDelete(index)}
              title="Delete Item"
              type="button"
            >
              &times;
            </button>
          </div>
        ))}

        <div className="menu-header-buttons">
          <div className="left-buttons">
            <button className="add-item-btn" onClick={addItemRow}>
              <FaPlusCircle className="btn-icon" /> Add Item
            </button>

            <button className="view-history-btn" onClick={() => setShowHistory(!showHistory)}>
              <FaClockRotateLeft className="btn-icon" /> {showHistory ? 'Hide' : 'View'} History
            </button>
          </div>

          <button className="save-menu-btn" onClick={handleSaveMenu}>
            <FaSave className="btn-icon" /> Save Menu
          </button>
        </div>

        {/* Table View */}
        {showHistory && (
          <>
            <div className="menu-table">
              <table className="learners-table">
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Day</th>
                    <th>Food Type</th>
                    <th>Item Name</th>
                    <th>Date Added</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredMenus
                    .slice((currentPage - 1) * learnersPerPage, currentPage * learnersPerPage)
                    .map((item, index) => (
                      <tr key={item.id}>
                        <td>{(currentPage - 1) * learnersPerPage + index + 1}</td>
                        <td>{item.day}</td>
                        <td>{item.foodType}</td>
                        <td>{item.itemName}</td>
                        <td>{item.timestamp?.toDate().toLocaleDateString()}</td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>

            <div style={{ textAlign: "center", marginTop: "20px" }}>
              <div style={{ display: "inline-flex", gap: "10px" }}>
                <button
                  className="edit-button"
                  style={{ width: "160px", height: "36px" }}
                  onClick={() => window.print()}
                >
                  🖨️ Print Menu
                </button>

                <button
                  className="edit-button"
                  style={{ width: "160px", height: "36px" }}
                  onClick={exportFoodMenu}
                >
                  📄 Export Menu
                </button>
              </div>
            </div>

            <div className="pagination-controls">
              <button onClick={() => handlePageChange('prev')} disabled={currentPage === 1}>
                Prev
              </button>
              <span>Page {currentPage} of {totalPages}</span>
              <button onClick={() => handlePageChange('next')} disabled={currentPage === totalPages}>
                Next
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default FoodMenu;
