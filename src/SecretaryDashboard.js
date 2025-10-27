import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { signOut, onAuthStateChanged } from 'firebase/auth';
import { getAuth } from 'firebase/auth';
import { getFirestore, collection, onSnapshot, updateDoc, doc,
  getDocs, query, orderBy, limit, addDoc, Timestamp, where, getDoc
 } from 'firebase/firestore';
import { auth, db } from './firebase';
// import calendar
import Calendar from 'react-calendar';
import 'react-calendar/dist/Calendar.css';
import Swal from 'sweetalert2';
// import SecretaryDashboard css
import './AdminDashboard.css';
// import icons
import {
  FaChevronDown, FaUserCog, FaUsers, FaSchool, FaMoneyBill, FaBook,
  FaCalendarAlt, FaPrint, FaCogs, FaEnvelope, FaImage, FaUtensils, FaTools,
  FaTh, FaArrowRight, FaSearch, FaThLarge, FaMoon, FaSun, FaSignOutAlt,
  FaBell, FaCog, FaUserCircle, FaUser, FaChalkboardTeacher, FaClipboardCheck,
  FaUserPlus, FaUserEdit, FaUserGraduate, FaTrash, FaFileExport, FaEnvelopeOpen,
  FaFileInvoice, FaRegCreditCard, FaBalanceScale, FaChartBar, FaPaypal, FaCoins,
  FaClock, FaClipboardList, FaTasks, FaBox, FaFolderOpen, FaChartPie, FaCalendar,
  FaCalculator, FaStopwatch, FaStickyNote, FaImages, FaChalkboard, FaUserShield,
  FaEdit, FaUpload, FaComments, FaBullhorn, FaInbox, FaInfoCircle, FaLock, FaTrashAlt,
  FaEnvelopeOpenText, FaUserCheck
} from 'react-icons/fa';
import { Line } from "react-chartjs-2";
import {
  Chart as ChartJS,
  LineElement,
  CategoryScale,
  LinearScale,
  PointElement,
  Tooltip,
  Legend,
} from "chart.js";
// import sidebar items menu
import RegisterLearner from './components/dashboard/RegisterLearner';
import ActivityLog from './components/dashboard/ActivityLog';
import AddUsers from './components/dashboard/AddUsers';
import AdminProfile from './components/dashboard/AdminProfile';
import Announcements from './components/dashboard/Announcements';
import AppSettings from './components/dashboard/AppSettings';
import Assessments from './components/dashboard/Assessments';
import AssignRoles from './components/dashboard/AssignRoles';
import AssignSubjects from './components/dashboard/AssignSubjects';
import Calculator from './components/dashboard/Calculator';
import CalendarEvents from './components/dashboard/CalendarEvents';
import Chart from './components/dashboard/Chart';
import Chat from './components/dashboard/Chat';
import ComposeEmail from './components/dashboard/ComposeEmail';
import EditDetails from './components/dashboard/EditDetails';
import EditTimetables from './components/dashboard/EditTimetables';
import Email from './components/dashboard/Email';
// import ExportData from './components/dashboard/ExportData';
import ExportReports from './components/dashboard/ExportReports';
import FileManager from './components/dashboard/FileManager';
import FinancialReports from './components/dashboard/FinancialReports';
import FoodDetails from './components/dashboard/FoodDetails';
import FoodMenu from './components/dashboard/FoodMenu';
import Gallery from './components/dashboard/Gallery';
import GeneralSettings from './components/dashboard/GeneralSettings';
import GenerateInvoices from './components/dashboard/GenerateInvoices';
import Inbox from './components/dashboard/Inbox';
import LearnersParents from './components/dashboard/LearnersParents';
import SchoolActivities from './components/dashboard/SchoolActivities';
import ManageResults from './components/dashboard/ManageResults';
import NoteBook from './components/dashboard/NoteBook';
import NoticeBoard from './components/dashboard/NoticeBoard';
import Notifications from './components/dashboard/Notifications';
import OnlinePayments from './components/dashboard/OnlinePayments';
import OutstandingBalances from './components/dashboard/OutstandingBalances';
import ParentLogin from './components/dashboard/ParentLogin';
import PerformanceReports from './components/dashboard/PerformanceReports';
import PrintableReports from './components/dashboard/PrintableReports';
import PromoteLearners from './components/dashboard/PromoteLearners';
import PendingDeletions from './components/dashboard/PendingDeletions';
import RecordPayments from './components/dashboard/RecordPayments';
import ResetPasswords from './components/dashboard/ResetPasswords';
import SearchAnything from './components/dashboard/SearchAnything';
import SecuritySettings from './components/dashboard/SecuritySettings';
import SendMessages from './components/dashboard/SendMessages';
import StopWatch from './components/dashboard/StopWatch';
import SubjectsAndClasses from './components/dashboard/SubjectsAndClasses';
import UploadMaterials from './components/dashboard/UploadMaterials';
import ViewLearners from './components/dashboard/ViewLearners';
import ViewPayments from './components/dashboard/ViewPayments';
import ViewTimetables from './components/dashboard/ViewTimetables';
import ViewUsers from './components/dashboard/ViewUsers';
import PendingApplications from './components/dashboard/PendingApplications';
import AcceptRejectApplications from './components/dashboard/AcceptRejectApplications';
import SendConfirmationEmails from './components/dashboard/SendConfirmationEmails';
import RegisterEmployee from './components/dashboard/RegisterEmployee';
import EmployeeDetails from './components/dashboard/EmployeeDetails';
import AllEmployees from './components/dashboard/AllEmployees';
import AddNewTeacher from './components/dashboard/AddNewTeacher';
import ViewAllTeachers from './components/dashboard/ViewAllTeachers';
import TeacherDetails from './components/dashboard/TeacherDetails';
import PendingTeacherDeletions from './components/dashboard/PendingTeacherDeletions';
import PendingEmployeeDeletions from './components/dashboard/PendingEmployeeDeletions';
import AssignClasses from './components/dashboard/AssignClasses';
import AllFeesSettings from './components/dashboard/AllFeesSettings';
import AttendanceRegister from './components/dashboard/AttendanceRegister';
import TeacherAttendance from './components/dashboard/TeacherAttendance';
import EmployeeAttendance from './components/dashboard/EmployeeAttendance';
import ParentEnquiries from './components/dashboard/ParentEnquiries';
import Visitors from './components/dashboard/Visitors';

ChartJS.register(LineElement, CategoryScale, LinearScale, PointElement, Tooltip, Legend);

