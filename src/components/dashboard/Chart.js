import React from 'react';
import {
  BarChart, Bar, LineChart, Line, PieChart, Pie, Cell,
  XAxis, YAxis, Tooltip, Legend, ResponsiveContainer
} from 'recharts';
import '../dashboardCSS/ChartPage.css';

const dummyGrades = [
  { grade: 'A', count: 30 },
  { grade: 'B', count: 45 },
  { grade: 'C', count: 60 },
  { grade: 'D', count: 20 },
  { grade: 'F', count: 10 }
];

const subjectTrends = [
  { term: 'Term 1', Math: 65, English: 70 },
  { term: 'Term 2', Math: 68, English: 72 },
  { term: 'Term 3', Math: 75, English: 78 },
  { term: 'Term 4', Math: 80, English: 85 }
];

const attendanceData = [
  { week: 'Week 1', attendance: 92 },
  { week: 'Week 2', attendance: 89 },
  { week: 'Week 3', attendance: 95 },
  { week: 'Week 4', attendance: 90 }
];

const feeCollection = [
  { name: 'Collected', value: 700000 },
  { name: 'Outstanding', value: 300000 }
];

const COLORS = ['#0088FE', '#FF8042'];

const ChartCard = ({ title, children }) => (
  <div className="chart-card">
    <h4 className="chart-title">{title}</h4>
    <div className="chart-content">{children}</div>
  </div>
);

const ChartPage = () => {
  return (
    <div className="chart-page-container">
      <div className="chart-grid">
        <ChartCard title="Grade Distribution">
          <ResponsiveContainer width="100%" height={250}>
            <BarChart data={dummyGrades}>
              <XAxis dataKey="grade" />
              <YAxis />
              <Tooltip />
              <Bar dataKey="count" fill="#8884d8" />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Subject Performance (Math & English)">
          <ResponsiveContainer width="100%" height={250}>
            <LineChart data={subjectTrends}>
              <XAxis dataKey="term" />
              <YAxis />
              <Tooltip />
              <Legend />
              <Line type="monotone" dataKey="Math" stroke="#8884d8" />
              <Line type="monotone" dataKey="English" stroke="#82ca9d" />
            </LineChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Weekly Attendance">
          <ResponsiveContainer width="100%" height={250}>
            <BarChart data={attendanceData}>
              <XAxis dataKey="week" />
              <YAxis />
              <Tooltip />
              <Bar dataKey="attendance" fill="#ffc658" />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Fee Collection Status">
          <ResponsiveContainer width="100%" height={250}>
            <PieChart>
              <Pie
                data={feeCollection}
                dataKey="value"
                nameKey="name"
                cx="50%"
                cy="50%"
                outerRadius={80}
                label
              >
                {feeCollection.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>
    </div>
  );
};

export default ChartPage;
