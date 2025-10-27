import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { signOut, onAuthStateChanged } from 'firebase/auth';
import { getAuth } from 'firebase/auth';
import { getFirestore, collection, onSnapshot, updateDoc, doc,
  getDocs, query, orderBy, limit, addDoc, Timestamp
 } from 'firebase/firestore';
import { auth, db } from './firebase';
// import calendar
import Calendar from 'react-calendar';
import 'react-calendar/dist/Calendar.css';
import Swal from 'sweetalert2';
// import admindashboard css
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
  FaEdit, FaUpload, FaComments, FaBullhorn, FaInbox, FaInfoCircle, FaLock, FaTrashAlt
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
import PrincipalProfile from './components/dashboard/PrincipalProfile';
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
// import GenerateInvoices from './components/dashboard/GenerateInvoices';
import Inbox from './components/dashboard/Inbox';
import LearnersParents from './components/dashboard/LearnersParents';
import SchoolActivities from './components/dashboard/SchoolActivities';
import ManageResults from './components/dashboard/ManageResults';
import NoteBook from './components/dashboard/NoteBook';
import NoticeBoard from './components/dashboard/NoticeBoard';
import Notifications from './components/dashboard/Notifications';
// import OnlinePayments from './components/dashboard/OnlinePayments';
// import OutstandingBalances from './components/dashboard/OutstandingBalances';
import ParentLogin from './components/dashboard/ParentLogin';
import PerformanceReports from './components/dashboard/PerformanceReports';
import PrintableReports from './components/dashboard/PrintableReports';
import PromoteLearners from './components/dashboard/PromoteLearners';
import PendingDeletions from './components/dashboard/PendingDeletions';
// import RecordPayments from './components/dashboard/RecordPayments';
import ResetPasswords from './components/dashboard/ResetPasswords';
import SearchAnything from './components/dashboard/SearchAnything';
import SecuritySettings from './components/dashboard/SecuritySettings';
import SendMessages from './components/dashboard/SendMessages';
import StopWatch from './components/dashboard/StopWatch';
import SubjectsAndClasses from './components/dashboard/SubjectsAndClasses';
import UploadMaterials from './components/dashboard/UploadMaterials';
import ViewLearners from './components/dashboard/ViewLearners';
// import ViewPayments from './components/dashboard/ViewPayments';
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
// import AllFeesSettings from './components/dashboard/AllFeesSettings';
import AttendanceRegister from './components/dashboard/AttendanceRegister';
import TeacherAttendance from './components/dashboard/TeacherAttendance';
import EmployeeAttendance from './components/dashboard/EmployeeAttendance';