const SecretaryDashboard = () => {
  const [showWelcomePopup, setShowWelcomePopup] = useState(true);
  const [openDropdown, setOpenDropdown] = useState(null);
  const [openSubDropdown, setOpenSubDropdown] = useState(null);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const navigate = useNavigate();
  const [date, setDate] = useState(new Date());
  const [notifications, setNotifications] = useState([]);
  const [recentStudents, setRecentStudents] = useState([]);
  const [totalStudents, setTotalStudents] = useState(0);
  const [hasNew, setHasNew] = useState(false);
  // Recents Icon
  const [recentsOpen, setRecentsOpen] = useState(false);
  const recentsRef = useRef(null);
  const formatIndex = (num) => num.toString().padStart(4, '0');
 
  // const db = getFirestore();
  const authInstance = getAuth();
  const currentUser = authInstance.currentUser;

  const [teachersData, setTeachersData] = useState([]);
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 4;

  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const currentTeachers = teachersData.slice(indexOfFirstItem, indexOfLastItem);

  const totalPages = Math.ceil(teachersData.length / itemsPerPage);

  const [overviewRange, setOverviewRange] = useState("Month");

  const [attendanceData, setAttendanceData] = useState({ labels: [], present: [], absent: [] });
  const [enquiryData, setEnquiryData] = useState({ labels: [], enquiries: [], admissions: [] });
  const [attendanceRange, setAttendanceRange] = useState("Week");
  const [enquiryRange, setEnquiryRange] = useState("Week");
  

  // dashboard & graphs section 
  useEffect(() => {
    const fetchAttendanceData = async () => {
      try {
        const snapshot = await getDocs(collection(db, "attendance"));
        const dailyCounts = {};

        snapshot.forEach((doc) => {
          const data = doc.data();

          // ✅ Handle both timestamp and string date
          if (!data.timestamp && !data.date) return;

          let date;
          if (data.timestamp?.toDate) {
            date = data.timestamp.toDate().toISOString().split("T")[0];
          } else {
            date = data.date;
          }

          // Initialize if not already
          if (!dailyCounts[date]) {
            dailyCounts[date] = { present: 0, absent: 0 };
          }

          // Count attendance
          if (data.status === "Present") {
            dailyCounts[date].present += 1;
          } else if (data.status === "Absent") {
            dailyCounts[date].absent += 1;
          }
        });

        // Sort dates ascending
        const sortedDates = Object.keys(dailyCounts).sort((a, b) => new Date(a) - new Date(b));
        const last7 = sortedDates.slice(-7);

        setAttendanceData({
          labels: last7,
          present: last7.map((d) => dailyCounts[d].present),
          absent: last7.map((d) => dailyCounts[d].absent),
        });
      } catch (error) {
        console.error("Error fetching attendance data:", error);
      }
    };

    const fetchEnquiryData = async () => {
      try {
        const snapshot = await getDocs(collection(db, "parentEnquiries"));
        const dailyCounts = {};

        snapshot.forEach((doc) => {
          const data = doc.data();

          // ✅ Handle both Firestore timestamp and string date
          if (!data.timestamp && !data.date) return;

          let date;
          if (data.timestamp?.toDate) {
            date = data.timestamp.toDate().toISOString().split("T")[0];
          } else {
            date = data.date;
          }

          // Initialize if not already
          if (!dailyCounts[date]) {
            dailyCounts[date] = { enquiries: 0, admissions: 0 };
          }

          // Count all enquiries
          dailyCounts[date].enquiries += 1;

          // Optional: mark admissions if flagged
          if (data.isAdmission === true) {
            dailyCounts[date].admissions += 1;
          }
        });

        // Sort by date ascending
        const sortedDates = Object.keys(dailyCounts).sort((a, b) => new Date(a) - new Date(b));
        const last7 = sortedDates.slice(-7);

        setEnquiryData({
          labels: last7,
          enquiries: last7.map((d) => dailyCounts[d].enquiries),
          admissions: last7.map((d) => dailyCounts[d].admissions),
        });
      } catch (error) {
        console.error("Error fetching enquiries data:", error);
      }
    };

    fetchAttendanceData();
    fetchEnquiryData();
  }, []);

  // school perfomance
  const [feePerformance, setFeePerformance] = useState({
    thisWeekTotal: 0,
    lastWeekTotal: 0,
    thisWeekData: Array(7).fill(0),
    lastWeekData: Array(7).fill(0),
    labels: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"],
  });

  useEffect(() => {
    const fetchFeePerformance = async () => {
      const studentsSnap = await getDocs(collection(db, "students"));
      const allStudents = studentsSnap.docs.map(doc => ({ id: doc.id, ...doc.data() }));

      const now = new Date();
      const startOfThisWeek = new Date(now);
      startOfThisWeek.setDate(now.getDate() - now.getDay());

      const startOfLastWeek = new Date(startOfThisWeek);
      startOfLastWeek.setDate(startOfThisWeek.getDate() - 7);
      const endOfLastWeek = new Date(startOfThisWeek);

      const thisWeekData = Array(7).fill(0);
      const lastWeekData = Array(7).fill(0);
      let thisWeekTotal = 0;
      let lastWeekTotal = 0;

      for (const student of allStudents) {
        const paymentsSnap = await getDocs(collection(db, "students", student.id, "payments"));
        paymentsSnap.forEach(doc => {
          const data = doc.data();
          const amount = Number(data.amount || 0);
          const date = data.submittedAt?.toDate?.();
          if (!date) return;

          const day = date.getDay();

          if (date >= startOfThisWeek) {
            thisWeekData[day] += amount;
            thisWeekTotal += amount;
          } else if (date >= startOfLastWeek && date < endOfLastWeek) {
            lastWeekData[day] += amount;
            lastWeekTotal += amount;
          }
        });
      }

      setFeePerformance({
        labels: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"],
        thisWeekData,
        lastWeekData,
        thisWeekTotal,
        lastWeekTotal,
      });
    };

    fetchFeePerformance();
  }, []);

  // fetch teachers
  useEffect(() => {
    const fetchTeachers = async () => {
      const db = getFirestore();
      const querySnapshot = await getDocs(collection(db, 'teachers'));

      const parsed = querySnapshot.docs.map(doc => {
        const data = doc.data();
        return {
          id: doc.id,
          name: `${data.personalDetails?.firstName || ''} ${data.personalDetails?.lastName || ''}`,
          subject: data.professionalInfo?.subjectsTaught || 'N/A',
          qualification: data.educationDetails?.qualificationName || 'N/A',
          salary: data.otherDetails?.salary || 'N/A', // You may need to add `salary` to your form if not present
        };
    });

    setTeachersData(parsed);
  };

    fetchTeachers();
  }, []);

  // notifications
  useEffect(() => {
    const q = query(collection(db, 'notifications'), orderBy('timestamp', 'desc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const fetched = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setNotifications(fetched);

      // Check if there are unread notifications
      const hasUnread = fetched.some((notif) => !notif.read);
      setHasNew(hasUnread);
    });

    return () => unsubscribe();
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (!user) {
        navigate('/', { replace: true });
      }
    });
  
    return () => unsubscribe();
  }, [navigate]);

  useEffect(() => {
    const fetchRecentStudents = async () => {
      try {
        const studentsRef = collection(db, 'students');

        // Get total count
        const allSnapshot = await getDocs(studentsRef);
        setTotalStudents(allSnapshot.size);

        // Get latest 5 students
        const recentQuery = query(studentsRef, orderBy('submittedAt', 'desc'), limit(5));
        const recentSnapshot = await getDocs(recentQuery);

        const recentList = recentSnapshot.docs.map((doc, idx) => {
          const data = doc.data().learnerDetails || {}; // get learnerDetails safely

          return {
            id: doc.id,
            fullName: `${data.name || ''} ${data.surname || ''}`.trim(),
            grade: data.grade || 'N/A',
            // index: allSnapshot.docs.findIndex(d => d.id === doc.id) + 1,
          };
        });

        setRecentStudents(recentList);
      } catch (err) {
        console.error('Error fetching students:', err);
      }
    };

    if (recentsOpen) {
      fetchRecentStudents();
    }
  }, [recentsOpen]);

  const handleOpenDropdown = async () => {
    setNotificationsOpen((prev) => !prev);

    // Mark all unread notifications as read
    const unread = notifications.filter((n) => !n.read);
    const updates = unread.map((n) =>
      updateDoc(doc(db, 'notifications', n.id), { read: true })
    );

    await Promise.all(updates);
    setHasNew(false); // stop the blinking
  };

  const handleOk = () => {
    setShowWelcomePopup(false);
    navigate('/secretary-dashboard');
  };

  const toggleDropdown = (section) => {
    setOpenDropdown(openDropdown === section ? null : section);
    setOpenSubDropdown(null);
  };

  const toggleSubDropdown = (label) => {
    setOpenSubDropdown(openSubDropdown === label ? null : label);
  };

  const handleSidebarToggle = () => {
    setSidebarCollapsed(prev => !prev);
  };

  // switch dark mode
  const [darkMode, setDarkMode] = useState(false);

  const handleDarkModeToggle = () => {
    if (!darkMode) {
      // switching to dark mode
      Swal.fire({
        title: 'Are you sure?',
        text: 'Switching to dark mode may affect some pages with white texts and paragraphs.',
        icon: 'warning',
        showCancelButton: true,
        confirmButtonText: 'Switch anyway',
        cancelButtonText: 'Stay in white mode',
        reverseButtons: true, // Aligns buttons: confirm left, cancel right
      }).then((result) => {
        if (result.isConfirmed) {
          setDarkMode(true);
        }
      });
    } else {
      // switching to light mode, no prompt
      setDarkMode(false);
    }
  };

  // autoclose dropdown
  const profileRef = useRef(null);

  // profile dropdown
  const [profileDropdownOpen, setProfileDropdownOpen] = useState(false);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (profileRef.current && !profileRef.current.contains(event.target)) {
        setProfileDropdownOpen(false);
      }
    };
  
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  // notifications dropdown
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const notificationsRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (notificationsRef.current && !notificationsRef.current.contains(event.target)) {
        setNotificationsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // search icon drop down
  const [searchOpen, setSearchOpen] = useState(false);
  const searchRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (searchRef.current && !searchRef.current.contains(event.target)) {
        setSearchOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  // Recents Icon
  // const [recentsOpen, setRecentsOpen] = useState(false);
  // const recentsRef = useRef(null);

  const [counts, setCounts] = useState({
    students: 0,
    attendance: 0,
    parentEnquiries: 0,
    visitors: 0,
    events: 0,
  });

  const [animatedCounts, setAnimatedCounts] = useState({
    students: '0000',
    attendance: '0000',
    parentEnquiries: '0000',
    visitors: '0000',
    events: '0000',
  });

  // ✅ Fetch real-time widget data for Secretary Dashboard
  useEffect(() => {
    const db = getFirestore();

    // 🧮 Students count
    const unsubStudents = onSnapshot(collection(db, 'students'), (snapshot) => {
      setCounts((prev) => ({ ...prev, students: snapshot.size }));
    });

    // 🗓️ Events count
    const unsubEvents = onSnapshot(collection(db, 'calendarEvents'), (snapshot) => {
      setCounts((prev) => ({ ...prev, events: snapshot.size }));
    });

    // 📨 Parent Enquiries count
    const unsubEnquiries = onSnapshot(collection(db, 'parentEnquiries'), (snapshot) => {
      setCounts((prev) => ({ ...prev, parentEnquiries: snapshot.size }));
    });

    // 🧍 Visitors Today count
    const unsubVisitors = onSnapshot(collection(db, 'visitors'), (snapshot) => {
      // Optional: only count today’s visitors if you store timestamps
      const today = new Date().toDateString();
      const todayVisitors = snapshot.docs.filter((doc) => {
        const data = doc.data();
        if (data.timestamp?.toDate) {
          return data.timestamp.toDate().toDateString() === today;
        }
        return false;
      }).length;

      setCounts((prev) => ({ ...prev, visitors: todayVisitors }));
    });

    // 🗓️ Daily Attendance summary
    const unsubAttendance = onSnapshot(collection(db, 'attendanceRecords'), (snapshot) => {
      // You can calculate a simple attendance rate if data is structured by student status
      const allRecords = snapshot.docs.map((doc) => doc.data());
      const presentCount = allRecords.filter((r) => r.status === 'Present').length;
      const totalCount = allRecords.length;
      const attendanceRate = totalCount > 0 ? Math.round((presentCount / totalCount) * 100) : 0;

      setCounts((prev) => ({ ...prev, attendance: attendanceRate }));
    });

    // 🧹 Cleanup on unmount
    return () => {
      unsubStudents();
      unsubEvents();
      unsubEnquiries();
      unsubVisitors();
      unsubAttendance();
    };
  }, []);


  // ✅ Animate widget values smoothly from 0000 → actual count
  useEffect(() => {
    const animateValue = (target, key) => {
      let current = 0;
      const duration = 800;
      const steps = 20;
      const stepTime = duration / steps;
      const increment = Math.ceil(target / steps);

      const interval = setInterval(() => {
        current += increment;
        if (current >= target) {
          current = target;
          clearInterval(interval);
        }

        setAnimatedCounts((prev) => ({
          ...prev,
          [key]: current.toString().padStart(4, '0'),
        }));
      }, stepTime);
    };

    const keys = ['students', 'attendance', 'parentEnquiries', 'visitors', 'events'];
    keys.forEach((key) => {
      if (counts[key] !== undefined) {
        animateValue(counts[key], key);
      }
    });
  }, [counts]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (recentsRef.current && !recentsRef.current.contains(e.target)) {
        setRecentsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // chat icon drop down
  // State
  const [chatOpen, setChatOpen] = useState(false);
  const [recentChats, setRecentChats] = useState([]);
  const [hasNewMsg, setHasNewMsg] = useState(false);
  const [showNewMsgModal, setShowNewMsgModal] = useState(false);
  const chatRef = useRef(null);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (chatRef.current && !chatRef.current.contains(event.target)) {
        setChatOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // 🔥 Realtime Firestore listener for recent chats
  useEffect(() => {
    if (!currentUser) return;

    // 👇 use currentUser.uid here (NOT the whole user object)
    const q = query(
      collection(db, "chats"),
      where("participants", "array-contains", currentUser.uid),
      orderBy("lastMessageTime", "desc"),
      limit(20)
    );

    const unsub = onSnapshot(q, async (snapshot) => {
      const chats = [];
      let newMsgDetected = false;

      for (const docSnap of snapshot.docs) {
        const data = docSnap.data();

        // ✅ check unread using .uid
        const isUnread =
          data.lastMessageSender !== currentUser.uid &&
          !data.readBy?.includes(currentUser.uid);

        if (isUnread) newMsgDetected = true;

        // ✅ resolve other user’s name
        const otherUserId = data.participants.find(
          (uid) => uid !== currentUser.uid
        );

        let otherUserName = otherUserId;
        try {
          const userDoc = await getDoc(doc(db, "users", otherUserId));
          if (userDoc.exists()) {
            otherUserName = userDoc.data().fullName || userDoc.data().name || otherUserId;
          }
        } catch (err) {
          console.error("Failed to fetch user name:", err);
        }

        chats.push({
          id: docSnap.id,
          ...data,
          isUnread,
          otherUserName,
        });
      }

      setRecentChats(chats.slice(0, 5));

      if (newMsgDetected) {
        setHasNewMsg(true);
        setShowNewMsgModal(true);
        setTimeout(() => setShowNewMsgModal(false), 5000);
      }
    });

    return () => unsub();
  }, [db, currentUser]);

  // handle logout
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const handleLogout = async () => {
    try {
      await signOut(auth);
      navigate('/'); // This should point to your Login.js route
    } catch (error) {
      console.error('Error logging out:', error);
    }
  };

  const [activeContent, setActiveContent] = useState('dashboard'); // default to dashboard

  const handleItemClick = (item) => {
    switch (item) {
      case 'Dashboard Home':
        setActiveContent('dashboard');
        break;
      case 'Register Learner':
        setActiveContent('registerLearner');
        break;
      case 'Activity Log':
        setActiveContent('activityLog');
        break;
      case 'Add Users':
        setActiveContent('addUsers');
        break;
      case 'Admin Profile':
        setActiveContent('adminProfile');
        break;
      case 'Announcements':
        setActiveContent('announcements');
        break;
      case 'App Settings':
        setActiveContent('appSettings');
        break;
      case 'Assessments':
        setActiveContent('assessments');
        break;
      case 'Assign Roles':
        setActiveContent('assignRoles');
        break;
      case 'Assign Subjects':
          setActiveContent('assignsubjects');
        break;  
      case 'Calculator':
        setActiveContent('calculator');
        break;
      case 'Calendar Events':
        setActiveContent('calendarEvents');
        break;
      case 'Chart':
        setActiveContent('chart');
        break;
      case 'Chat':
        setActiveContent('chat');
        break;
      case 'Compose Email':
        setActiveContent('composeEmail');
        break;
      case 'Edit Details':
        setActiveContent('editDetails');
        break;
      case 'Edit Timetables':
        setActiveContent('editTimetables');
        break;
      case 'Email':
        setActiveContent('email');
        break;
      case 'Parent Enquiries':
        setActiveContent('parentEnquiries');
        break;
      case 'Visitors':
        setActiveContent('visitors');
        break;  
      case 'Export Reports':
        setActiveContent('exportReports');
        break;
      case 'File Manager':
        setActiveContent('fileManager');
        break;
      case 'Financial Reports':
        setActiveContent('financialReports');
        break;
      case 'Food Details':
        setActiveContent('foodDetails');
        break;
      case 'Food Menu':
        setActiveContent('foodMenu');
        break;
      case 'Gallery':
        setActiveContent('gallery');
        break;
      case 'General Settings':
        setActiveContent('generalSettings');
        break;
      case 'Generate Invoices':
        setActiveContent('generateInvoices');
        break;
      case 'Inbox':
        setActiveContent('inbox');
        break;
      case 'Learners Parents':
        setActiveContent('learnersParents');
        break;  
      case 'Search Anything':
        setActiveContent('searchAnything');
        break;  
      case 'School Activities':
        setActiveContent('schoolActivities');
        break;
      case 'Manage Results':
        setActiveContent('manageResults');
        break;
      case 'Note Book':
        setActiveContent('noteBook');
        break;
      case 'Notice Board':
        setActiveContent('noticeBoard');
        break;
      case 'Notifications':
        setActiveContent('notifications');
        break;
      case 'Online Payments':
        setActiveContent('onlinePayments');
        break;
      case 'Outstanding Balances':
        setActiveContent('outstandingBalances');
        break;
      case 'Parent Login':
        setActiveContent('parentLogin');
        break;
      case 'Performance Reports':
        setActiveContent('performanceReports');
        break;
      case 'Printable Reports':
        setActiveContent('printableReports');
        break;
      case 'Promote Learners':
        setActiveContent('promoteLearners');
        break;
      case 'Pending Deletions':
        setActiveContent('pendingDeletions');
        break;  
      case 'Record Payments':
        setActiveContent('recordPayments');
        break;
      case 'Reset Passwords':
        setActiveContent('resetPasswords');
        break;  
      case 'Security Settings':
        setActiveContent('securitySettings');
        break;
      case 'Send Messages':
        setActiveContent('sendMessages');
        break;
      case 'StopWatch':
        setActiveContent('stopWatch');
        break;
      case 'Subjects & Classes':
        setActiveContent('subjectsAndClasses');
        break;
      case 'Upload Materials':
        setActiveContent('uploadMaterials');
        break;
      case 'View Learners':
        setActiveContent('viewLearners');
        break;
      case 'View Payments':
        setActiveContent('viewPayments');
        break;
      case 'View Timetables':
        setActiveContent('viewTimetables');
        break;
      case 'View Users':
        setActiveContent('viewUsers');
        break;
      case 'Pending applications':
        setActiveContent('pendingApplications');
        break;
      case 'Accept / Reject applications':
        setActiveContent('acceptRejectApplications');
        break;
      case 'Send confirmation emails':
        setActiveContent('sendConfirmationEmails');
        break;
      case 'Register Employee':
        setActiveContent('registerEmployee');
        break;
      case 'Employee Details':
        setActiveContent('employeeDetails');
        break;
      case 'All Employees':
        setActiveContent('allEmployees');
        break; 
      case 'Add New Teacher':
        setActiveContent('addNewTeacher');
        break;
      case 'View All Teachers':
        setActiveContent('viewAllTeachers');
        break;
      case 'Teacher Details':
        setActiveContent('teacherDetails');
        break; 
      case 'Pending Teacher Deletions':
        setActiveContent('pendingTeacherDeletions');
        break;
      case 'Pending Employee Deletions':
        setActiveContent('pendingEmployeeDeletions'); 
        break;
      case 'Assign Classes':
        setActiveContent('assignClasses');
        break; 
      case 'All Fees Settings':
        setActiveContent('allFeesSettings');
        break;
      case 'Attendance Register':
        setActiveContent('attendanceRegister');
        break; 
      case 'Teacher Attendance':
        setActiveContent('teacherAttendance');
        break; 
      case 'Employee Attendance':
        setActiveContent('employeeAttendance');
        break;           
      default:
        setActiveContent('dashboard');
    }
  };

  // sidebar items menu
  const menuItems = [
    {
      icon: <FaSchool />,
      label: 'School Overview',
      items: [
        { icon: <FaThLarge />, label: 'Dashboard Home' },
        { icon: <FaSearch />, label: 'Search Anything' },
        { icon: <FaBell />, label: 'Notifications' },
        { icon: <FaClipboardList />, label: 'Activity Log' },
      ],
    },
    {
      icon: <FaUsers />,
      label: 'Parents & Visitors',
      items: [
        { icon: <FaUsers />, label: 'Visitors' },
        { icon: <FaEnvelopeOpenText />, label: 'Parent Enquiries' },
      ],
    },
    // {
    //   icon: <FaUserCog />,
    //   label: 'User Management',
    //   items: [
    //     { icon: <FaUserPlus />, label: 'Add Users' },
    //     { icon: <FaUserShield />, label: 'Assign Roles' },
    //     { icon: <FaUsers />, label: 'View Users' },
    //     { icon: <FaUserEdit />, label: 'Reset Passwords' },
    //   ],
    // },
    // {
    //   icon: <FaChalkboardTeacher />,
    //   label: 'Teacher Management',
    //   items: [
    //     { icon: <FaUserPlus />, label: 'Add New Teacher' },
    //     { icon: <FaUsers />, label: 'View All Teachers' },
    //     { icon: <FaUserEdit />, label: 'Teacher Details' },
    //     { icon: <FaChalkboard />, label: 'Assign Subjects' },
    //     { icon: <FaUserEdit />, label: 'Teacher Attendance' },
    //     { icon: <FaTrashAlt />, label: 'Pending Teacher Deletions' } 
    //   ],
    // },
    {
      icon: <FaUsers />,
      label: 'Learner Management',
      items: [
        { icon: <FaUserPlus />, label: 'Register Learner' },
        { icon: <FaUserEdit />, label: 'Edit Details' },
        { icon: <FaUsers />, label: 'View Learners' },
        { icon: <FaUserGraduate />, label: 'Assign Classes' },
        { icon: <FaUserGraduate />, label: 'Promote Learners' },
        { icon: <FaBook />, label: 'Attendance Register' },
        { icon: <FaTrash />, label: 'Pending Deletions' },
        { icon: <FaUser />, label: 'Learners Parents' },
        // { icon: <FaEnvelopeOpenText />, label: 'Parent Enquiries' },
        // { icon: <FaFileExport />, label: 'Export Data' },
      ],
    },
    // {
    //   icon: <FaClipboardCheck />,
    //   label: 'Admissions Management',
    //   items: [
    //     { icon: <FaClock />, label: 'Pending applications' },
    //     { icon: <FaClipboardList />, label: 'Accept / Reject applications' },
    //     { icon: <FaEnvelopeOpen />, label: 'Send confirmation emails' },
    //   ],
    // },
    // {
    //   icon: <FaMoneyBill />,
    //   label: 'Finance Management',
    //   items: [
    //     { icon: <FaCoins />, label: 'All Fees Settings' },
    //     { icon: <FaRegCreditCard />, label: 'View Payments' },
    //     { icon: <FaFileInvoice />, label: 'Generate Invoices' },
    //     { icon: <FaMoneyBill />, label: 'Record Payments' },
    //     { icon: <FaBalanceScale />, label: 'Outstanding Balances' },
    //     { icon: <FaChartBar />, label: 'Financial Reports' },
    //     { icon: <FaPaypal />, label: 'Online Payments' },
    //   ],
    // },
    // {
    //   icon: <FaBox />,
    //   label: 'Employee Management',
    //   items: [
    //     { icon: <FaUserPlus />, label: 'Register Employee' },
    //     { icon: <FaUserEdit />, label: 'Employee Details' },
    //     { icon: <FaUsers />, label: 'All Employees' },
    //     { icon: <FaUsers />, label: 'Employee Attendance' },
    //     { icon: <FaTrashAlt />, label: 'Pending Employee Deletions' },
    //   ],
    // },
    // {
    //   icon: <FaCalendarAlt />,
    //   label: 'Timetable & Activities',
    //   items: [
    //     { icon: <FaEdit />, label: 'Edit Timetables' },
    //     { icon: <FaCalendar />, label: 'View Timetables' },        
    //     { icon: <FaTasks />, label: 'School Activities' },
    //     { icon: <FaCalendar />, label: 'Calendar Events' },
    //   ],
    // },
    // {
    //   icon: <FaBook />,
    //   label: 'Academics',
    //   items: [
    //     { icon: <FaBook />, label: 'Subjects & Classes' },
    //     { icon: <FaUpload />, label: 'Upload Materials' },
    //     { icon: <FaChartBar />, label: 'Manage Results' },
    //     { icon: <FaChartPie />, label: 'Performance Reports' },
    //     { icon: <FaClipboardList />, label: 'Assessments' },
    //   ],
    // },
    // {
    //   icon: <FaPrint />,
    //   label: 'Reports & Printing',
    //   items: [
    //     { icon: <FaPrint />, label: 'Printable Reports' },
    //     { icon: <FaFileExport />, label: 'Export Reports' },
    //   ],
    // },
    {
      icon: <FaEnvelope />,
      label: 'Communication',
      items: [
        { icon: <FaComments />, label: 'Chat' },
        { icon: <FaEnvelopeOpen />, label: 'Send Messages' },
        { icon: <FaBullhorn />, label: 'Announcements' },
        { icon: <FaClipboardList />, label: 'Notice Board' },
        {
          label: 'Email',
          items: [
            { icon: <FaEdit />, label: 'Compose Email' },
            { icon: <FaInbox />, label: 'Inbox' },
          ],
        },
      ],
    },
    {
      icon: <FaTools />,
      label: 'Utilities',
      items: [
        { icon: <FaChartPie />, label: 'Chart' },
        { icon: <FaCalculator />, label: 'Calculator' },
        { icon: <FaStopwatch />, label: 'StopWatch' },
        { icon: <FaStickyNote />, label: 'Note Book' },
      ],
    },
    {
      icon: <FaUtensils />,
      label: 'Food',
      items: [
        { icon: <FaUtensils />, label: 'Food Menu' },
        { icon: <FaInfoCircle />, label: 'Food Details' },
      ],
    },
    {
      icon: <FaImage />,
      label: 'Optional Extras',
      items: [
        { icon: <FaImages />, label: 'Gallery' },
        { icon: <FaFolderOpen />, label: 'File Manager' },
        { icon: <FaUserCircle />, label: 'Parent Login' },
        { icon: <FaCog />, label: 'App Settings' },
      ],
    },
    {
      icon: <FaCogs />,
      label: 'System Settings',
      items: [
        { icon: <FaCog />, label: 'General Settings' },
        { icon: <FaUserCircle />, label: 'Admin Profile' },
        { icon: <FaLock />, label: 'Security Settings' },
      ],
    },
  ];

  return (
    <>
      <div className={`admin-dashboard ${sidebarCollapsed ? 'collapsed' : ''}`}>
      <div className="topbar">
      <div className="topbar-left" onClick={handleSidebarToggle}>
        {sidebarCollapsed ? <FaArrowRight className="topbar-icon" /> : <FaTh className="topbar-icon" />}
        <span className="topbar-title">Dashboard</span>
      </div>

      {/* Top bar icons */}
      <div className="topbar-right">

        {/* search icon */}
        <div className="topbar-icon-box" 
          title="Search" 
          onClick={() => {
            setActiveContent('searchAnything');
            toggleDropdown('Search Anything');
          }}>
          <FaSearch />
        </div>

        {/* recents icon */}
        <div className="topbar-icon-box" 
          title="Recents" 
          onClick={() => setRecentsOpen(!recentsOpen)}
        >
          <FaThLarge />
        </div>

        {recentsOpen && (
          <div className="recents-panel" ref={recentsRef}>
            <div className="recents-heading">Recent Students</div>
            <div className="recents-subtext">You have {totalStudents} students</div>

            <div className="recents-students">
              {recentStudents.map((student, index) => (
                <React.Fragment key={student.id}>
                  <div
                    className="recent-student"
                    onClick={() => {
                      setActiveContent('viewLearners');
                      toggleDropdown('View Learners');
                      setRecentsOpen(false);
                    }}
                  >
                    <FaUser className="student-icon" />
                    <div>
                      <div className="student-name">
                        {student.fullName}
                      </div>
                      <div className="student-class">{student.grade}</div>
                    </div>
                  </div>
                  {index < recentStudents.length - 1 && <hr className="student-separator" />}
                </React.Fragment>
              ))}
            </div>

            <div className="view-all-container">
              <div
                className="view-all-btn"
                onClick={() => {
                  setActiveContent('viewLearners');
                  toggleDropdown('View Learners');
                  setRecentsOpen(false);
                }}
              >
                View all students
              </div>
            </div>
          </div>
        )}

        {/* darkmode icon */}
        <div
          className="topbar-icon-box"
          title="Light/Dark Mode"
          onClick={handleDarkModeToggle}
        >
          {darkMode ? <FaSun /> : <FaMoon />}
        </div>

        {/* chat icon */}
        <div style={{ position: "relative" }}>
          {/* Chat Icon */}
          <div
            className="topbar-icon-box"
            title="Chat"
            onClick={() => {
              setChatOpen(!chatOpen);
              if (!chatOpen) setHasNewMsg(false); // stop blinking
            }}
            style={{ position: "relative" }}
          >
            <FaEnvelope />
            {hasNewMsg && <span className="chat-blink-dot" />}
          </div>

          {/* Modal for new msg */}
          {showNewMsgModal && (
            <div className="chat-new-msg-modal">New message</div>
          )}

          {/* Dropdown */}
          {chatOpen && (
            <div className="chats-panel" ref={chatRef}>
              <div className="chats-header">Messages</div>
              <div className="chats-messages">
                {recentChats.length === 0 && <p>No messages yet</p>}
                {recentChats.map((chat) => (
                  <React.Fragment key={chat.id}>
                    <div
                      className={`chat-message ${chat.isUnread ? "highlight" : ""}`}
                      onClick={() => {
                        setChatOpen(false);
                        setActiveContent("chat");
                        toggleDropdown("Chat");
                      }}
                    >
                      <FaEnvelope className="message-icon" />
                      <div className="message-content">
                        {/* ✅ show resolved name */}
                        <div className="message-sender">{chat.otherUserName}</div>
                        <div className="message-text">{chat.lastMessage}</div>
                        <div className="message-time">
                          {chat.lastMessageTime
                            ?.toDate()
                            ?.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                        </div>
                      </div>
                      {chat.isUnread && <span className="chat-row-dot" />}
                    </div>
                    <hr className="chat-separator" />
                  </React.Fragment>
                ))}
              </div>
              <div
                className="see-all-btn"
                onClick={() => {
                  setChatOpen(false);
                  setActiveContent("chat");
                  toggleDropdown("Chat");
                }}
              >
                View all messages
              </div>
            </div>
          )}
        </div>

        {/* Notifications icon */}
        <div
          className="topbar-icon-box"
          title="Notifications"
          onClick={handleOpenDropdown}
          style={{ position: 'relative' }}
        >
          <FaBell />
          {hasNew && <span className="notification-dot blink" />}
        </div>

        {notificationsOpen && (
          <div className="notifications-dropdown" ref={notificationsRef}>
            <div className="dropdown-header">Notifications</div>
            {notifications.slice(0, 5).map((notif, index) => (
              <div key={notif.id}>
                <div className="notification-item">
                  <div className="notif-avatar">
                    {notif.image ? (
                      <img src={notif.image} alt="avatar" className="avatar-img" />
                    ) : (
                      <FaUserCircle />
                    )}
                  </div>
                  <div className="notif-info">
                    <strong>{notif.user}</strong> {notif.action}
                    <div className="notif-time">
                      {new Date(notif.timestamp?.toDate()).toLocaleString()}
                    </div>
                  </div>
                </div>
                {index < 4 && <div className="notif-separator" />}
              </div>
            ))}
            <div
              className="see-all-btn"
              onClick={() => {
                setNotificationsOpen(false);
                setActiveContent('notifications');
              }}
            >
              See all notifications
            </div>
          </div>
        )}

        {/* system settings icon */}
        <div
          className="topbar-icon-box"
          title="System Settings"
          onClick={() => {
            setActiveContent('generalSettings');
            toggleDropdown('General Settings');
            setProfileDropdownOpen(false); // close profile dropdown if open
          }}
        >
          <FaCog />
        </div>

        {/* profile icon */}
        <div
          className="topbar-icon-box profile-icon"
          title="Profile Settings"
          onClick={() => setProfileDropdownOpen(!profileDropdownOpen)}
        >
          <FaUserCircle />
        </div>
        {profileDropdownOpen && (
        <div className="profile-dropdown"ref={profileRef}>
          <div className="profile-info">
            <FaUserCircle className="user-avatar" />
            <div className="user-details">
              <div className="user-name">Receptionist</div>
              <div className="user-role">User</div>
            </div>
          </div>
          <hr className="dropdown-divider" />

          <div
            className="dropdown-btn"
            onClick={() => {
              setActiveContent('adminProfile');
              setProfileDropdownOpen(false);
              toggleDropdown('Admin Profile');
            }}
          >
            <FaUserCircle className="dropdown-icon maroon" />
            <span>Profile</span>
          </div>

          <div
            className="dropdown-btn"
            onClick={() => {
              setActiveContent('sendMessages');
              setProfileDropdownOpen(false);
              toggleDropdown('Send Messages');
            }}
          >
            <FaEnvelope className="dropdown-icon maroon" />
            <span>Messages</span>
          </div>

          <div
            className="dropdown-btn"
            onClick={() => {
              setActiveContent('generalSettings');
              setProfileDropdownOpen(false);
              toggleDropdown('General Settings');
            }}
          >
            <FaCog className="dropdown-icon maroon" />
            <span>Settings</span>
          </div>

          <hr className="dropdown-divider" />

          {/* logout button */}
          <div className="logout-btn" onClick={() => setShowLogoutConfirm(true)}>
            <FaSignOutAlt className="dropdown-icon maroon" />
            <span>Logout</span>
          </div>
          {showLogoutConfirm && (
          <div className="logout-confirm-overlay">
            <div className="logout-confirm-box">
              <p>Are you sure you want to logout?</p>
              <div className="logout-actions">
                <button className="confirm-btn" onClick={handleLogout}>Yes</button>
                <button className="cancel-btn" onClick={() => setShowLogoutConfirm(false)}>Cancel</button>
              </div>
            </div>
          </div>
        )}
        </div>
      )}
      </div>
      </div>
        
        {/* Home button */}
        <div className="sidebar">
          <div
            className="sidebar-header"
            onClick={() => {
              setActiveContent('dashboard');
              toggleDropdown('Dashboard Home');
            }}
          >
            <div className="sidebar-icon-box">S</div>
            <span className="sidebar-title">SHERMITEX</span>
          </div>

          {menuItems.map((menu, index) => (
            <div key={index} className="dropdown-section">
              <div className="dropdown-toggle" onClick={() => toggleDropdown(menu.label)}>
                <div className="dropdown-left">
                  {menu.icon}
                  {!sidebarCollapsed && <span>{menu.label}</span>}
                </div>
                {!sidebarCollapsed && <FaChevronDown />}
              </div>

              <div className={`dropdown-content ${openDropdown === menu.label ? 'open' : ''}`}>
                {Array.isArray(menu.items) &&
                  menu.items.map((item, i) => {
                    // Case 1: item is a string
                    if (typeof item === 'string') {
                      return (
                        <div key={i} className="dropdown-item" onClick={() => handleItemClick(item)}>
                          {item}
                        </div>
                      );
                    }

                    // Case 2: item is a nested group (with sub-items)
                    if (item.items && Array.isArray(item.items)) {
                      return (
                        <div key={i}>
                          <div
                            className="dropdown-item nested-toggle"
                            onClick={() => toggleSubDropdown(item.label)}
                          >
                            <span className="with-icon">
                              {item.icon && <span className="icon">{item.icon}</span>}
                              {item.label}
                            </span>
                            <FaChevronDown className="nested-arrow" />
                          </div>
                          <div className={`nested-dropdown ${openSubDropdown === item.label ? 'open' : ''}`}>
                            {item.items.map((sub, subIndex) => (
                              <div
                                key={subIndex}
                                className="dropdown-item nested"
                                onClick={() => handleItemClick(sub.label || sub)}
                              >
                                {sub.icon && <span className="icon">{sub.icon}</span>}
                                {sub.label || sub}
                              </div>
                            ))}
                          </div>
                        </div>
                      );
                    }

                    // Case 3: item is a single object (with label and icon)
                    return (
                      <div key={i} className="dropdown-item" onClick={() => handleItemClick(item.label)}>
                        {item.icon && <span className="icon">{item.icon}</span>}
                        {item.label}
                      </div>
                    );
                  })}
              </div>
            </div>
          ))}

          <div className="sidebar-footer"></div>
        </div>

      {/* main dashboard content */}
      <div className={`dashboard-main-content ${darkMode ? 'dark-mode' : ''}`}>
        {activeContent === 'dashboard' && (
          <div>
            <div className="dashboard-widgets-container">

            {/* Total Students */}
            <div
              className="dashboard-widget"
              onClick={() => handleItemClick('View Learners')}
              title="View All Students"
            >
              <div className="widget-icon" style={{ backgroundColor: '#800000', color: 'white' }}>
                <FaUsers />
              </div>
              <div className="widget-content">
                <p className="widget-title">Students</p>
                <p className="widget-number">{animatedCounts.students}</p>
              </div>
            </div>

            {/* Daily Attendance */}
            <div
              className="dashboard-widget"
              onClick={() => handleItemClick('Attendance Register')}
              title="Attendance Summary"
            >
              <div className="widget-icon" style={{ backgroundColor: '#007bff', color: 'white' }}>
                <FaClipboardList />
              </div>
              <div className="widget-content">
                <p className="widget-title">Attendance</p>
                <p className="widget-number">{animatedCounts.attendance}%</p>
              </div>
            </div>

            {/* New Enquiries */}
            <div
              className="dashboard-widget"
              onClick={() => handleItemClick('Parent Enquiries')}
              title="Parent Enquiries"
            >
              <div className="widget-icon" style={{ backgroundColor: '#ff8c00', color: 'white' }}>
                <FaEnvelopeOpenText />
              </div>
              <div className="widget-content">
                <p className="widget-title">Enquiries</p>
                <p className="widget-number">{animatedCounts.parentEnquiries}</p>
              </div>
            </div>

           {/* Visitors Today */}
            <div
              className="dashboard-widget"
              onClick={() => handleItemClick('Visitor Log')}
              title="Visitor Log"
            >
              <div className="widget-icon" style={{ backgroundColor: '#28a745', color: 'white' }}>
                <FaUserCheck />
              </div>
              <div className="widget-content">
                <p className="widget-title">Visitors</p>
                <p className="widget-number">{animatedCounts.visitors}</p>
              </div>
            </div>

            {/* Events */}
            <div
              className="dashboard-widget"
              onClick={() => handleItemClick('School Events')}
              title="Upcoming Events"
            >
              <div className="widget-icon" style={{ backgroundColor: '#6f42c1', color: 'white' }}>
                <FaCalendarAlt />
              </div>
              <div className="widget-content">
                <p className="widget-title">Events</p>
                <p className="widget-number">{animatedCounts.events}</p>
              </div>
            </div>

          </div>

            {/* Dashboard Graphs Section */}
            <div className="dashboard-graphs-container">

              {/* Attendance Overview */}
              <div className="attendance-overview school-overview">
                <div className="graph-header">
                  <h3>📅 Attendance Overview</h3>
                  <div className="overview-buttons">
                    {["Week", "Month", "Year"].map((range) => (
                      <button
                        key={range}
                        className={attendanceRange === range ? "active-btn" : ""}
                        onClick={() => setAttendanceRange(range)}
                      >
                        {range}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="overview-graph" style={{ height: "280px", marginTop: "10px" }}>
                  <Line
                    data={{
                      labels: attendanceData.labels,
                      datasets: [
                        {
                          label: "Present",
                          data: attendanceData.present,
                          borderColor: "green",
                          backgroundColor: "green",
                          tension: 0.4,
                        },
                        {
                          label: "Absent",
                          data: attendanceData.absent,
                          borderColor: "red",
                          backgroundColor: "red",
                          tension: 0.4,
                        },
                      ],
                    }}
                    options={{
                      responsive: true,
                      maintainAspectRatio: false,
                      plugins: { legend: { position: "bottom" } },
                      scales: { y: { beginAtZero: true } },
                    }}
                  />
                </div>

                <div className="overview-legend">
                  <div className="legend-item"><div className="legend-dot green"></div><span>Present</span></div>
                  <div className="legend-item"><div className="legend-dot red"></div><span>Absent</span></div>
                </div>
              </div>

              {/* Admissions & Enquiries */}
              <div className="admissions-overview school-overview">
                <div className="graph-header">
                  <h3>📈 Admissions & Enquiries</h3>
                  <div className="overview-buttons">
                    {["Week", "Month", "Year"].map((range) => (
                      <button
                        key={range}
                        className={enquiryRange === range ? "active-btn" : ""}
                        onClick={() => setEnquiryRange(range)}
                      >
                        {range}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="overview-graph" style={{ height: "280px", marginTop: "10px" }}>
                  <Line
                    data={{
                      labels: enquiryData.labels,
                      datasets: [
                        {
                          label: "New Enquiries",
                          data: enquiryData.enquiries,
                          borderColor: "orange",
                          backgroundColor: "orange",
                          tension: 0.4,
                        },
                        {
                          label: "Admissions",
                          data: enquiryData.admissions,
                          borderColor: "maroon",
                          backgroundColor: "maroon",
                          tension: 0.4,
                        },
                      ],
                    }}
                    options={{
                      responsive: true,
                      maintainAspectRatio: false,
                      plugins: { legend: { position: "bottom" } },
                      scales: { y: { beginAtZero: true } },
                    }}
                  />
                </div>

                <div className="overview-legend">
                  <div className="legend-item"><div className="legend-dot orange"></div><span>Enquiries</span></div>
                  <div className="legend-item"><div className="legend-dot maroon"></div><span>Admissions</span></div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* {activeContent === 'dashboard' && <DashboardHome />} */}
        {activeContent === 'registerLearner' && <RegisterLearner />}
        {activeContent === 'activityLog' && <ActivityLog />}
        {activeContent === 'addUsers' && <AddUsers />}
        {activeContent === 'adminProfile' && <AdminProfile />}
        {activeContent === 'announcements' && <Announcements />}
        {activeContent === 'appSettings' && <AppSettings />}
        {activeContent === 'assessments' && <Assessments />}
        {activeContent === 'assignRoles' && <AssignRoles />}
        {activeContent === 'assignsubjects' && <AssignSubjects />}
        {activeContent === 'calculator' && <Calculator />}
        {activeContent === 'calendarEvents' && <CalendarEvents />}
        {activeContent === 'chart' && <Chart />}
        {activeContent === 'chat' && <Chat />}
        {activeContent === 'composeEmail' && <ComposeEmail />}
        {activeContent === 'editDetails' && <EditDetails />}
        {activeContent === 'editTimetables' && <EditTimetables />}
        {activeContent === 'email' && <Email />}
        {/* {activeContent === 'exportData' && <ExportData />} */}
        {activeContent === 'exportReports' && <ExportReports />}
        {activeContent === 'fileManager' && <FileManager />}
        {activeContent === 'financialReports' && <FinancialReports />}
        {activeContent === 'foodDetails' && <FoodDetails />}
        {activeContent === 'foodMenu' && <FoodMenu />}
        {activeContent === 'gallery' && <Gallery />}
        {activeContent === 'generalSettings' && <GeneralSettings />}
        {activeContent === 'generateInvoices' && <GenerateInvoices />}
        {activeContent === 'inbox' && <Inbox />}
        {activeContent === 'learnersParents' && <LearnersParents />}
        {activeContent === 'schoolActivities' && <SchoolActivities />}
        {activeContent === 'manageResults' && <ManageResults />}
        {activeContent === 'noteBook' && <NoteBook />}
        {activeContent === 'noticeBoard' && <NoticeBoard />}
        {activeContent === 'notifications' && <Notifications />}
        {activeContent === 'onlinePayments' && <OnlinePayments />}
        {activeContent === 'outstandingBalances' && <OutstandingBalances />}
        {activeContent === 'parentLogin' && <ParentLogin />}
        {activeContent === 'performanceReports' && <PerformanceReports />}
        {activeContent === 'printableReports' && <PrintableReports />}
        {activeContent === 'promoteLearners' && <PromoteLearners />}
        {activeContent === 'pendingDeletions' && <PendingDeletions />}
        {activeContent === 'recordPayments' && <RecordPayments />}
        {activeContent === 'resetPasswords' && <ResetPasswords />}
        {activeContent === 'searchAnything' && <SearchAnything />}
        {activeContent === 'securitySettings' && <SecuritySettings />}
        {activeContent === 'sendMessages' && <SendMessages />}
        {activeContent === 'stopWatch' && <StopWatch />}
        {activeContent === 'subjectsAndClasses' && <SubjectsAndClasses />}
        {activeContent === 'uploadMaterials' && <UploadMaterials />}
        {activeContent === 'viewLearners' && <ViewLearners />}
        {activeContent === 'viewPayments' && <ViewPayments />}
        {activeContent === 'viewTimetables' && <ViewTimetables />}
        {activeContent === 'viewUsers' && <ViewUsers />}
        {activeContent === 'pendingApplications' && <PendingApplications />}
        {activeContent === 'acceptRejectApplications' && <AcceptRejectApplications />}
        {activeContent === 'sendConfirmationEmails' && <SendConfirmationEmails />}
        {activeContent === 'registerEmployee' && <RegisterEmployee />}
        {activeContent === 'employeeDetails' && <EmployeeDetails />}
        {activeContent === 'allEmployees' && <AllEmployees />}
        {activeContent === 'addNewTeacher' && <AddNewTeacher />}
        {activeContent === 'viewAllTeachers' && <ViewAllTeachers />}
        {activeContent === 'teacherDetails' && <TeacherDetails />}
        {activeContent === 'pendingTeacherDeletions' && <PendingTeacherDeletions />}
        {activeContent === 'pendingEmployeeDeletions' && <PendingEmployeeDeletions />}
        {activeContent === 'assignClasses' && <AssignClasses />}
        {activeContent === 'allFeesSettings' && <AllFeesSettings />}
        {activeContent === 'attendanceRegister' && <AttendanceRegister />}
        {activeContent === 'teacherAttendance' && <TeacherAttendance />}
        {activeContent === 'employeeAttendance' && <EmployeeAttendance />}
        {activeContent === 'parentEnquiries' && <ParentEnquiries />}
        {activeContent === 'visitors' && <Visitors />}

        {showWelcomePopup && (
          <div className="popup-overlay">
            <div className="popup">
                <h3>Welcome, Receptionist!</h3>
                <p>
                    Assist in managing student records, scheduling appointments, handling communications, and processing payments efficiently, all while ensuring compliance with Shermitex Global Academy's policies.
                </p>
                <p>
                    Please remember that any updates you make will be recorded for future reference. Handle all changes carefully to avoid errors.
                </p>
                <button className="ok-button" onClick={handleOk}>OK</button>
                </div>
          </div>
        )}
      </div>
      </div>
    </>
  );
};

export default SecretaryDashboard;
