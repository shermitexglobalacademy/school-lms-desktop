import React, { useEffect, useState } from "react";
import { getFirestore, collection, getDocs } from "firebase/firestore";
import { getAuth } from "firebase/auth";
import jsPDF from "jspdf";
import "jspdf-autotable";
import Swal from "sweetalert2";
import { Bar, Pie } from "react-chartjs-2";
import {
  Chart as ChartJS,
  BarElement,
  CategoryScale,
  LinearScale,
  ArcElement,
  Tooltip,
  Legend
} from "chart.js";
ChartJS.register(BarElement, CategoryScale, LinearScale, ArcElement, Tooltip, Legend);

const FinancialReports = () => {
  const db = getFirestore();
  const auth = getAuth();

  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear().toString());
  const [selectedMonth, setSelectedMonth] = useState("All");
  const [showPie, setShowPie] = useState(false);

  const [totalsByMonth, setTotalsByMonth] = useState({});
  const [totalsByType, setTotalsByType] = useState({});
  const [totalsByGrade, setTotalsByGrade] = useState({});

  const monthLabels = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"
  ];

  useEffect(() => {
    const fetchPayments = async () => {
      const studentsRef = collection(db, "students");
      const studentsSnap = await getDocs(studentsRef);

      const monthTotals = {};
      const typeTotals = {};
      const gradeTotals = {};

      for (const studentDoc of studentsSnap.docs) {
        const stu = studentDoc.data();
        const grade = stu.learnerDetails?.grade || "Unknown";

        const paymentsRef = collection(db, "students", studentDoc.id, "payments");
        const paymentsSnap = await getDocs(paymentsRef);

        paymentsSnap.forEach((paymentDoc) => {
          const p = paymentDoc.data();
          const date = p.submittedAt?.toDate?.();

          if (!date) return;
          const year = date.getFullYear().toString();
          const monthName = monthLabels[date.getMonth()];
          const feeType = p.reason || "Unknown";

          if (year !== selectedYear) return;
          if (selectedMonth !== "All" && monthName !== selectedMonth) return;

          const key = `${monthName}`;
          const amount = Number(p.amount || 0);

          // By month
          monthTotals[key] = (monthTotals[key] || 0) + amount;

          // By fee type
          const typeKey = feeType.toLowerCase().trim();
          typeTotals[typeKey] = (typeTotals[typeKey] || 0) + amount;

          // By grade
          gradeTotals[grade] = (gradeTotals[grade] || 0) + amount;
        });
      }

      setTotalsByMonth(monthTotals);
      setTotalsByType(typeTotals);
      setTotalsByGrade(gradeTotals);
    };

    fetchPayments();
  }, [selectedYear, selectedMonth]);

  const handleExportPDF = async () => {
    const { value: pwd } = await Swal.fire({
      title: "Enter admin password to export",
      input: "password",
      inputPlaceholder: "Password",
      showCancelButton: true
    });

    if (pwd !== "chantel@22") {
      return Swal.fire("Wrong password", "", "error");
    }

    const confirm = await Swal.fire({
      icon: "question",
      title: "Export Financial Report?",
      text: "This will generate a PDF with income breakdown for the selected month/year.",
      showCancelButton: true,
      confirmButtonText: "Export"
    });

    if (!confirm.isConfirmed) return;

    const doc = new jsPDF();
    doc.setFontSize(14);
    doc.text(`Financial Report - ${selectedMonth} ${selectedYear}`, 14, 15);

    // Monthly Totals
    doc.setFontSize(12);
    doc.text("Income by Month", 14, 25);
    const monthTable = Object.entries(totalsByMonth).map(([month, total]) => [month, `R${total.toFixed(2)}`]);
    doc.autoTable({
      head: [["Month", "Total Collected"]],
      body: monthTable,
      startY: 30
    });

    // Fee Type Breakdown
    doc.text("Income Breakdown by Fee Type", 14, doc.lastAutoTable.finalY + 10);
    const typeTable = Object.entries(totalsByType).map(([type, total]) => [
      type.charAt(0).toUpperCase() + type.slice(1),
      `R${total.toFixed(2)}`
    ]);
    doc.autoTable({
      head: [["Fee Type", "Total Collected"]],
      body: typeTable,
      startY: doc.lastAutoTable.finalY + 15
    });

    // Grade Breakdown
    doc.text("Income Breakdown by Grade", 14, doc.lastAutoTable.finalY + 10);
    const gradeTable = Object.entries(totalsByGrade).map(([grade, total]) => [grade, `R${total.toFixed(2)}`]);
    doc.autoTable({
      head: [["Grade", "Total Collected"]],
      body: gradeTable,
      startY: doc.lastAutoTable.finalY + 15
    });

    doc.save("financial_report.pdf");
  };

  return (
    <div className="page-container">
      <div className="payment-content-container">
      <h2>📊 Financial Reports</h2>

      <div className="filter-row">
        <label>Select Year: </label>
        <select value={selectedYear} onChange={(e) => setSelectedYear(e.target.value)}>
          {[2023, 2024, 2025].map(y => (
            <option key={y} value={y}>{y}</option>
          ))}
        </select>

        <label>Select Month: </label>
        <select value={selectedMonth} onChange={(e) => setSelectedMonth(e.target.value)}>
          <option value="All">All</option>
          {monthLabels.map(m => (
            <option key={m} value={m}>{m}</option>
          ))}
        </select>

        <button className="edit-button" onClick={handleExportPDF}>📄 Export to PDF</button>
      </div>

      <div className="chart-section" style={{ marginTop: "30px" }}>
        <h4>Income by Month</h4>
        <Bar
          data={{
            labels: Object.keys(totalsByMonth),
            datasets: [{
              label: "Total Collected (R)",
              data: Object.values(totalsByMonth),
              backgroundColor: "rgba(75,192,192,0.6)"
            }]
          }}
          options={{
            responsive: true,
            scales: {
              y: {
                beginAtZero: true,
                ticks: { callback: value => `R${value}` }
              }
            }
          }}
        />
      </div>

      <div className="chart-section" style={{ marginTop: "40px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <h4>Pie Chart – Fee Type Distribution</h4>
          <button
            onClick={() => setShowPie(prev => !prev)}
            className="edit-button"
            style={{ height: "30px", fontSize: "13px" }}
          >
            {showPie ? "Hide Pie Chart" : "Show Pie Chart"}
          </button>
        </div>

        {showPie && (
          <div
            style={{
              width: "700px",
              height: "500px",
              margin: "0 auto",
              position: "relative"
            }}
          >
            <Pie
              data={{
                labels: Object.keys(totalsByType),
                datasets: [
                  {
                    data: Object.values(totalsByType),
                    backgroundColor: [
                      "#4bc0c0", "#ff6384", "#ffcd56", "#36a2eb", "#9966ff", "#ff9f40"
                    ]
                  }
                ]
              }}
              options={{
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                  legend: {
                    position: "bottom",
                    labels: {
                      boxWidth: 20,
                      padding: 15
                    }
                  }
                }
              }}
            />
          </div>
        )}
      </div>

      <div className="income-breakdown" style={{ marginTop: "40px" }}>
        <h4>Income Breakdown by Fee Type</h4>
        <table className="payments-table">
          <thead>
            <tr>
              <th>Fee Type</th>
              <th>Total Collected</th>
            </tr>
          </thead>
          <tbody>
            {Object.entries(totalsByType).map(([type, amount]) => (
              <tr key={type}>
                <td>{type.charAt(0).toUpperCase() + type.slice(1)}</td>
                <td>R{amount.toFixed(2)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="income-breakdown" style={{ marginTop: "40px" }}>
        <h4>Income Breakdown by Grade</h4>
        <table className="payments-table">
          <thead>
            <tr>
              <th>Grade</th>
              <th>Total Collected</th>
            </tr>
          </thead>
          <tbody>
            {Object.entries(totalsByGrade).map(([grade, amount]) => (
              <tr key={grade}>
                <td>{grade}</td>
                <td>R{amount.toFixed(2)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
    </div>
  );
};

export default FinancialReports;
