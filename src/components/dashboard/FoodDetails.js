import React, { useState, useEffect } from 'react';
import '../dashboardCSS/FoodDetails.css';
import { FaUtensils, FaCoffee, FaHamburger, FaPizzaSlice, FaDrumstickBite } from 'react-icons/fa';
import { 
  getFirestore, 
  collection, 
  getDocs,
  doc, 
  getDoc, 
  addDoc, 
  query, 
  where, 
  serverTimestamp } from 'firebase/firestore';
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import Swal from "sweetalert2";
import { getAuth } from "firebase/auth";

const db = getFirestore();
const auth = getAuth();

const getCategoryIcon = (type) => {
  switch (type) {
    case 'Breakfast':
      return <FaCoffee className="category-icon" />;
    case 'Lunch':
      return <FaPizzaSlice className="category-icon" />;
    case 'Snacks':
      return <FaHamburger className="category-icon" />;
    case 'Dinner':
      return <FaDrumstickBite className="category-icon" />;
    default:
      return null;
  }
};

const FoodDetails = () => {
  const [allFoods, setAllFoods] = useState([]);
  const [filteredFoods, setFilteredFoods] = useState([]);
  const [categoryFilter, setCategoryFilter] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  useEffect(() => {
    const fetchFoods = async () => {
      try {
        const querySnapshot = await getDocs(collection(db, 'foodMenu'));
        const data = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        setAllFoods(data);
        setFilteredFoods(data);
      } catch (error) {
        console.error('Failed to fetch food data:', error);
      }
    };

    fetchFoods();
  }, []);

  useEffect(() => {
    const filtered = categoryFilter
      ? allFoods.filter(food => food.foodType === categoryFilter)
      : allFoods;

    setFilteredFoods(filtered);
    setCurrentPage(1); // Reset to first page on filter change
  }, [categoryFilter, allFoods]);

  const totalPages = Math.ceil(filteredFoods.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const currentFoods = filteredFoods.slice(startIndex, startIndex + itemsPerPage);

  const handlePageChange = (direction) => {
    if (direction === 'prev' && currentPage > 1) {
      setCurrentPage(currentPage - 1);
    } else if (direction === 'next' && currentPage < totalPages) {
      setCurrentPage(currentPage + 1);
    }
  };

  const capitalize = (txt) => txt.charAt(0).toUpperCase() + txt.slice(1);

  const exportFoodDetails = async () => {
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
      docPDF.text("Shermitex Food Menu", 14, 20);
      docPDF.setFontSize(12);

      const rows = currentFoods.map((item, index) => [
        index + 1,
        item.day,
        item.foodType,
        item.itemName,
        item.timestamp?.toDate().toLocaleDateString() || "N/A",
      ]);

      docPDF.autoTable({
        head: [["#", "Day", "Category", "Item", "Date Added"]],
        body: rows,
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

  return (
    <div className="food-details-wrapper">
      <div className="food-details-container">
        <h2><FaUtensils className="label-icon" /> Shermitex Global - Food Details</h2>

        {/* Filter Dropdown */}
        <div className="category-filter">
          <select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)}>
            <option value="">All Categories</option>
            <option value="Breakfast">Breakfast</option>
            <option value="Lunch">Lunch</option>
            <option value="Snacks">Snacks</option>
            <option value="Dinner">Dinner</option>
          </select>
        </div>

        {/* Table */}
        <div className="food-table">
          <table className="learners-table">
            <thead>
              <tr>
                <th>#</th>
                <th>Day</th>
                <th>Category</th>
                <th>Item</th>
                <th>Date Added</th>
              </tr>
            </thead>
            <tbody>
              {currentFoods.length > 0 ? (
                currentFoods.map((item, index) => (
                  <tr key={item.id}>
                    <td>{startIndex + index + 1}</td>
                    <td>{item.day}</td>
                    <td>{getCategoryIcon(item.foodType)} {item.foodType}</td>
                    <td>{item.itemName}</td>
                    <td>{item.timestamp?.toDate().toLocaleDateString() || 'N/A'}</td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="5" style={{ textAlign: 'center' }}>No food data available.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Controls */}
        <div className="pagination-controls">
          <button onClick={() => handlePageChange('prev')} disabled={currentPage === 1}>
            Prev
          </button>
          <span>Page {currentPage} of {totalPages}</span>
          <button onClick={() => handlePageChange('next')} disabled={currentPage === totalPages}>
            Next
          </button>
        </div>

        {/* Export Button */}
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
              onClick={exportFoodDetails}
            >
              📄 Export Menu
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default FoodDetails;