ChartJS.register(LineElement, CategoryScale, LinearScale, PointElement, Tooltip, Legend);

    const PrincipalDashboard = () => {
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

    const [overviewData, setOverviewData] = useState({
        Week: { labels: [], students: [], revenue: [], balances: [] },
        Month: { labels: [], students: [], revenue: [], balances: [] },
        Year: { labels: [], students: [], revenue: [], balances: [] },
        All: { labels: [], students: [], revenue: [], balances: [] },
    });

    useEffect(() => {
        const fetchOverviewData = async () => {
        const studentsSnap = await getDocs(collection(db, "students"));
        const allStudents = studentsSnap.docs.map(doc => ({ id: doc.id, ...doc.data() }));

        const now = new Date();
        const currentYear = now.getFullYear();
        const currentMonth = now.getMonth();
        const today = new Date();

        const startOfWeek = new Date(today);
        startOfWeek.setDate(today.getDate() - today.getDay());

        const buckets = {
            Week: {
            labels: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"],
            students: Array(7).fill(0),
            revenue: Array(7).fill(0),
            balances: Array(7).fill(0),
            },
            Month: {
            labels: ["Week 1", "Week 2", "Week 3", "Week 4"],
            students: Array(4).fill(0),
            revenue: Array(4).fill(0),
            balances: Array(4).fill(0),
            },
            Year: {
            labels: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
            students: Array(12).fill(0),
            revenue: Array(12).fill(0),
            balances: Array(12).fill(0),
            },
            All: {
            labels: [],
            students: [],
            revenue: [],
            balances: [],
            },
        };

        const allYearMap = {};

        for (const student of allStudents) {
            const created = student.createdAt?.toDate?.() || new Date();
            const y = created.getFullYear();
            const m = created.getMonth();
            const d = created.getDate();
            const dow = created.getDay();

            // Year
            buckets.Year.students[m]++;

            // Month
            if (y === currentYear && m === currentMonth) {
            const weekIndex = Math.min(3, Math.floor((d - 1) / 7));
            buckets.Month.students[weekIndex]++;
            }

            // Week
            if (created >= startOfWeek) {
            buckets.Week.students[dow]++;
            }

            // All
            if (!allYearMap[y]) {
            allYearMap[y] = true;
            buckets.All.labels.push(`${y}`);
            buckets.All.students.push(0);
            buckets.All.revenue.push(0);
            buckets.All.balances.push(0);
            }
            const idx = buckets.All.labels.indexOf(`${y}`);
            if (idx !== -1) buckets.All.students[idx]++;
        }

        // Payments loop
        for (const student of allStudents) {
            const paymentsSnap = await getDocs(collection(db, "students", student.id, "payments"));
            paymentsSnap.forEach(doc => {
            const data = doc.data();
            const amount = Number(data.amount || 0);
            const date = data.submittedAt?.toDate?.();
            if (!date) return;

            const y = date.getFullYear();
            const m = date.getMonth();
            const d = date.getDate();
            const dow = date.getDay();

            // Year
            buckets.Year.revenue[m] += amount;

            // Month
            if (y === currentYear && m === currentMonth) {
                const weekIndex = Math.min(3, Math.floor((d - 1) / 7));
                buckets.Month.revenue[weekIndex] += amount;
            }

            // Week
            if (date >= startOfWeek) {
                buckets.Week.revenue[dow] += amount;
            }

            // All
            const idx = buckets.All.labels.indexOf(`${y}`);
            if (idx !== -1) buckets.All.revenue[idx] += amount;
            });
        }

        // 🔍 Fetch all fee settings
        const feeSnap = await getDocs(collection(db, "feeSettings"));
        const feeMap = {};
        feeSnap.forEach(doc => {
            const data = doc.data();
            const grade = data.grade;
            feeMap[grade] = data.fees || {}; // fees: { January: 800, February: 800, ... }
        });

        // 🧾 Map to hold balance values per time range
        const weekBalances = Array(7).fill(0);
        const monthBalances = Array(4).fill(0);
        const yearBalances = Array(12).fill(0);
        const allYearBalances = {}; // { 2023: total, 2024: total }

        for (const student of allStudents) {
            const studentPaymentsSnap = await getDocs(collection(db, "students", student.id, "payments"));
            const payments = {};
            studentPaymentsSnap.forEach(doc => {
            const data = doc.data();
            const key = data.feeKey || ""; // use keys like 'schoolFees-March'
            payments[key] = (payments[key] || 0) + Number(data.amount || 0);
            });

            const grade = student.learnerDetails?.grade || "Grade 1";
            const expected = feeMap[grade] || {};

            Object.entries(expected).forEach(([monthName, expectedAmount]) => {
            const key = `schoolFees-${monthName}`;
            const paid = payments[key] || 0;
            const balance = Math.max(expectedAmount - paid, 0); // avoid negative balances

            const monthIndex = new Date(`${monthName} 1, ${currentYear}`).getMonth();
            yearBalances[monthIndex] += balance;

            // Match against current month?
            if (monthIndex === currentMonth) {
                const created = student.createdAt?.toDate?.() || new Date();
                const weekIndex = Math.min(3, Math.floor((created.getDate() - 1) / 7));
                monthBalances[weekIndex] += balance;

                if (created >= startOfWeek) {
                const dow = created.getDay();
                weekBalances[dow] += balance;
                }
            }

            // For "All"
            const year = student.createdAt?.toDate?.().getFullYear() || new Date().getFullYear();
            if (!allYearBalances[year]) allYearBalances[year] = 0;
            allYearBalances[year] += balance;
            });
        }

        // 🧩 Apply calculated balances to buckets
        buckets.Week.balances = weekBalances;
        buckets.Month.balances = monthBalances;
        buckets.Year.balances = yearBalances;
        for (let i = 0; i < buckets.All.labels.length; i++) {
            const y = buckets.All.labels[i];
            buckets.All.balances[i] = allYearBalances[Number(y)] || 0;
        }

        setOverviewData(buckets);
        };

        fetchOverviewData();
    }, []);

    // learners with balances
    const [studentsWithBalances, setStudentsWithBalances] = useState([]);

    useEffect(() => {
        const fetchStudentsWithBalances = async () => {
        const studentsSnap = await getDocs(collection(db, "students"));
        const studentList = studentsSnap.docs.map(doc => ({ id: doc.id, ...doc.data() }));

        const feeSnap = await getDocs(collection(db, "feeSettings"));
        const feeMap = {};
        feeSnap.forEach(doc => {
            const data = doc.data();
            feeMap[data.grade] = data.monthlyFees || {}; // ✅ Only use monthlyFees
        });

        const learnersWithBalances = [];

        for (const student of studentList) {
            const { learnerDetails, className } = student;
            const fullName = `${learnerDetails?.name || ""} ${learnerDetails?.surname || ""}`;
            const idNumber = learnerDetails?.fullId || "N/A";
            const grade = learnerDetails?.grade || "Grade 1";
            const monthlyFees = feeMap[grade] || {};

            const paymentsSnap = await getDocs(collection(db, "students", student.id, "payments"));
            const payments = {};
            paymentsSnap.forEach(doc => {
            const data = doc.data();
            const reason = data.reason || "";
            if (reason.toLowerCase().startsWith("schoolfees-")) {
                const month = reason.split("-")[1]?.trim();
                if (month) {
                const normalizedMonth = month.charAt(0).toUpperCase() + month.slice(1).toLowerCase();
                payments[normalizedMonth] = (payments[normalizedMonth] || 0) + Number(data.amount || 0);
                }
            }
            });

            let totalExpected = 0;
            let totalPaid = 0;

            Object.entries(monthlyFees).forEach(([month, expectedAmount]) => {
            const paid = payments[month] || 0;
            totalExpected += expectedAmount;
            totalPaid += paid;
            });

            const balance = totalExpected - totalPaid;

            if (balance > 0) {
            learnersWithBalances.push({
                name: fullName,
                id: idNumber,
                class: className || "Unassigned",
                balance: `R${balance.toLocaleString()}`,
            });
            }
        }

        setStudentsWithBalances(learnersWithBalances);
        };

        fetchStudentsWithBalances();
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
        navigate('/principal-dashboard');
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
        teachers: 0,
        events: 0,
        food: 0,
    });

    const [animatedCounts, setAnimatedCounts] = useState({
        students: '0000',
        teachers: '0000',
        events: '0000',
        food: '0000',
    });

    useEffect(() => {
        const db = getFirestore();

        const unsubStudents = onSnapshot(collection(db, 'students'), (snapshot) => {
        setCounts((prev) => ({ ...prev, students: snapshot.size }));
        });

        const unsubTeachers = onSnapshot(collection(db, 'teachers'), (snapshot) => {
        setCounts((prev) => ({ ...prev, teachers: snapshot.size }));
        });

        const unsubEvents = onSnapshot(collection(db, 'calendarEvents'), (snapshot) => {
        setCounts((prev) => ({ ...prev, events: snapshot.size }));
        });

        const unsubFood = onSnapshot(collection(db, 'foodMenu'), (snapshot) => {
        setCounts((prev) => ({ ...prev, food: snapshot.size }));
        });

        // Cleanup listeners on component unmount
        return () => {
        unsubStudents();
        unsubTeachers();
        unsubEvents();
        unsubFood();
        };
    }, []);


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

        animateValue(counts.students, 'students');
        animateValue(counts.teachers, 'teachers');
        animateValue(counts.events, 'events');
        animateValue(counts.food, 'food');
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
    const [chatOpen, setChatOpen] = useState(false);
    const chatRef = useRef(null);

    useEffect(() => {
        const handleClickOutside = (event) => {
        if (chatRef.current && !chatRef.current.contains(event.target)) {
            setChatOpen(false);
        }
        };
    
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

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
        case 'Principal Profile':
            setActiveContent('principalProfile');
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
        // case 'Export Data':
        //   setActiveContent('exportData');
        //   break;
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
        // case 'Generate Invoices':
        //     setActiveContent('generateInvoices');
        //     break;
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
        // case 'Online Payments':
        //     setActiveContent('onlinePayments');
        //     break;
        // case 'Outstanding Balances':
        //     setActiveContent('outstandingBalances');
        //     break;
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
        // case 'Record Payments':
        //     setActiveContent('recordPayments');
        //     break;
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
        // case 'View Payments':
        //     setActiveContent('viewPayments');
        //     break;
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
        // case 'All Fees Settings':
        //     setActiveContent('allFeesSettings');
        //     break;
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
    const principalMenuItems = [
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
            icon: <FaChalkboardTeacher />,
            label: 'Teacher Management',
            items: [
            { icon: <FaUsers />, label: 'View All Teachers' },
            { icon: <FaUserEdit />, label: 'Teacher Details' },
            { icon: <FaChalkboard />, label: 'Assign Subjects' },
            { icon: <FaUserEdit />, label: 'Teacher Attendance' },
            ],
        },
        {
            icon: <FaUsers />,
            label: 'Learner Management',
            items: [
            { icon: <FaUsers />, label: 'View Learners' },
            { icon: <FaUserEdit />, label: 'Edit Details' },
            { icon: <FaUserGraduate />, label: 'Assign Classes' },
            { icon: <FaUserGraduate />, label: 'Promote Learners' },
            { icon: <FaBook />, label: 'Attendance Register' },
            { icon: <FaUser />, label: 'Learners Parents' },
            ],
        },
        {
            icon: <FaClipboardCheck />,
            label: 'Admissions Management',
            items: [
            { icon: <FaClock />, label: 'Pending applications' },
            { icon: <FaClipboardList />, label: 'Accept / Reject applications' },
            ],
        },
        // {
        //     icon: <FaMoneyBill />,
        //     label: 'Finance Management',
        //     items: [
        //     { icon: <FaCoins />, label: 'All Fees Settings' },
        //     { icon: <FaRegCreditCard />, label: 'View Payments' },
        //     { icon: <FaFileInvoice />, label: 'Generate Invoices' },
        //     { icon: <FaMoneyBill />, label: 'Record Payments' },
        //     { icon: <FaBalanceScale />, label: 'Outstanding Balances' },
        //     { icon: <FaChartBar />, label: 'Financial Reports' },
        //     ],
        // },
        {
            icon: <FaBox />,
            label: 'Employee Management',
            items: [
            { icon: <FaUsers />, label: 'All Employees' },
            { icon: <FaUserEdit />, label: 'Employee Details' },
            { icon: <FaUsers />, label: 'Employee Attendance' },
            ],
        },
        {
            icon: <FaCalendarAlt />,
            label: 'Timetable & Activities',
            items: [
            { icon: <FaEdit />, label: 'Edit Timetables' },
            { icon: <FaCalendar />, label: 'View Timetables' },
            { icon: <FaTasks />, label: 'School Activities' },
            { icon: <FaCalendar />, label: 'Calendar Events' },
            ],
        },
        {
            icon: <FaBook />,
            label: 'Academics',
            items: [
            { icon: <FaBook />, label: 'Subjects & Classes' },
            { icon: <FaUpload />, label: 'Upload Materials' },
            { icon: <FaChartBar />, label: 'Manage Results' },
            { icon: <FaChartPie />, label: 'Performance Reports' },
            { icon: <FaClipboardList />, label: 'Assessments' },
            ],
        },
        {
            icon: <FaPrint />,
            label: 'Reports & Printing',
            items: [
            { icon: <FaPrint />, label: 'Printable Reports' },
            { icon: <FaFileExport />, label: 'Export Reports' },
            ],
        },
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
            ],
        },
        {
            icon: <FaCogs />,
            label: 'System Settings',
            items: [
            { icon: <FaUserCircle />, label: 'Principal Profile' },
            { icon: <FaLock />, label: 'Security Settings' },
            ],
        },
    ];

    return (
        <>
        <div className={`principal-dashboard ${sidebarCollapsed ? 'collapsed' : ''}`}>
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
            <div
            className="topbar-icon-box"
            title="Chat"
            onClick={() => setChatOpen(!chatOpen)}
            style={{ position: 'relative' }}
            >
            <FaEnvelope />
            {/* Green blinking dot for new messages */}
            <span className="chat-blink-dot" />
            </div>

            {chatOpen && (
            <div className="chats-panel" ref={chatRef}>
                <div className="chats-header">Messages</div>
                <div className="chats-messages">
                {[
                    {
                    sender: 'Teacher Brian',
                    text: 'Please check the latest assignment.',
                    time: '10:45 AM'
                    },
                    {
                    sender: 'Director Jane',
                    text: 'We need a meeting tomorrow.',
                    time: '9:30 AM'
                    },
                    {
                    sender: 'Parent Mark',
                    text: 'I’ve uploaded the fee receipt.',
                    time: 'Yesterday'
                    },
                    {
                    sender: 'Mr. Paul',
                    text: 'Exam results are out.',
                    time: '2 days ago'
                    },
                    {
                    sender: 'Reception',
                    text: 'New parent registered.',
                    time: '3 days ago'
                    },
                ].map((msg, index, array) => (
                    <React.Fragment key={index}>
                    <div
                        className="chat-message"
                        onClick={() => {
                        setChatOpen(false);
                        setActiveContent('chat');
                        toggleDropdown('Chat');
                        }}
                    >
                        <FaEnvelope className="message-icon" />
                        <div className="message-content">
                        <div className="message-sender">{msg.sender}</div>
                        <div className="message-text">{msg.text}</div>
                        <div className="message-time">{msg.time}</div>
                        </div>
                    </div>
                    {index < array.length - 1 && <hr className="chat-separator" />}
                    </React.Fragment>
                ))}
                </div>
                <div
                className="see-all-btn"
                onClick={() => {
                    setChatOpen(false);
                    setActiveContent('chat');
                    toggleDropdown('Chat');
                }}
                >
                View all messages
                </div>
            </div>
            )}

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
                <div className="user-name">Administrator</div>
                <div className="user-role">Admin</div>
                </div>
            </div>
            <hr className="dropdown-divider" />

            <div
                className="dropdown-btn"
                onClick={() => {
                setActiveContent('principalProfile');
                setProfileDropdownOpen(false);
                toggleDropdown('Principal Profile');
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

            {principalMenuItems.map((menu, index) => (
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
                <div
                    className="dashboard-widget"
                    onClick={() => handleItemClick('View Learners')}
                    style={{ cursor: 'pointer' }}
                    title="View Learners"
                >
                    <div className="widget-icon student-icon">
                    <FaUsers />
                    </div>
                    <div className="widget-content">
                    <p className="widget-title">Students</p>
                    <p className="widget-number">{animatedCounts.students}</p>
                    </div>
                </div>

                <div
                    className="dashboard-widget"
                    onClick={() => handleItemClick('View All Teachers')}
                    style={{ cursor: 'pointer' }}
                    title="View All Teachers"
                >
                    <div className="widget-icon teacher-icon">
                    <FaUserCog />
                    </div>
                    <div className="widget-content">
                    <p className="widget-title">Teachers</p>
                    <p className="widget-number">{animatedCounts.teachers}</p>
                    </div>
                </div>

                <div
                    className="dashboard-widget"
                    onClick={() => handleItemClick('School Activities')}
                    style={{ cursor: 'pointer' }}
                    title="School Activities"
                >
                    <div className="widget-icon event-icon">
                    <FaCalendarAlt />
                    </div>
                    <div className="widget-content">
                    <p className="widget-title">Events</p>
                    <p className="widget-number">{animatedCounts.events}</p>
                    </div>
                </div>

                <div
                    className="dashboard-widget"
                    onClick={() => handleItemClick('Food Details')}
                    style={{ cursor: 'pointer' }}
                    title="Food Details"
                >
                    <div className="widget-icon food-icon">
                    <FaUtensils />
                    </div>
                    <div className="widget-content">
                    <p className="widget-title">Foods</p>
                    <p className="widget-number">{animatedCounts.food}</p>
                    </div>
                </div>
                </div>

                {/* Dashboard Graphs Section */}
                <div className="dashboard-graphs-container">
                {/* School Performance */}
                <div className="school-performance">
                    <div className="graph-header">
                    <h3>📊 School Performance</h3>
                    <div className="performance-stats">
                        <div className="stat">
                        <div className="circle-icon maroon"></div>
                        <div>
                            <p>This Week</p>
                            <strong>R{feePerformance.thisWeekTotal.toLocaleString()}</strong>
                        </div>
                        </div>
                        <div className="stat">
                        <div className="circle-icon orange"></div>
                        <div>
                            <p>Last Week</p>
                            <strong>R{feePerformance.lastWeekTotal.toLocaleString()}</strong>
                        </div>
                        </div>
                    </div>
                    </div>

                    <div className="performance-graph" style={{ height: "290px" }}>
                    <Line
                        data={{
                        labels: feePerformance.labels,
                        datasets: [
                            {
                            label: "This Week",
                            data: feePerformance.thisWeekData,
                            borderColor: "maroon",
                            backgroundColor: "maroon",
                            tension: 0.4,
                            },
                            {
                            label: "Last Week",
                            data: feePerformance.lastWeekData,
                            borderColor: "orange",
                            backgroundColor: "orange",
                            tension: 0.4,
                            },
                        ],
                        }}
                        options={{
                        responsive: true,
                        maintainAspectRatio: false,
                        plugins: {
                            legend: { position: "bottom" },
                            tooltip: {
                            callbacks: {
                                label: (context) => {
                                return `${context.dataset.label}: R${context.parsed.y.toLocaleString()}`;
                                },
                            },
                            },
                        },
                        scales: {
                            y: {
                            beginAtZero: true,
                            title: {
                                display: true,
                                text: "Amount Collected",
                            },
                            ticks: {
                                callback: (val) => `R${val}`,
                            },
                            },
                        },
                        }}
                    />
                    </div>
                </div>

                {/* School Overview */}
                <div className="school-overview">
                    <div className="graph-header">
                    <h3>📈 School Overview</h3>
                    <div className="overview-buttons">
                        {["Week", "Month", "Year", "All"].map((range) => (
                        <button
                            key={range}
                            className={overviewRange === range ? "active-btn" : ""}
                            onClick={() => setOverviewRange(range)}
                        >
                            {range}
                        </button>
                        ))}
                    </div>
                    </div>

                    <div className="overview-graph" style={{ height: "280px", marginTop: "10px" }}>
                    <Line
                        data={{
                        labels: overviewData[overviewRange].labels,
                        datasets: [
                            {
                            label: "Students",
                            data: overviewData[overviewRange].students,
                            borderColor: "orange",
                            backgroundColor: "orange",
                            tension: 0.4,
                            },
                            {
                            label: "Revenue",
                            data: overviewData[overviewRange].revenue,
                            borderColor: "green",
                            backgroundColor: "green",
                            tension: 0.4,
                            },
                            {
                            label: "Balances",
                            data: overviewData[overviewRange].balances,
                            borderColor: "red",
                            backgroundColor: "red",
                            tension: 0.4,
                            },
                        ],
                        }}
                        options={{
                        responsive: true,
                        maintainAspectRatio: false,
                        plugins: {
                            legend: { position: "bottom" },
                            tooltip: {
                            callbacks: {
                                label: function (context) {
                                const label = context.dataset.label || "";
                                const value = context.parsed.y || 0;
                                if (label === "Revenue" || label === "Balances") {
                                    return `${label}: R${value.toLocaleString()}`;
                                }
                                return `${label}: ${value}`;
                                },
                            },
                            },
                        },
                        scales: {
                            y: {
                            beginAtZero: true,
                            ticks: {
                                callback: (val) => `R${val}`,
                            },
                            },
                        },
                        }}
                    />
                    </div>

                    <div className="overview-legend">
                    <div className="legend-item">
                        <div className="legend-dot orange"></div>
                        <span>Students</span>
                    </div>
                    <div className="legend-item">
                        <div className="legend-dot green"></div>
                        <span>Revenue</span>
                    </div>
                    <div className="legend-item">
                        <div className="legend-dot red"></div>
                        <span>Balances</span>
                    </div>
                    </div>
                </div>

                {/* Dashboard Calendar and Teacher Details */}
                <div className="dashboard-calendar-teacher">
                    <div className="school-calendar">
                    <div className="graph-header">
                        <h3>School Calendar</h3>
                    </div>
                    <Calendar
                        onChange={setDate}
                        value={date}
                        nextLabel=">"
                        prevLabel="<"
                        showNeighboringMonth={false}
                        showDoubleView={false}
                        navigationLabel={({ date, view }) =>
                        view === 'month' ? date.toLocaleString('default', { month: 'long', year: 'numeric' }) : ''
                        }
                        showNavigation={true}
                        tileClassName={({ date }) =>
                        new Date().toDateString() === date.toDateString() ? 'current-date' : 'calendar-number'
                        }
                    />
                    </div>

                    <div className="teacher-details">
                    <div className="graph-header">
                        <h3>Teacher Details</h3>
                    </div>
                    <div className="teacher-table-container">
                        <table className="teacher-table">
                        <thead>
                            <tr>
                            <th>Name</th>
                            <th>Subject</th>
                            <th>Qualification</th>
                            <th>Salary</th>
                            </tr>
                        </thead>
                        <tbody>
                            {currentTeachers.length === 0 ? (
                            <tr>
                                <td colSpan="4" style={{ textAlign: 'center' }}>No teachers found.</td>
                            </tr>
                            ) : (
                            currentTeachers.map((teacher, index) => (
                                <tr key={teacher.id || index}>
                                <td>{teacher.name}</td>
                                <td>{teacher.subject}</td>
                                <td>{teacher.qualification}</td>
                                <td>{teacher.salary}</td>
                                </tr>
                            ))
                            )}
                        </tbody>
                        </table>
                    </div>

                    <div className="pagination">
                        <button
                        onClick={() => setCurrentPage((prev) => Math.max(prev - 1, 1))}
                        disabled={currentPage === 1}
                        >
                        {'<'}
                        </button>

                        {[...Array(totalPages)].map((_, i) => (
                        <span
                            key={i}
                            className={`page-number ${currentPage === i + 1 ? 'active' : ''}`}
                            onClick={() => setCurrentPage(i + 1)}
                            style={{ cursor: 'pointer' }}
                        >
                            {i + 1}
                        </span>
                        ))}

                        <button
                        onClick={() => setCurrentPage((prev) => Math.min(prev + 1, totalPages))}
                        disabled={currentPage === totalPages}
                        >
                        {'>'}
                        </button>
                    </div>
                    </div>
                </div>

                {/* Students With Balances */}
                <div className="students-balances">
                    <div className="graph-header">
                    <h3>Learners With Balances</h3>
                    </div>
                    <div className="student-table-container">
                    <table className="student-table">
                        <thead>
                        <tr>
                            <th>Learner Name</th>
                            <th>ID Number</th>
                            <th>Class</th>
                            <th>Balance</th>
                            <th>Action</th>
                        </tr>
                        </thead>
                        <tbody>
                        {studentsWithBalances.length === 0 ? (
                            <tr>
                            <td colSpan="5" style={{ textAlign: "center" }}>No learners with balances</td>
                            </tr>
                        ) : (
                            studentsWithBalances.slice(0, 10).map((student, index) => (
                            <tr key={index}>
                                <td>
                                <div className="learner-name">
                                    <div className="avatar-placeholder">
                                    <i className="fas fa-user"></i>
                                    </div>
                                    <span>{student.name}</span>
                                </div>
                                </td>
                                <td>{student.id}</td>
                                <td>{student.class}</td>
                                <td>{student.balance}</td>
                                <td>
                                <button
                                    className="action-button"
                                    onClick={() => {
                                    Swal.fire({
                                        title: "Redirecting...",
                                        text: "You will be redirected to Outstanding Balances.",
                                        icon: "info",
                                        showCancelButton: true,
                                        confirmButtonText: "Okay",
                                    }).then((result) => {
                                        if (result.isConfirmed) {
                                        setActiveContent('outstandingBalances');
                                        }
                                    });
                                    }}
                                >
                                    View
                                </button>
                                </td>
                            </tr>
                            ))
                        )}
                        </tbody>
                    </table>
                    </div>
                    <div style={{ textAlign: "center", marginTop: "10px" }}>
                    <button
                        onClick={() => setActiveContent('outstandingBalances')}
                        style={{
                        background: "none",
                        border: "none",
                        color: "#007bff",
                        textDecoration: "underline",
                        cursor: "pointer",
                        fontSize: "14px"
                        }}
                    >
                        View All Learners With Balances
                    </button>
                    </div>
                    <div className="scroll-indicator">
                    <i className="fas fa-chevron-down"></i>
                    </div>
                </div>
                </div>
            </div>
            )}

            {/* {activeContent === 'dashboard' && <DashboardHome />} */}
            {activeContent === 'registerLearner' && <RegisterLearner />}
            {activeContent === 'activityLog' && <ActivityLog />}
            {activeContent === 'addUsers' && <AddUsers />}
            {activeContent === 'principalProfile' && <PrincipalProfile />}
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
            {/* {activeContent === 'generateInvoices' && <GenerateInvoices />} */}
            {activeContent === 'inbox' && <Inbox />}
            {activeContent === 'learnersParents' && <LearnersParents />}
            {activeContent === 'schoolActivities' && <SchoolActivities />}
            {activeContent === 'manageResults' && <ManageResults />}
            {activeContent === 'noteBook' && <NoteBook />}
            {activeContent === 'noticeBoard' && <NoticeBoard />}
            {activeContent === 'notifications' && <Notifications />}
            {/* {activeContent === 'onlinePayments' && <OnlinePayments />} */}
            {/* {activeContent === 'outstandingBalances' && <OutstandingBalances />} */}
            {activeContent === 'parentLogin' && <ParentLogin />}
            {activeContent === 'performanceReports' && <PerformanceReports />}
            {activeContent === 'printableReports' && <PrintableReports />}
            {activeContent === 'promoteLearners' && <PromoteLearners />}
            {activeContent === 'pendingDeletions' && <PendingDeletions />}
            {/* {activeContent === 'recordPayments' && <RecordPayments />} */}
            {activeContent === 'resetPasswords' && <ResetPasswords />}
            {activeContent === 'searchAnything' && <SearchAnything />}
            {activeContent === 'securitySettings' && <SecuritySettings />}
            {activeContent === 'sendMessages' && <SendMessages />}
            {activeContent === 'stopWatch' && <StopWatch />}
            {activeContent === 'subjectsAndClasses' && <SubjectsAndClasses />}
            {activeContent === 'uploadMaterials' && <UploadMaterials />}
            {activeContent === 'viewLearners' && <ViewLearners />}
            {/* {activeContent === 'viewPayments' && <ViewPayments />} */}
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
            {/* {activeContent === 'allFeesSettings' && <AllFeesSettings />} */}
            {activeContent === 'attendanceRegister' && <AttendanceRegister />}
            {activeContent === 'teacherAttendance' && <TeacherAttendance />}
            {activeContent === 'employeeAttendance' && <EmployeeAttendance />}

            {showWelcomePopup && (
            <div className="popup-overlay">
                <div className="popup">
                <h3>Welcome, Principal!</h3>
                <p>
                    Manage students, payments, and records efficiently while ensuring compliance with the system policies of Shermitex Global Academy.
                </p>
                <p>Please note that any changes you make will be saved for future review. To avoid mistakes, please be careful.</p>
                <button className="ok-button" onClick={handleOk}>OK</button>
                </div>
            </div>
            )}
        </div>
        </div>
        </>
    );
};

export default PrincipalDashboard;
