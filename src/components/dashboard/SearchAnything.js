// SearchAnything.jsx
import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { collection, getDocs, getFirestore, getDoc, doc } from 'firebase/firestore';
import '../dashboardCSS/SearchAnything.css';
import Swal from 'sweetalert2';

const SearchAnything = () => {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [suggestions, setSuggestions] = useState([]);
  const navigate = useNavigate();
  const db = getFirestore();

  const menuPages = [
    { label: 'Dashboard Home', route: '/dashboard' },
    { label: 'Search Anything', route: '/search' },
    { label: 'Notifications', route: '/notifications' },
    { label: 'Activity Log', route: '/activity-log' },
    { label: 'Add Users', route: '/add-users' },
    { label: 'Assign Roles', route: '/assign-roles' },
    { label: 'View Users', route: '/view-users' },
    { label: 'Reset Passwords', route: '/reset-passwords' },
    { label: 'Add New Teacher', route: '/add-teacher' },
    { label: 'View All Teachers', route: '/view-teachers' },
    { label: 'Teacher Details', route: '/teacher-details' },
    { label: 'Pending Teacher Deletions', route: '/pending-teacher-deletions' },
    { label: 'Register Learner', route: '/register-learner' },
    { label: 'Edit Details', route: '/edit-learner' },
    { label: 'View Learners', route: '/view-learners' },
    { label: 'Promote Learners', route: '/promote-learners' },
    { label: 'Pending Deletions', route: '/pending-deletions' },
    { label: 'Learners Parents', route: '/learners-parents' },
    { label: 'Export Data', route: '/export-learners' },
    { label: 'Pending applications', route: '/pending-applications' },
    { label: 'Accept / Reject applications', route: '/accept-reject' },
    { label: 'Send confirmation emails', route: '/send-emails' },
    { label: 'View Payments', route: '/payments' },
    { label: 'Generate Invoices', route: '/generate-invoices' },
    { label: 'Record Payments', route: '/record-payments' },
    { label: 'Outstanding Balances', route: '/outstanding-balances' },
    { label: 'Financial Reports', route: '/financial-reports' },
    { label: 'Online Payments', route: '/online-payments' },
    { label: 'Register Employee', route: '/register-employee' },
    { label: 'Employee Details', route: '/employee-details' },
    { label: 'All Employees', route: '/all-employees' },
    { label: 'Pending Employee Deletions', route: '/pending-employee-deletions' },
    { label: 'Edit Timetables', route: '/edit-timetable' },
    { label: 'View Timetables', route: '/view-timetables' },
    { label: 'School Activities', route: '/school-activities' },
    { label: 'Calendar Events', route: '/calendar-events' },
    { label: 'Assign Subjects', route: '/assign-subjects' },
    { label: 'Subjects & Classes', route: '/subjects-classes' },
    { label: 'Upload Materials', route: '/upload-materials' },
    { label: 'Manage Results', route: '/manage-results' },
    { label: 'Performance Reports', route: '/performance-reports' },
    { label: 'Assessments', route: '/assessments' },
    { label: 'Printable Reports', route: '/print-reports' },
    { label: 'Export Reports', route: '/export-reports' },
    { label: 'Chat', route: '/chat' },
    { label: 'Send Messages', route: '/send-messages' },
    { label: 'Announcements', route: '/announcements' },
    { label: 'Notice Board', route: '/noticeboard' },
    { label: 'Compose Email', route: '/compose-email' },
    { label: 'Inbox', route: '/inbox' },
    { label: 'Chart', route: '/chart' },
    { label: 'Calculator', route: '/calculator' },
    { label: 'StopWatch', route: '/stopwatch' },
    { label: 'Note Book', route: '/notebook' },
    { label: 'Food Menu', route: '/food-menu' },
    { label: 'Food Details', route: '/food-details' },
    { label: 'Gallery', route: '/gallery' },
    { label: 'File Manager', route: '/file-manager' },
    { label: 'Parent Login', route: '/parent-login' },
    { label: 'App Settings', route: '/app-settings' },
    { label: 'General Settings', route: '/general-settings' },
    { label: 'Admin Profile', route: '/admin-profile' },
    { label: 'Security Settings', route: '/security-settings' }
  ];

  const collections = [
    { name: 'students', label: 'Student' },
    { name: 'teachers', label: 'Teacher' },
    { name: 'employees', label: 'Employee' },
    { name: 'notes', label: 'Note' },
    { name: 'announcements', label: 'Announcement' },
    { name: 'notices', label: 'Notice' },
    { name: 'notifications', label: 'Notification' },
    { name: 'calendarEvents', label: 'Calendar Event' },
    { name: 'timetables', label: 'Timetable' },
    { name: 'foodMenu', label: 'Food Menu Item' },
    { name: 'activityLog', label: 'Activity Log Entry' },
    { name: 'eventChangeLogs', label: 'Event Change Log' },
    { name: 'usernames', label: 'Username' },
    { name: 'users', label: 'User' },
    { name: 'employeeDeletionHistory', label: 'Deleted Employee' },
    { name: 'studentDeletionHistory', label: 'Deleted Student' },
    { name: 'teacherDeletionHistory', label: 'Deleted Teacher' },
    { name: 'system', label: 'System Config' },
    // Optionally include pseudo-subcollections if you use them:
    // { name: 'archived_announcements', label: 'Archived Announcement' },
    // { name: 'pinned_notices', label: 'Pinned Notice' },
    // { name: 'deleted_notes', label: 'Deleted Note' },
  ];

  const menuItemHierarchy = [
    {
      label: 'School Overview',
      items: [
        { label: 'Dashboard Home' },
        { label: 'Search Anything' },
        { label: 'Notifications' },
        { label: 'Activity Log' },
      ],
    },
    {
      label: 'User Management',
      items: [
        { label: 'Add Users' },
        { label: 'Assign Roles' },
        { label: 'View Users' },
        { label: 'Reset Passwords' },
      ],
    },
    {
      label: 'Teacher Management',
      items: [
        { label: 'Add New Teacher' },
        { label: 'View All Teachers' },
        { label: 'Teacher Details' },
        { label: 'Pending Teacher Deletions' },
      ],
    },
    {
      label: 'Learner Management',
      items: [
        { label: 'Register Learner' },
        { label: 'Edit Details' },
        { label: 'View Learners' },
        { label: 'Promote Learners' },
        { label: 'Pending Deletions' },
        { label: 'Learners Parents' },
        { label: 'Export Data' },
      ],
    },
    {
      label: 'Admissions Management',
      items: [
        { label: 'Pending applications' },
        { label: 'Accept / Reject applications' },
        { label: 'Send confirmation emails' },
      ],
    },
    {
      label: 'Finance Management',
      items: [
        { label: 'View Payments' },
        { label: 'Generate Invoices' },
        { label: 'Record Payments' },
        { label: 'Outstanding Balances' },
        { label: 'Financial Reports' },
        { label: 'Online Payments' },
      ],
    },
    {
      label: 'Employee Management',
      items: [
        { label: 'Register Employee' },
        { label: 'Employee Details' },
        { label: 'All Employees' },
        { label: 'Pending Employee Deletions' },
      ],
    },
    {
      label: 'Timetable & Activities',
      items: [
        { label: 'Edit Timetables' },
        { label: 'View Timetables' },
        { label: 'School Activities' },
        { label: 'Calendar Events' },
        { label: 'Assign Subjects' },
      ],
    },
    {
      label: 'Academics',
      items: [
        { label: 'Subjects & Classes' },
        { label: 'Upload Materials' },
        { label: 'Manage Results' },
        { label: 'Performance Reports' },
        { label: 'Assessments' },
      ],
    },
    {
      label: 'Reports & Printing',
      items: [
        { label: 'Printable Reports' },
        { label: 'Export Reports' },
      ],
    },
    {
      label: 'Communication',
      items: [
        { label: 'Chat' },
        { label: 'Send Messages' },
        { label: 'Announcements' },
        { label: 'Notice Board' },
        {
          label: 'Email',
          items: [
            { label: 'Compose Email' },
            { label: 'Inbox' },
          ],
        },
      ],
    },
    {
      label: 'Utilities',
      items: [
        { label: 'Chart' },
        { label: 'Calculator' },
        { label: 'StopWatch' },
        { label: 'Note Book' },
      ],
    },
    {
      label: 'Food',
      items: [
        { label: 'Food Menu' },
        { label: 'Food Details' },
      ],
    },
    {
      label: 'Optional Extras',
      items: [
        { label: 'Gallery' },
        { label: 'File Manager' },
        { label: 'Parent Login' },
        { label: 'App Settings' },
      ],
    },
    {
      label: 'System Settings',
      items: [
        { label: 'General Settings' },
        { label: 'Admin Profile' },
        { label: 'Security Settings' },
      ],
    },
  ];

  const buildPageCategoryMap = (items, parent = '') => {
    const map = {};
    items.forEach(item => {
      if (item.items) {
        const parentLabel = item.label;
        Object.assign(map, buildPageCategoryMap(item.items, parentLabel));
      } else {
        map[item.label] = parent;
      }
    });
    return map;
  };

  const pageToCategoryMap = buildPageCategoryMap(menuItemHierarchy);

  useEffect(() => {
    const runSearch = async () => {
      if (!query.trim()) {
        setResults([]);
        setSuggestions([]);
        return;
      }

      const lowerQuery = query.toLowerCase();
      let searchResults = [];

      const pageMatches = menuPages.filter((page) =>
        page.label.toLowerCase().includes(lowerQuery)
      ).map((item) => ({
        ...item,
        type: `Page - ${pageToCategoryMap[item.label] || 'General'}`,
      }));

      searchResults.push(...pageMatches);
      setSuggestions(pageMatches.map(p => p.label));

      for (const col of collections) {
        try {
          const colRef = collection(db, col.name);
          const snapshot = await getDocs(colRef);
          snapshot.forEach((doc) => {
            const data = doc.data();
            const values = Object.values(data).join(' ').toLowerCase();
            if (values.includes(lowerQuery)) {
              searchResults.push({
                id: doc.id,
                label: data.name || data.title || 'Unnamed',
                type: col.label,
                collection: col.name,
              });
            }
          });
        } catch (error) {
          console.warn(`Failed to fetch from ${col.name}:`, error.message);
          // Optionally log it to an error log
        }
      }

      setResults(searchResults);
    };

    runSearch();
  }, [query]);

  const handleResultClick = (item) => {
    Swal.fire({
      icon: 'info',
      title: 'Direct Access Not Available',
      html: `
        <p>You cannot directly view the details of this item here.</p>
        <p>This search tool is intended to help you locate where information exists in the system.</p>
        <p><strong>Please navigate manually</strong> to the relevant section using the sidebar or dashboard menu to view or manage the item.</p>
      `,
      confirmButtonText: 'Okay',
      confirmButtonColor: '#6b1c1c'
    });
  };

  return (
    <div className="search-anything-container">
      <h2>🔍 Search Anything</h2>
      <input
        type="text"
        placeholder="Search for pages, students, teachers, etc..."
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        className="search-input"
        list="suggestions"
      />
      <datalist id="suggestions">
        {suggestions.map((s, i) => <option key={i} value={s} />)}
      </datalist>

      {results.length > 0 && (
        <div className="results-container">
          {results.map((item, index) => (
            <div
              key={index}
              className="result-card"
              onClick={() => handleResultClick(item)}
            >
              <strong>{item.label}</strong>
              <span className="result-type">{item.type}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default SearchAnything;
