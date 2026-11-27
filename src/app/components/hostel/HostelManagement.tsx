import {
  getAllOutpasses,
  getOutpassHistory,
  approveOutpass,
  rejectOutpass
} from "../../services/outpassService";
import {
  getLeaveRequests,
  getLeaveHistory,
  approveLeave,
  rejectLeave
} from "../../../api/leaveService";
    import {
      getAllVacatingRequests,
      approveVacatingRequest,
      rejectVacatingRequest
    } from "../../services/vacatingService";
import {
  getAllRooms,
  createRoom,
  updateRoom
} from "../../services/hostelRoomService";
import {
  getAllRoomAllocations,
  getAvailableStudents,
  changeStudentRoom,
  removeStudentFromRoom
} from "../../services/hostelRoomAllocationService";
import {
  getStudentRegistrations,
  getAllStudentRegistrations
} from "../../services/studentRegistrationService";
import { useState, useEffect, useRef } from "react";
import * as signalR from "@microsoft/signalr";
import { App } from "@capacitor/app";
    import { toast } from 'sonner';
    import {
      Card,
      CardContent,
      Chip,
      Dialog,
      DialogContent,
      TextField,
      InputAdornment,
      IconButton,
    } from '@mui/material';
    import {
      Users,
      Plus,
      Edit2,
      CheckCircle2,
      X,
      UserCircle,
      Home,
      Search,
      Phone,
      ArrowLeft,
      User as UserIcon,
      UserCheck,
      DoorOpen,
      GraduationCap,
      FileText,
      Calendar,
      ChevronRight,
      AlertCircle,
      LogOut,
      Trash2,
      History,
      Clock,
    } from 'lucide-react';
    import DashboardLayout from '../common/DashboardLayout';
    import type { User } from '../../types';
import API_URL, { HUB_URL } from "../../../api/api";

    interface HostelManagementProps {
      user: User;
      onLogout: () => void;
    }

    interface StudentDetail {
      id: string;
      name: string;
      phone: string;
      profilePhoto?: string | null;
      college: string;
       email: string;
      department: string;
      year: string;
      batch: string;
      parentName: string;
      parentPhone: string;
      address: string;
      roomNumber: string;
      gender: 'boys' | 'girls';
    roommates: {
    name: string;
    phone: string;
    year: string;
    college: string;
  }[];
    }

    interface RoomData {
      roomNumber: string;
      capacity: number;
      gender: 'boys' | 'girls';
      students: StudentDetail[];
    }

    interface OutpassRequest {
      id: string;
      studentName: string;
      studentId: string;
      gender: 'boys' | 'girls';
        parentPhone?: string;
      type: 'outpass' | 'leave';
      reason: string;
      from: string;
      to: string;
      status: 'pending' | 'approved' | 'rejected';
      remarks?: string;
      // Leave-specific
      leaveType?: string;
      campus?: 'incampus' | 'outcampus';
      // Outpass-specific
      destination?: string;
      dateTimeOut?: string;
      returnTime?: string;
    }

    interface VacatingRequest {
      id: string;
      studentId: string;
      studentName: string;
      gender: 'boys' | 'girls';
      department: string;
      year: string;
      batch: string;
      roomNumber: string;
      phone: string;
      reason: string;
      requestDate: string;
      status: 'pending' | 'approved' | 'closed';
    }


    interface HistoryOutpass {
      id: string;
      studentName: string;
      studentId: string;
      gender: 'boys' | 'girls';
      reason: string;
      destination: string;
      dateTimeOut: string;
      expectedReturn: string;
      actualReturn?: string;
    }

interface HistoryLeave {
  id: string;
  studentName: string;
  studentId: string;
  gender: 'boys' | 'girls';

  leaveType: string;
  campus: 'incampus' | 'outcampus';

  fromDate: string;
  toDate: string;

  actualReturn?: string;

  status?: string;
  approvalStage?: string;

  firstApprovedBy?: string;
  secondApprovedBy?: string;
  finalApprovedBy?: string;

  approvedBy?: string;
  approvedDate?: string;

  rejectReason?: string;
  rejectedBy?: string;
}



    function getDelayMinutes(expected: string, actual: string): number {
      const exp = new Date(expected.replace(' ', 'T')).getTime();
      const act = new Date(actual.replace(' ', 'T')).getTime();
      return Math.round((act - exp) / 60000);
    }

    // Mobile bottom-sheet style dialog wrapper
    function BottomSheet({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: React.ReactNode }) {
      return (
        <Dialog
          open={open}
          onClose={onClose}
          fullWidth
          maxWidth="sm"
          sx={{
            '& .MuiDialog-paper': {
              borderRadius: '20px 20px 0 0',
              position: 'fixed',
              bottom: 0,
              m: 0,
              width: '100%',
              maxWidth: '100%',
              maxHeight: '90vh',
            },
            '& .MuiBackdrop-root': { bgcolor: 'rgba(0,0,0,0.5)' },
          }}
        >
          <div className="flex items-center justify-between px-5 pt-5 pb-3">
            <div className="w-10 h-1 bg-gray-300 rounded-full absolute top-3 left-1/2 -translate-x-1/2" />
            <h2 className="font-bold text-gray-800 text-base mt-2">{title}</h2>
            <IconButton size="small" onClick={onClose} sx={{ bgcolor: '#f3f4f6', borderRadius: 2 }}>
              <X size={16} />
            </IconButton>
          </div>
          <DialogContent sx={{ px: 2.5, pb: 3, pt: 0 }}>
            {children}
          </DialogContent>
        </Dialog>
        
      );
    }

    export default function HostelManagement({ user, onLogout }: HostelManagementProps) {
      const connectionRef =
useRef<signalR.HubConnection | null>(null);
      const [activeScreen, setActiveScreen] = useState<string | null>(null);
const role =
  user.staffRole?.toLowerCase() ||
  user.role?.toLowerCase() ||
  "";

const isManagement =
  role === "management";

const isAdminOffice =
  role === "admin office";

const canManageAdmissions =
  isManagement || isAdminOffice;

const canManageVacating =
  isManagement || isAdminOffice;

const canManageBoysHostel =
  isManagement || user.canManageBoysHostel === true;

const canManageGirlsHostel =
  isManagement || user.canManageGirlsHostel === true;

const canManageHostel =
  canManageBoysHostel || canManageGirlsHostel;
const allowedHostelGenders = [
  ...(canManageBoysHostel ? ["boys"] : []),
  ...(canManageGirlsHostel ? ["girls"] : [])
];
const canViewHostelReports =
  isManagement;

const defaultGender =
  canManageGirlsHostel && !canManageBoysHostel
    ? "girls"
    : "boys";

    const [roomGender, setRoomGender] =
      useState<'boys' | 'girls'>(defaultGender);

    const [outpassGender, setOutpassGender] =
      useState<'boys' | 'girls'>(defaultGender);

const [applicationGender, setApplicationGender] =
  useState<"boys" | "girls">(defaultGender);
      const [vacatingGender, setVacatingGender] =
      useState<'boys' | 'girls'>(defaultGender);
    const [historyGender, setHistoryGender] =
      useState<'boys' | 'girls'>(defaultGender);
      const [reportGender, setReportGender] =
useState<'boys' | 'girls'>(defaultGender);

const [reportType, setReportType] =
useState("students");
const [reportCollege, setReportCollege] =
useState("All");
const [reportPeriod, setReportPeriod] =
useState("3years");
useEffect(() => {
  if (
    roomGender === "girls" &&
    !canManageGirlsHostel
  ) {
    setRoomGender("boys");
  }

  if (
    roomGender === "boys" &&
    !canManageBoysHostel &&
    canManageGirlsHostel
  ) {
    setRoomGender("girls");
  }

  if (
    outpassGender === "girls" &&
    !canManageGirlsHostel
  ) {
    setOutpassGender("boys");
  }

  if (
    outpassGender === "boys" &&
    !canManageBoysHostel &&
    canManageGirlsHostel
  ) {
    setOutpassGender("girls");
  }

  if (
    applicationGender === "girls" &&
    !canManageGirlsHostel
  ) {
    setApplicationGender("boys");
  }

  if (
    applicationGender === "boys" &&
    !canManageBoysHostel &&
    canManageGirlsHostel
  ) {
    setApplicationGender("girls");
  }

  if (
    vacatingGender === "girls" &&
    !canManageGirlsHostel
  ) {
    setVacatingGender("boys");
  }

  if (
    vacatingGender === "boys" &&
    !canManageBoysHostel &&
    canManageGirlsHostel
  ) {
    setVacatingGender("girls");
  }

  if (
    historyGender === "girls" &&
    !canManageGirlsHostel
  ) {
    setHistoryGender("boys");
  }

  if (
    historyGender === "boys" &&
    !canManageBoysHostel &&
    canManageGirlsHostel
  ) {
    setHistoryGender("girls");
  }

  if (
    reportGender === "girls" &&
    !canManageGirlsHostel
  ) {
    setReportGender("boys");
  }

  if (
    reportGender === "boys" &&
    !canManageBoysHostel &&
    canManageGirlsHostel
  ) {
    setReportGender("girls");
  }
}, [
  roomGender,
  outpassGender,
  applicationGender,
  vacatingGender,
  historyGender,
  reportGender,
  canManageBoysHostel,
  canManageGirlsHostel
]);
const [fromDate, setFromDate] =
useState("");

const [toDate, setToDate] =
useState("");

const downloadReport = async () => {
  try {

   let url =
  `${API_URL}/Reports/export` +
  `?type=${reportType}` +
  `&gender=${reportGender}` +
  `&college=${encodeURIComponent(reportCollege)}` +
  `&period=${reportPeriod}` +
  `&fromDate=${fromDate}` +
  `&toDate=${toDate}`;

    const response = await fetch(url);

    if (!response.ok) {
      toast.error("Download Failed");
      return;
    }

    const blob = await response.blob();

    const downloadUrl =
      window.URL.createObjectURL(blob);

    const a =
      document.createElement("a");

    a.href = downloadUrl;

    a.download =
      `${reportGender}_${reportType}.xlsx`;

    document.body.appendChild(a);

    a.click();

    a.remove();

    window.URL.revokeObjectURL(downloadUrl);

    toast.success("Excel Downloaded");

  } catch {

    toast.error("Download Failed");

  }
};
  const [historyType, setHistoryType] =
    useState<
      'outpass' |
      'leave' |
      'applications' |
      'vacating'
    >('outpass');
    const [historySearch, setHistorySearch] = useState("");

const [historyCollege, setHistoryCollege] =
  useState("All");

const [historyPeriod, setHistoryPeriod] =
  useState("all");

const [historyFromDate, setHistoryFromDate] =
  useState("");

const [historyToDate, setHistoryToDate] =
  useState("");

const [historyError, setHistoryError] = useState("");
const [historyLoading, setHistoryLoading] = useState(false);

const [searchQuery, setSearchQuery] = useState('');
const [outpassSearch, setOutpassSearch] = useState('');
const [leaveSearch, setLeaveSearch] = useState('');
const canApproveStage = (
  approvalStage?: string | null,
  status?: string | null
) => {

  const currentStatus = String(status ?? "")
    .trim()
    .toLowerCase();

  // Never show buttons after final decision
  if (
    currentStatus === "approved" ||
    currentStatus === "rejected" ||
    currentStatus === "cancelled" ||
    currentStatus === "completed"
  ) {
    return false;
  }

  const stage = String(approvalStage ?? "None")
    .trim()
    .toLowerCase();

  const currentRole = String(
    user.staffRole ?? user.role ?? ""
  )
    .trim()
    .toLowerCase()
    .replace(/[-_]/g, " ")
    .replace(/\s+/g, " ");

  // ================================
  // CLASS INCHARGE
  // ================================
  // Can approve ONLY a new request.
  if (
    currentRole === "class incharge" ||
    currentRole === "class in-charge" ||
    currentRole === "class in charge"
  ) {
    return stage === "none" || stage === "";
  }

  // ================================
  // HOSTEL INCHARGE
  // ================================
  // Can approve after Class Incharge.
  if (
    currentRole === "hostel incharge" ||
    currentRole === "hostel in-charge" ||
    currentRole === "hostel in charge"
  ) {
    return (
      stage === "none" ||
      stage === "firstapproved"
    );
  }

  // ================================
  // PRINCIPAL
  // ================================
  if (currentRole === "principal") {
    return (
      stage !== "finalapproved" &&
      stage !== "rejected"
    );
  }

  // ================================
  // MANAGEMENT
  // ================================
  if (currentRole === "management") {
    return stage !== "finalapproved";
  }

  // ================================
  // ADMIN
  // ================================
  if (
    currentRole === "admin" ||
    currentRole === "system admin" ||
    currentRole === "admin office"
  ) {
    return stage !== "finalapproved";
  }

  return false;
};
// =====================================================
// LEAVE APPROVAL FLOW
// =====================================================

const canApproveLeaveStage = (
  approvalStage?: string | null,
  status?: string | null
) => {

  const currentStatus =
    String(status ?? "").trim().toLowerCase();

  // Do not show Approve / Reject after decision
  if (
    currentStatus === "approved" ||
    currentStatus === "rejected" ||
    currentStatus === "cancelled" ||
    currentStatus === "completed"
  ) {
    return false;
  }

  const stage =
    String(approvalStage ?? "None").trim() || "None";

  const currentRole =
    user.staffRole?.trim().toLowerCase() ||
    user.role?.trim().toLowerCase() ||
    "";

  // Management
  if (currentRole === "management") {
    return stage !== "FinalApproved";
  }

  // System Admin / Admin
  if (
    currentRole === "system admin" ||
    currentRole === "admin"
  ) {
    return stage !== "FinalApproved";
  }

  // Principal
  if (currentRole === "principal") {
    return stage !== "FinalApproved";
  }

  // Hostel Incharge
  if (currentRole === "hostel incharge") {
    return (
      stage === "None" ||
      stage === "FirstApproved"
    );
  }

  // Class Incharge
  if (currentRole === "class incharge") {
    return stage === "None";
  }

  return false;
};
const [selectedStudent, setSelectedStudent] = useState<StudentDetail | null>(null);
const [fullPhotoOpen, setFullPhotoOpen] =
  useState(false);

const [fullPhotoUrl, setFullPhotoUrl] =
  useState<string | null>(null);

  // =====================================================
// STUDENT PROFILE PHOTO HELPERS
// =====================================================

const getStudentPhoto = (
  studentId: any,
  fallbackPhoto?: any
) => {
  // 1. Use photo already returned by the current item
  if (fallbackPhoto) {
    return fallbackPhoto;
  }

  if (!studentId) {
    return null;
  }

  // 2. Find the student from the main hostel student list
  const student = hostelStudents.find(
    (s: any) =>
      String(s.id ?? "")
        .trim()
        .toLowerCase() ===
      String(studentId)
        .trim()
        .toLowerCase()
  );

  return (
    student?.profilePhoto ??
    student?.ProfilePhoto ??
    null
  );
};


const getStudentPhotoUrl = (
  studentId: any,
  fallbackPhoto?: any
) => {
  const photo = getStudentPhoto(
    studentId,
    fallbackPhoto
  );

  if (!photo) {
    return null;
  }

  // Already a complete URL
  if (
    String(photo).startsWith("http://") ||
    String(photo).startsWith("https://")
  ) {
    return String(photo);
  }

  // Relative API path
  return `https://api.madhapharma.in${photo}`;
};


const openStudentPhoto = (
  studentId: any,
  fallbackPhoto?: any
) => {
  const photoUrl = getStudentPhotoUrl(
    studentId,
    fallbackPhoto
  );

  if (!photoUrl) {
    return;
  }

  setFullPhotoUrl(photoUrl);
  setFullPhotoOpen(true);
};

      const closeStudentSheet = () => {
    setStudentSheetOpen(false);
  };
      const [studentSheetOpen, setStudentSheetOpen] =
  useState(false);
    const [rooms, setRooms] = useState<any[]>([]);
const [hostelStudents, setHostelStudents] = useState<any[]>([]);
// =====================================================
// OPEN FULL STUDENT PROFILE FROM ANY STUDENT RECORD
// =====================================================
const openStudentProfile = (studentId: any) => {
  if (!studentId) {
    toast.error("Student ID not found");
    return;
  }

  const student = hostelStudents.find(
    (s: any) =>
      String(s.id ?? "")
        .trim()
        .toLowerCase() ===
      String(studentId)
        .trim()
        .toLowerCase()
  );

  if (!student) {
    toast.error("Student profile not found");
    console.log("STUDENT PROFILE NOT FOUND:", studentId);
    return;
  }

  setSelectedStudent({
    id: student.id ?? "",
    name: student.name ?? student.studentName ?? "",
    phone: student.phone ?? student.Phone ?? "",
    profilePhoto:
      student.profilePhoto ??
      student.ProfilePhoto ??
      null,
    college:
      student.college ??
      student.collegeName ??
      "",
    email:
      student.email ??
      student.Email ??
      "",
    department:
      student.department ??
      student.Department ??
      "",
    year:
      student.year ??
      student.Year ??
      "",
    batch:
      student.batch ??
      student.Batch ??
      "",
    parentName:
      student.parentName ??
      student.ParentName ??
      "",
    parentPhone:
      student.parentPhone ??
      student.ParentPhone ??
      "",
    address:
      student.address ??
      student.Address ??
      "",
    roomNumber:
      student.roomNumber ??
      "",
    gender:
      student.gender === "male" ||
      student.gender === "boys"
        ? "boys"
        : "girls",
    roommates:
      student.roommates ?? []
  });
};

const loadHostelStudents = async () => {
  try {
    console.log("========== LOADING DASHBOARD STUDENTS ==========");

    // FIRST: Load students
    const data = await getStudentRegistrations(
      isManagement ? null : user.college
    );

    console.log("========== STUDENT API SUCCESS ==========");
    console.log("REGISTRATIONS:", data);
    console.log(
      "STUDENT COUNT:",
      Array.isArray(data) ? data.length : "NOT ARRAY"
    );

    if (!Array.isArray(data)) {
      console.error("Student API did not return an array:", data);
      setHostelStudents([]);
      return;
    }

    // IMPORTANT:
    // Show students immediately.
    // Do NOT wait for room allocations.
    const students = data.map((student: any) => {
      const studentId =
        student.studentId ??
        student.StudentId ??
        student.id ??
        "";

      return {
        id: studentId,
profilePhoto:
  student.profilePhoto ??
  student.ProfilePhoto ??
  null,

        name:
          student.studentName ??
          student.StudentName ??
          student.name ??
          "",

        phone:
          student.phone ??
          student.Phone ??
          "",

        email:
          student.email ??
          student.Email ??
          "",

        college:
          student.collegeName ??
          student.CollegeName ??
          "",

        department:
          student.department ??
          student.Department ??
          "",

        year:
          student.year ??
          student.Year ??
          "",

        batch:
          student.batch ??
          student.Batch ??
          "",

        parentName:
          student.parentName ??
          student.ParentName ??
          "",

        parentPhone:
          student.parentPhone ??
          student.ParentPhone ??
          "",

        address:
          student.address ??
          student.Address ??
          "",

        gender:
          String(
            student.gender ??
            student.Gender ??
            ""
          ).toLowerCase() === "male"
            ? "boys"
            : "girls",

        roomNumber: "",

        roommates: []
      };
    });

    // SHOW STUDENTS NOW
    setHostelStudents(students);

    console.log(
      "DASHBOARD STUDENTS LOADED:",
      students.length
    );

    // SECOND: Load room allocations in background
    try {
      const allocationsData =
        await getAllRoomAllocations();

      console.log(
        "ALLOCATIONS:",
        allocationsData
      );

      const studentsWithRooms =
        students.map((student: any) => {
          const allocation =
            allocationsData.find(
              (a: any) =>
                String(a.studentId).trim() ===
                String(student.id).trim()
            );

          if (!allocation) {
            return student;
          }

          const roommates =
            allocationsData
              .filter(
                (a: any) =>
                  String(a.roomNumber).trim() ===
                    String(
                      allocation.roomNumber
                    ).trim() &&
                  String(a.studentId).trim() !==
                    String(student.id).trim()
              )
              .map((rm: any) => {
                const rmRegistration =
                  data.find(
                    (r: any) =>
                      String(
                        r.studentId ??
                        r.StudentId ??
                        ""
                      ).trim() ===
                      String(
                        rm.studentId
                      ).trim()
                  );

                return {
                  name:
                    rm.studentName ??
                    rm.StudentName ??
                    rmRegistration?.studentName ??
                    rmRegistration?.StudentName ??
                    "",

                  phone:
                    rmRegistration?.phone ??
                    rmRegistration?.Phone ??
                    rm.phone ??
                    "",

                  year:
                    rmRegistration?.year ??
                    rmRegistration?.Year ??
                    "",

                  college:
                    rmRegistration?.collegeName ??
                    rmRegistration?.CollegeName ??
                    ""
                };
              });

          return {
            ...student,
            roomNumber:
              allocation.roomNumber ?? "",
            roommates
          };
        });

      // Update room information after it arrives
      setHostelStudents(studentsWithRooms);

      console.log(
        "STUDENTS + ROOMS UPDATED:",
        studentsWithRooms.length
      );

    } catch (allocationError) {
      console.error(
        "ROOM ALLOCATION LOAD FAILED:",
        allocationError
      );

      // Students remain visible even if allocations fail
    }

  } catch (error) {
       console.error(
      "========== FAILED TO LOAD STUDENTS ==========",
      error
    );
  }
};

const loadRooms = async () => {
  try {
    // Get all rooms
const [
  roomsData,
  allocationsData,
  registrationsData
] = await Promise.all([
  getAllRooms(
    isManagement ? null : user.college
  ),
  getAllRoomAllocations(),
  getStudentRegistrations(
    isManagement ? null : user.college
  )
]);

    // Create a Set of students allowed for this user.
    const allowedStudentIds = new Set(
      registrationsData.map((s: any) =>
        String(
          s.studentId ??
          s.StudentId ??
          s.id ??
          ""
        ).trim()
      )
    );

    const rooms = roomsData.map((room: any) => ({
      roomNumber: room.roomNumber,
      capacity: room.capacity,

      gender:
        room.gender?.toLowerCase() === "male"
          ? "boys"
          : "girls",

      students: allocationsData
        .filter(
          (a: any) =>
            String(a.roomNumber).trim() ===
              String(room.roomNumber).trim() &&
            (
              // Management sees everyone
              isManagement ||

              // Other staff see only their college students
              allowedStudentIds.has(
                String(a.studentId).trim()
              )
            )
        )
        .map((a: any) => {

          // Find registration details for this student
          const registration = registrationsData.find(
            (r: any) =>
              String(
                r.studentId ??
                r.StudentId ??
                r.id ??
                ""
              ).trim() ===
              String(a.studentId).trim()
          );

          // Find roommates
          const roommates = allocationsData
            .filter(
              (x: any) =>
                String(x.roomNumber).trim() ===
                  String(a.roomNumber).trim() &&
                String(x.studentId).trim() !==
                  String(a.studentId).trim() &&

                (
                  // Management sees all roommates
                  isManagement ||

                  // Other staff see only roommates
                  // belonging to their college
                  allowedStudentIds.has(
                    String(x.studentId).trim()
                  )
                )
            )
            .map((x: any) => {

              const rmRegistration =
                registrationsData.find(
                  (r: any) =>
                    String(
                      r.studentId ??
                      r.StudentId ??
                      r.id ??
                      ""
                    ).trim() ===
                    String(x.studentId).trim()
                );

              return {
                name:
                  x.studentName ??
                  x.StudentName ??
                  rmRegistration?.studentName ??
                  rmRegistration?.StudentName ??
                  "",

                phone:
                  rmRegistration?.phone ??
                  rmRegistration?.Phone ??
                  x.phone ??
                  "",

                year:
                  rmRegistration?.year ??
                  rmRegistration?.Year ??
                  x.year ??
                  "",

                college:
                  rmRegistration?.collegeName ??
                  rmRegistration?.CollegeName ??
                  ""
              };
            });

          return {
            id: a.studentId,
profilePhoto:
    registration?.profilePhoto ??
    registration?.ProfilePhoto ??
    null,
            name:
              a.studentName ??
              a.StudentName ??
              registration?.studentName ??
              registration?.StudentName ??
              "",

            phone:
              registration?.phone ??
              registration?.Phone ??
              a.phone ??
              "",

            email:
              registration?.email ??
              registration?.Email ??
              a.email ??
              "",

            college:
              registration?.collegeName ??
              registration?.CollegeName ??
              "",

            department:
              registration?.department ??
              registration?.Department ??
              "",

            year:
              registration?.year ??
              registration?.Year ??
              "",

            batch:
              registration?.batch ??
              registration?.Batch ??
              "",

            parentName:
              registration?.parentName ??
              registration?.ParentName ??
              "",

            parentPhone:
              registration?.parentPhone ??
              registration?.ParentPhone ??
              "",

            address:
              registration?.address ??
              registration?.Address ??
              "",

            roomNumber:
              a.roomNumber,

            gender:
              String(
                a.gender ??
                a.Gender ??
                room.gender ??
                ""
              ).toLowerCase() === "male"
                ? "boys"
                : "girls",

            roommates
          };
        })
    }));

    console.log("========== ROOMS ==========");
    console.log("COLLEGE:", user.college);
    console.log("IS MANAGEMENT:", isManagement);
    console.log("REGISTRATIONS:", registrationsData);
    console.log("ALLOCATIONS:", allocationsData);
    console.log("ROOMS:", rooms);

    setRooms(rooms);

  } catch (error) {
    console.error("FAILED TO LOAD ROOMS:", error);
    setRooms([]);
  }
};
      const [outpasses, setOutpasses] =
      useState<any[]>([]);
const [leaveRequests, setLeaveRequests] = useState<any[]>([]);
// =====================================================
// GET PARENT PHONE FROM STUDENT REGISTRATION
// =====================================================
const getParentPhone = (studentId: any) => {
  if (!studentId) return "";

  const student = hostelStudents.find(
    (s: any) =>
      String(s.id ?? "").trim().toLowerCase() ===
      String(studentId).trim().toLowerCase()
  );

  return (
    student?.parentPhone ??
    student?.ParentPhone ??
    ""
  );
};
const [leaveHistory, setLeaveHistory] =
  useState<any[]>([]);
useEffect(() => {
  if (!user?.userId) return;

  console.log("LOADING OUTPASSES FOR USER:", user.userId);
  console.log("USER COLLEGE:", user.college);
  console.log("USER ROLE:", user.staffRole || user.role);

  loadOutpasses();
  loadOutpassHistory();
}, [
  user?.userId,
  user?.college,
  user?.assignedYear,
  isManagement
]);
useEffect(() => {
  if (!user?.userId) return;

  loadLeaveRequests();
  loadLeaveHistory();
}, [
  user?.userId,
  user?.college,
  user?.assignedYear,
  isManagement
]);
const loadLeaveRequests = async () => {
  try {
    const data = await getLeaveRequests(
      isManagement ? null : user.college
    );

    console.log("========== LEAVE API ==========");
    console.log("COLLEGE:", user.college);
    console.log("DATA:", data);

    setLeaveRequests(data);
  } catch (error) {
    console.error("FAILED TO LOAD LEAVES:", error);
    setLeaveRequests([]);
  }
};
const loadOutpassHistory = async () => {
  try {
    console.log(
      "========== LOADING OUTPASS HISTORY =========="
    );

    console.log("USER ID:", user.userId);
    console.log(
      "ROLE:",
      user.staffRole || user.role
    );
    console.log(
      "COLLEGE:",
      user.college
    );
    console.log(
      "ASSIGNED YEAR:",
      user.assignedYear
    );

    const data = await getOutpassHistory();

    console.log(
      "OUTPASS HISTORY RECEIVED:",
      data
    );

    console.log(
      "OUTPASS HISTORY COUNT:",
      Array.isArray(data)
        ? data.length
        : "NOT ARRAY"
    );

    setOutpassHistory(
      Array.isArray(data)
        ? data
        : []
    );

  } catch (error) {

    console.error(
      "========== OUTPASS HISTORY FAILED ==========",
      error
    );

    setOutpassHistory([]);
  }
};
const loadLeaveHistory = async () => {
  try {
    console.log(
      "========== LOADING LEAVE HISTORY =========="
    );

    console.log("USER ID:", user.userId);
    console.log(
      "ROLE:",
      user.staffRole || user.role
    );
    console.log(
      "COLLEGE:",
      user.college
    );
    console.log(
      "ASSIGNED YEAR:",
      user.assignedYear
    );

    const data = await getLeaveHistory();

    console.log(
      "LEAVE HISTORY RECEIVED:",
      data
    );

    console.log(
      "LEAVE HISTORY COUNT:",
      Array.isArray(data)
        ? data.length
        : "NOT ARRAY"
    );

    setLeaveHistory(
      Array.isArray(data)
        ? data
        : []
    );

  } catch (error) {

    console.error(
      "========== LEAVE HISTORY FAILED ==========",
      error
    );

    setLeaveHistory([]);
  }
};
    const handleApprove = async (
      id: number
    ) => {
      try {
        await approveOutpass(id);

        toast.success(
          "Outpass Approved"
        );

        loadOutpasses();
      } catch {
        toast.error(
          "Approval Failed"
        );
      }
    };
const handleApproveLeave = async (id: number) => {
  try {
    console.log("APPROVING LEAVE ID:", id);

    const result = await approveLeave(id);

    console.log("APPROVE LEAVE RESPONSE:", result);

    toast.success("Leave Approved");

    await loadLeaveRequests();

  } catch (error) {
    console.error("APPROVE LEAVE ERROR:", error);

    toast.error(
      error instanceof Error
        ? error.message
        : "Approval Failed"
    );
  }
};
    const handleReject = async (
      id: number
    ) => {
      await rejectOutpass(id);

      loadOutpasses();
    };
const handleRejectLeave = async (
  id: number,
  rejectReason: string
) => {

  try {

    if (!rejectReason.trim()) {

      toast.error(
        "Please enter rejection reason"
      );

      return;
    }

    await rejectLeave(
      id,
      rejectReason
    );

    toast.success(
      "Leave Rejected"
    );

    await loadLeaveRequests();

  } catch (error) {

    console.error(
      "REJECT LEAVE ERROR:",
      error
    );

    toast.error(
      error instanceof Error
        ? error.message
        : "Rejection Failed"
    );
  }
};
const loadOutpasses = async () => {
  try {
    const data = await getAllOutpasses(
      isManagement ? null : user.college
    );

    console.log("========== OUTPASS API ==========");
    console.log("COLLEGE:", user.college);
    console.log("IS MANAGEMENT:", isManagement);
    console.log("DATA:", data);

    setOutpasses(data);
  } catch (error) {
    console.error("FAILED TO LOAD OUTPASSES:", error);
    setOutpasses([]);
  }
};
      const [vacatingRequests, setVacatingRequests] =
      useState<any[]>([]);
      const [applicationHistory, setApplicationHistory] =
    useState<any[]>([]);
const [outpassHistory, setOutpassHistory] =
  useState<any[]>([]);
  const [vacatingHistory, setVacatingHistory] =
    useState<any[]>([]);
      useEffect(() => {
      loadVacatingRequests();
    }, []);

    const loadVacatingRequests = async () => {
  try {
    const data =
      await getAllVacatingRequests(
        isManagement ? null : user.college
      );

    console.log("========== VACATING API ==========");
    console.log("COLLEGE:", user.college);
    console.log("IS MANAGEMENT:", isManagement);
    console.log("DATA:", data);

    setVacatingRequests(data);
  } catch (error) {
    console.error(
      "FAILED TO LOAD VACATING:",
      error
    );

    setVacatingRequests([]);
  }
};
      const handleApproveVacating =
      async (id: number) => {
        try {
          await approveVacatingRequest(id);

          toast.success(
            "Vacating Request Approved"
          );

          loadVacatingRequests();
        } catch {
          toast.error(
            "Approval Failed"
          );
        }
      };

    const handleRejectVacating =
      async (id: number) => {
        try {
          await rejectVacatingRequest(id);

          toast.success(
            "Vacating Request Rejected"
          );

          loadVacatingRequests();
        } catch {
          toast.error(
            "Reject Failed"
          );
        }
      };
const loadApplicationHistory = async () => {
    try {
      const response = await fetch(
        `${API_URL}/StudentRegistrations/history`,
        {
          headers: {
            Authorization: `Bearer ${localStorage.getItem("authToken")}`,
          },
        }
      );

      const data = await response.json();

      setApplicationHistory(data);
    } catch (error) {
      console.error(error);
    }
  };
const loadVacatingHistory = async () => {
    try {
      const response = await fetch(
        `${API_URL}/Vacating/history`,
        {
          headers: {
            Authorization: `Bearer ${localStorage.getItem("authToken")}`,
          },
        }
      );

      const data = await response.json();

      console.log("VACATING HISTORY:", data);

      setVacatingHistory(data);
    } catch (error) {
      console.error(error);
    }
  };
      const [applications, setApplications] = useState([]);
      
  const pendingOutpasses = outpasses.filter(o => {
  const gender = o.gender?.toLowerCase();

  const matchesGender =
    outpassGender === "boys"
      ? gender === "male"
      : gender === "female";

  const search = outpassSearch.trim().toLowerCase();

  const matchesSearch =
    !search ||
    String(
      o.studentName ??
      o.StudentName ??
      ""
    ).toLowerCase().includes(search) ||

    String(
      o.studentId ??
      o.StudentId ??
      ""
    ).toLowerCase().includes(search) ||

    String(
      o.registerNumber ??
      o.RegisterNumber ??
      ""
    ).toLowerCase().includes(search) ||

    String(
      o.phone ??
      o.Phone ??
      ""
    ).toLowerCase().includes(search);

  return (
    matchesGender &&
    o.status?.toLowerCase() === "pending" &&
    matchesSearch
  );
});

const pendingLeaves = leaveRequests.filter(o => {
  const gender = o.gender?.toLowerCase();

  const matchesGender =
    outpassGender === "boys"
      ? gender === "male"
      : gender === "female";

  const search = leaveSearch.trim().toLowerCase();

  const matchesSearch =
    !search ||
    String(
      o.studentName ??
      o.StudentName ??
      ""
    ).toLowerCase().includes(search) ||

    String(
      o.studentId ??
      o.StudentId ??
      ""
    ).toLowerCase().includes(search) ||

    String(
      o.registerNumber ??
      o.RegisterNumber ??
      ""
    ).toLowerCase().includes(search) ||

    String(
      o.phone ??
      o.Phone ??
      ""
    ).toLowerCase().includes(search);

  return (
    matchesGender &&
    o.status?.toLowerCase() === "pending" &&
    matchesSearch
  );
});
 useEffect(() => {

  // Dashboard data
  loadRooms();
  loadHostelStudents();

  // Other hostel management data
  loadApplications();
  loadVacatingRequests();

  loadApplicationHistory();
  loadVacatingHistory();

}, []);
    useEffect(() => {

  const connection =
  new signalR.HubConnectionBuilder()
    .withUrl(HUB_URL)
    .withAutomaticReconnect()
    .build();

  connectionRef.current = connection;

  connection.on("HostelApplicationCreated", async () => {

    await loadApplications();

  });

  connection.on("HostelApplicationUpdated", async () => {

    await loadApplications();

    await loadRooms();

  });

  connection.on("OutpassCreated", async () => {

    await loadOutpasses();

  });

  connection.on("OutpassUpdated", async () => {

    await loadOutpasses();

  });

  connection.on("LeaveCreated", async () => {

    await loadLeaveRequests();

  });

  connection.on("LeaveUpdated", async () => {

    await loadLeaveRequests();

  });

 connection.on("VacatingCreated", async () => {

    await loadVacatingRequests();
    await loadVacatingHistory();

});

connection.on("VacatingUpdated", async () => {

    await loadVacatingRequests();
    await loadVacatingHistory();
    await loadRooms();

});

connection.on("RoomUpdated", async () => {

    await loadRooms();

});

  connection.on("RoomAllocationUpdated", async () => {

    await loadRooms();

  });

   connection.onreconnected(() => {
    refreshRef.current();
  });

  connection.onclose(() => {
    // Automatic reconnect gave up (e.g. phone slept overnight): try again
    setTimeout(() => {
      connection.start().then(() => refreshRef.current()).catch(console.error);
    }, 5000);
  });

  connection
    .start()
    .catch(console.error);

  return () => {

    connection.stop();

  };

}, []);

    useEffect(() => {
    loadHistory();
  }, []);
      // Reject dialog
      const [rejectSheet, setRejectSheet] = useState<{ open: boolean; id: string; type: string }>({ open: false, id: '', type: '' });
      const [rejectRemark, setRejectRemark] = useState('');

      // Add Room sheet
      const [addRoomSheet, setAddRoomSheet] = useState(false);
      const [newRoomNum, setNewRoomNum] = useState('');
      const [newRoomCap, setNewRoomCap] = useState('');

      // Edit Room sheet
      const [editRoomSheet, setEditRoomSheet] = useState<{ open: boolean; room: RoomData | null }>({ open: false, room: null });
      const [editRoomCap, setEditRoomCap] = useState('');
      const [editRoomNum, setEditRoomNum] = useState('');

      // Add Student sheet
      const [addStudentSheet, setAddStudentSheet] = useState<{ open: boolean; roomNumber: string }>({ open: false, roomNumber: '' });
      const [availableStudents, setAvailableStudents] =
      useState<any[]>([]);
      const [addStudentId, setAddStudentId] = useState('');
      const [addStudentName, setAddStudentName] = useState('');
      const [addStudentPhone, setAddStudentPhone] = useState('');
      const [moveStudentSheet, setMoveStudentSheet] =
  useState({
    open: false,
    studentId: "",
    currentRoom: ""
  });
  const [removeDialog, setRemoveDialog] = useState({
  open: false,
  studentId: "",
  studentName: ""
});
const [selectedNewRoom, setSelectedNewRoom] = useState("");
const loadApplications = async () => {
  try {
       const data =
  await getAllStudentRegistrations(
    isManagement ? null : user.college
  );

    console.log("APPLICATIONS API", data);

    setApplications(data);

  } catch (error) {
    console.error(error);
  }
};
 const loadHistory = async () => {

setHistoryLoading(true);
setHistoryError("");

  try {
    const collegeParam =
      isManagement
        ? ""
        : `?college=${encodeURIComponent(
            user.college || ""
          )}`;

    const authHeader = {
      Authorization: `Bearer ${localStorage.getItem("authToken")}`,
    };

    const appResponse = await fetch(
      `${API_URL}/StudentRegistrations/history${collegeParam}`,
      { headers: authHeader }
    );

    const vacResponse = await fetch(
      `${API_URL}/Vacating/history${collegeParam}`,
      { headers: authHeader }
    );

if (!appResponse.ok || !vacResponse.ok) {
  throw new Error(
    `History API returned ${appResponse.status} (applications) and ${vacResponse.status} (vacating)`
  );
}

   const appData =
  await appResponse.json();


const vacData = await vacResponse.json();

if (!Array.isArray(appData) || !Array.isArray(vacData)) {
  throw new Error("History API returned an invalid response");
}

setApplicationHistory(appData);
setVacatingHistory(vacData);



} catch (error) {
  console.error("FAILED TO LOAD HISTORY:", error);

  setHistoryError(
    error instanceof Error
      ? error.message
      : "Unable to load history"
  );
} finally {
  setHistoryLoading(false);
}

};

const refreshAllHostelData = () => {
  void loadRooms();
  void loadHostelStudents();
  void loadApplications();
  void loadVacatingRequests();
  void loadOutpasses();
  void loadOutpassHistory();
  void loadLeaveRequests();
  void loadLeaveHistory();
  void loadHistory();
};

const refreshRef = useRef(refreshAllHostelData);
refreshRef.current = refreshAllHostelData;

useEffect(() => {
  const refresh = () => refreshRef.current();

  const onVisible = () => {
    if (document.visibilityState === "visible") refresh();
  };

  document.addEventListener("visibilitychange", onVisible);
  window.addEventListener("focus", refresh);
  window.addEventListener("online", refresh);

  const timer = setInterval(refresh, 60000);

  let appListener: { remove: () => Promise<void> } | undefined;
  let alive = true;

  App.addListener("appStateChange", ({ isActive }) => {
    if (isActive) refresh();
  })
    .then((h) => {
      if (alive) appListener = h;
      else void h.remove();
    })
    .catch(() => {});

  return () => {
    alive = false;
    document.removeEventListener("visibilitychange", onVisible);
    window.removeEventListener("focus", refresh);
    window.removeEventListener("online", refresh);
    clearInterval(timer);
    if (appListener) void appListener.remove();
  };
}, []);
const filteredVacatingRequests =
  vacatingRequests.filter(req => {

    const gender = req.gender?.toLowerCase();

    const genderMatch =
      vacatingGender === "boys"
        ? gender === "male"
        : gender === "female";

    return (
      genderMatch &&
      req.status?.toLowerCase() === "pending"
    );
  });

  const historyColleges = [
  "All",
  "Madha Dental College & Hospital",
  "Madha College of Nursing",
  "Madha College of Physiotherapy"
];

const isApprovedApplication = (item: any) => {
  const status = String(item.status ?? "")
    .trim()
    .toLowerCase();

  return (
    item.isApproved === true ||
    status === "active" ||
    status === "approved" ||
    status === "vacated"
  );
};

const getHistoryDate = (item: any) => {

  // OUTPASS
  if (historyType === "outpass") {
    return (
      item.validFrom ??
      item.ValidFrom ??
      item.createdAt ??
      item.CreatedAt ??
      null
    );
  }

  // LEAVE
  if (historyType === "leave") {
    return (
      item.fromDate ??
      item.FromDate ??
      item.createdAt ??
      item.CreatedAt ??
      null
    );
  }

  // APPLICATIONS
  if (historyType === "applications") {
    return (
      item.createdAt ??
      item.CreatedAt ??
      item.requestDate ??
      item.RequestDate ??
      null
    );
  }

  // VACATING
  if (historyType === "vacating") {
    return (
      item.requestDate ??
      item.RequestDate ??
      item.createdAt ??
      item.CreatedAt ??
      null
    );
  }

  return (
    item.createdAt ??
    item.CreatedAt ??
    null
  );
};
const matchesHistoryFilters = (item: any) => {

  // =========================
  // SEARCH
  // =========================

  const search =
    historySearch.trim().toLowerCase();

  const searchText = [
    item.studentName,
    item.StudentName,
    item.studentId,
    item.StudentId,
    item.registerNumber,
    item.RegisterNumber,
    item.phone,
    item.Phone,
    item.reason,
    item.Reason,
    item.collegeName,
    item.CollegeName,
    item.department,
    item.Department,
    item.destination,
    item.Destination
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();

  if (
    search &&
    !searchText.includes(search)
  ) {
    return false;
  }

// =========================
// COLLEGE FILTER
// =========================

if (historyCollege !== "All") {

  const normalizeCollege = (value: any) => {
    return String(value ?? "")
      .trim()
      .toLowerCase()
      .replace(/&/g, "and")
      .replace(/[^a-z0-9]+/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  };

  const selectedCollege =
    normalizeCollege(historyCollege);

  // ---------------------------------
  // 1. Try actual college field
  // ---------------------------------

  const recordCollege = normalizeCollege(
    item.collegeName ??
    item.CollegeName ??
    item.college ??
    item.College ??
    item.studentCollege ??
    item.StudentCollege ??
    item.college?.name ??
    item.College?.name ??
    ""
  );

  // ---------------------------------
  // 2. Try Student ID / Register No
  // ---------------------------------

  const studentId = String(
    item.studentId ??
    item.StudentId ??
    item.registerNumber ??
    item.RegisterNumber ??
    item.student?.studentId ??
    item.student?.StudentId ??
    ""
  )
    .trim()
    .toUpperCase();

  let idCollege = "";

  if (studentId.startsWith("MDC")) {
    idCollege = normalizeCollege(
      "Madha Dental College & Hospital"
    );
  }
  else if (studentId.startsWith("MCN")) {
    idCollege = normalizeCollege(
      "Madha College of Nursing"
    );
  }
  else if (studentId.startsWith("MCP")) {
    idCollege = normalizeCollege(
      "Madha College of Physiotherapy"
    );
  }

  // ---------------------------------
  // 3. Match
  // ---------------------------------

  const collegeMatch =
    recordCollege === selectedCollege ||
    idCollege === selectedCollege;

  if (!collegeMatch) {
    return false;
  }
}
// =========================
// DATE FILTER
// =========================

const rawDate = getHistoryDate(item);

if (!rawDate) {
  return historyPeriod === "all";
}

const itemDate = new Date(rawDate);

if (isNaN(itemDate.getTime())) {
  return historyPeriod === "all";
}

if (historyPeriod === "all") {
  return true;
}


// =========================
// TODAY
// =========================

if (historyPeriod === "today") {

  const start = new Date();
  start.setHours(0, 0, 0, 0);

  const end = new Date();
  end.setHours(23, 59, 59, 999);

  return (
    itemDate >= start &&
    itemDate <= end
  );
}


// =========================
// LAST 7 DAYS
// =========================

if (historyPeriod === "7days") {

  const start = new Date();

  start.setDate(
    start.getDate() - 7
  );

  start.setHours(0, 0, 0, 0);

  return itemDate >= start;
}


// =========================
// LAST 30 DAYS
// =========================

if (historyPeriod === "30days") {

  const start = new Date();

  start.setDate(
    start.getDate() - 30
  );

  start.setHours(0, 0, 0, 0);

  return itemDate >= start;
}


// =========================
// LAST 3 MONTHS
// =========================

if (historyPeriod === "3months") {

  const start = new Date();

  start.setMonth(
    start.getMonth() - 3
  );

  start.setHours(0, 0, 0, 0);

  return itemDate >= start;
}


// =========================
// LAST 6 MONTHS
// =========================

if (historyPeriod === "6months") {

  const start = new Date();

  start.setMonth(
    start.getMonth() - 6
  );

  start.setHours(0, 0, 0, 0);

  return itemDate >= start;
}


// =========================
// LAST 1 YEAR
// =========================

if (historyPeriod === "1year") {

  const start = new Date();

  start.setFullYear(
    start.getFullYear() - 1
  );

  start.setHours(0, 0, 0, 0);

  return itemDate >= start;
}


// =========================
// CUSTOM RANGE
// =========================

if (historyPeriod === "custom") {

  // No dates selected
  if (!historyFromDate && !historyToDate) {
    return true;
  }

  // FROM DATE
  if (historyFromDate) {

    const fromDate = new Date(
      `${historyFromDate}T00:00:00`
    );

    if (itemDate < fromDate) {
      return false;
    }
  }

  // TO DATE
  if (historyToDate) {

    const toDate = new Date(
      `${historyToDate}T23:59:59.999`
    );

    if (itemDate > toDate) {
      return false;
    }
  }

  return true;
}

return true;

};
      const filteredRooms = rooms.filter(r => r.gender === roomGender);
const dashboardStudents = hostelStudents.filter(
  (student: any) => {
    const gender =
      String(student.gender ?? "").toLowerCase();

    const isBoys =
      gender === "male" ||
      gender === "boy" ||
      gender === "boys";

    const isGirls =
      gender === "female" ||
      gender === "girl" ||
      gender === "girls";

    return (
      (isBoys && canManageBoysHostel) ||
      (isGirls && canManageGirlsHostel)
    );
  }
);

const totalCount =
  dashboardStudents.length;

const boysCount =
  dashboardStudents.filter(
    (student: any) => {
      const gender = student.gender?.toLowerCase();

      return (
        gender === "male" ||
        gender === "boys"
      );
    }
  ).length;

const girlsCount =
  dashboardStudents.filter(
    (student: any) => {
      const gender = student.gender?.toLowerCase();

      return (
        gender === "female" ||
        gender === "girls"
      );
    }
  ).length;

console.log("DASHBOARD ACTIVE HOSTEL STUDENTS:", dashboardStudents);
console.log("TOTAL:", totalCount);
console.log("BOYS:", boysCount);
console.log("GIRLS:", girlsCount);

const displayStudents =
  searchQuery.trim().length > 0
    ? dashboardStudents.filter((s: any) => {
        const query = searchQuery.trim().toLowerCase();

        return (
          // Student Name
          String(
            s.name ??
            s.studentName ??
            ""
          )
            .toLowerCase()
            .includes(query) ||

          // Student ID
          String(
            s.id ??
            s.studentId ??
            ""
          )
            .toLowerCase()
            .includes(query) ||

          // Register Number
          String(
            s.registerNumber ??
            s.registrationNumber ??
            ""
          )
            .toLowerCase()
            .includes(query) ||

          // Phone Number
          String(
            s.phone ??
            s.Phone ??
            ""
          )
            .toLowerCase()
            .includes(query) ||

          // Room Number
          String(
            s.roomNumber ??
            ""
          )
            .toLowerCase()
            .includes(query) ||

          // College
          String(
            s.college ??
            ""
          )
            .toLowerCase()
            .includes(query) ||

          // Department
          String(
            s.department ??
            ""
          )
            .toLowerCase()
            .includes(query) ||

          // Year
          String(
            s.year ??
            ""
          )
            .toLowerCase()
            .includes(query) ||

          // Batch
          String(
            s.batch ??
            ""
          )
            .toLowerCase()
            .includes(query)
        );
      })
    : dashboardStudents;


    const confirmReject = async () => {
  if (rejectSheet.type === "leave") {
   await rejectLeave(
    Number(rejectSheet.id),
    rejectRemark
);

    toast.success("Leave Rejected");

    loadLeaveRequests();
  } else {
await rejectOutpass(
    Number(rejectSheet.id),
    rejectRemark
);

    toast.success("Outpass Rejected");

    loadOutpasses();
  }

  setRejectSheet({
    open: false,
    id: "",
    type: ""
  });

  setRejectRemark("");
};
   const handleAddRoom = async () => {
  try {

    await createRoom({
      gender:
        roomGender === "boys"
          ? "Male"
          : "Female",

      block:
        roomGender === "boys"
          ? "B"
          : "G",

      roomNumber: newRoomNum,

      capacity: Number(newRoomCap),

      status: "Available",

      // IMPORTANT
      collegeName: user.college
    });

    await loadRooms();

    setNewRoomNum("");
    setNewRoomCap("");
    setAddRoomSheet(false);

    toast.success(
      "Room Added Successfully"
    );

  } catch (error) {
    console.error(error);

    toast.error(
      "Failed To Add Room"
    );
  }
};

     const handleEditRoom = async () => {
  if (!editRoomSheet.room) return;

  try {
    const response = await fetch(
      `${API_URL}/HostelRooms/${editRoomSheet.room.roomNumber}`,
      {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          roomNumber: editRoomNum,
          capacity: Number(editRoomCap),
        }),
      }
    );

    if (!response.ok) {
      throw new Error("Failed");
    }

    await loadRooms();

    toast.success("Room Updated Successfully");

    setEditRoomSheet({
      open: false,
      room: null,
    });

  } catch {
    toast.error("Failed To Update Room");
  }
};

      const handleAddStudent = () => {
        if (!addStudentId || !addStudentName) return;
        const s: StudentDetail = { id: addStudentId, name: addStudentName, phone: addStudentPhone, college: 'Madha Institutions', department: '-', year: '-', batch: '-', parentName: '-', parentPhone: '-', address: '-', roomNumber: addStudentSheet.roomNumber, gender: roomGender, roommates: [] };
        setRooms(prev => prev.map(r => r.roomNumber === addStudentSheet.roomNumber ? { ...r, students: [...r.students, s] } : r));
        setAddStudentSheet({ open: false, roomNumber: '' });
        setAddStudentId(''); setAddStudentName(''); setAddStudentPhone('');
      };

      const allocateStudent = async (
    student: any
  ) => {
    try {
      const response = await fetch(
    `${API_URL}/HostelRoomAllocation`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        studentId: student.studentId,
        block: "A",
        roomNumber: addStudentSheet.roomNumber,
        bedNumber: "1"
      })
    }
  );

  if (!response.ok) {
    const errorText = await response.text();

    console.log(errorText);

    throw new Error(errorText);
  }

  toast.success("Student Allocated Successfully");

      loadRooms();

      setAddStudentSheet({
        open: false,
        roomNumber: ""
      });
    }
    catch (error) {
      console.error(error);

      toast.error(
        "Allocation Failed"
      );
    }
  };

   const quickActions = [
  ...(canManageHostel
    ? [
        {
          label: 'Rooms',
          icon: <DoorOpen size={22} />,
          color: 'bg-blue-500',
          screen: 'rooms'
        },
        {
          label: 'Students',
          icon: <GraduationCap size={22} />,
          color: 'bg-purple-500',
          screen: 'students'
        },
        {
          label: 'Outpass',
          icon: <FileText size={22} />,
          color: 'bg-orange-500',
          screen: 'outpass'
        },
        {
          label: 'Leave',
          icon: <Calendar size={22} />,
          color: 'bg-teal-500',
          screen: 'leave'
        },
   ...(canManageAdmissions
  ? [
      {
        label: 'Applications',
        icon: <Users size={22} />,
        color: 'bg-rose-500',
        screen: 'applications'
      }
    ]
  : []),
  ...(canManageVacating
  ? [
      {
        label: 'Vacating',
        icon: <LogOut size={22} />,
        color: 'bg-red-500',
        screen: 'vacating'
      }
    ]
  : []),
        {
          label: 'History',
          icon: <History size={22} />,
          color: 'bg-indigo-500',
          screen: 'history'
        }
      ]
    : []),

  ...(canViewHostelReports
    ? [
        {
          label: 'Reports',
          icon: <FileText size={22} />,
          color: 'bg-emerald-500',
          screen: 'reports'
        }
      ]
    : [])
];
      const reportPeriods = [
  {
    value: "3years",
    label: "📅 Last 3 Years"
  },
  {
    value: "1year",
    label: "📆 Last 1 Year"
  },
  {
    value: "6months",
    label: "🗓 Last 6 Months"
  },
  {
    value: "3months",
    label: "📋 Last 3 Months"
  },
  {
    value: "1month",
    label: "📄 Last 1 Month"
  },
  {
    value: "today",
    label: "☀ Today"
  },
  {
    value: "custom",
    label: "📌 Custom Range"
  }
];

const reportTypes = [
  {
    value: "students",
    title: "Students",
    icon: "🎓"
  },
  {
    value: "applications",
    title: "Applications",
    icon: "📝"
  },
  {
    value: "outpasses",
    title: "Outpasses",
    icon: "🚪"
  },
  {
    value: "leaves",
    title: "Leaves",
    icon: "📅"
  },
  {
    value: "vacating",
    title: "Vacating",
    icon: "🏠"
  }
];

      // Student detail view
      if (selectedStudent) {
        return (
          <DashboardLayout user={user} onLogout={onLogout} title="Student Details">
            <div className="max-w-2xl mx-auto space-y-4 pb-6">
              <button
                onClick={() => setSelectedStudent(null)}
                className="flex items-center space-x-2 text-blue-600 font-medium text-sm mb-2"
              >
                <ArrowLeft size={18} /> <span>Back</span>
              </button>

              {/* Profile header */}
              <div className="bg-gradient-to-br from-blue-600 to-indigo-700 rounded-3xl p-5 text-white">
                <div className="flex items-center space-x-4">
                 <div
  className="w-16 h-16 rounded-full overflow-hidden bg-white/20 border-2 border-white/60 cursor-pointer active:scale-95 transition-transform"
  onClick={() => {
    if (selectedStudent.profilePhoto) {
      setFullPhotoUrl(
        `https://api.madhapharma.in${selectedStudent.profilePhoto}`
      );

      setFullPhotoOpen(true);
    }
  }}
>
  {selectedStudent.profilePhoto ? (
    <img
      src={`https://api.madhapharma.in${selectedStudent.profilePhoto}`}
      alt={selectedStudent.name}
      className="w-full h-full object-cover"
    />
  ) : (
    <div className="w-full h-full flex items-center justify-center">
      <UserCircle
        size={40}
        className="text-white"
      />
    </div>
  )}
</div>
                  <div>
                    <h2 className="font-bold text-xl">{selectedStudent.name}</h2>
                    <p className="text-blue-200 text-sm">{selectedStudent.id}</p>
                    <div className="flex items-center space-x-1 mt-1">
                      <Phone size={12} className="text-blue-200" />
                      <span className="text-sm text-blue-100">{selectedStudent.phone}</span>
                    </div>
                  </div>
                </div>
              </div>

              {[
                { title: 'Academic Details', bg: 'bg-blue-50', titleColor: 'text-blue-700', rows: [['College', selectedStudent.college], ['Department', selectedStudent.department], ['Year', selectedStudent.year], ['Batch', selectedStudent.batch],['Email', selectedStudent.email]],  },
                { title: 'Parent Details', bg: 'bg-green-50', titleColor: 'text-green-700', rows: [['Parent Name', selectedStudent.parentName], ['Phone', selectedStudent.parentPhone], ['Address', selectedStudent.address]] },
                { title: 'Room Details', bg: 'bg-purple-50', titleColor: 'text-purple-700', rows: [[
  'Room Number',
  selectedStudent.roomNumber || 'Not Allocated'
]] },
              ].map(section => (
                <div key={section.title} className={`${section.bg} rounded-2xl p-4`}>
                  <h3 className={`font-bold text-sm mb-3 ${section.titleColor}`}>{section.title}</h3>
                  <div className="space-y-2">
                    {section.rows.map(([label, value]) => (
                      <div key={label} className="flex justify-between items-start">
                        <span className="text-gray-500 text-sm">{label}</span>
                        <span className="font-semibold text-gray-800 text-sm text-right max-w-[58%]">{value}</span>
                      </div>
                    ))}
                  </div>
                </div>
              ))}

              {selectedStudent.roommates.length > 0 && (
                <div className="bg-purple-50 rounded-2xl p-4">
                  <h3 className="font-bold text-sm text-purple-700 mb-3">Roommates</h3>
                  <div className="space-y-2">
                {selectedStudent.roommates.map((rm, i) => (
    <div
      key={i}
      className="bg-white p-3 rounded-xl shadow-sm"
    >
      <div className="font-semibold text-purple-700">
        {rm.name}
      </div>

      <div className="text-sm text-gray-600">
        📞 {rm.phone}
      </div>

      <div className="text-sm text-gray-600">
        🎓 {rm.year}
      </div>

      <div className="text-sm text-gray-600">
        🏫 {rm.college}
      </div>
    </div>
  ))}
                  </div>
                </div>
              )}
            </div>
            <Dialog
  open={fullPhotoOpen}
  onClose={() => {
    setFullPhotoOpen(false);
    setFullPhotoUrl(null);
  }}
  maxWidth="md"
>
  <DialogContent
    sx={{
      p: 0,
      bgcolor: "#000",
      position: "relative",
    }}
  >

    <button
      onClick={() => {
        setFullPhotoOpen(false);
        setFullPhotoUrl(null);
      }}
      className="absolute top-3 right-3 z-10 w-10 h-10 rounded-full bg-black/60 text-white flex items-center justify-center"
    >
      <X size={22} />
    </button>

    {fullPhotoUrl && (
      <img
        src={fullPhotoUrl}
        alt="Student profile"
        className="max-w-[90vw] max-h-[85vh] object-contain"
      />
    )}

  </DialogContent>
</Dialog>
          </DashboardLayout>
        );
      }
if (!canManageHostel) {
  return (
    <DashboardLayout
      user={user}
      onLogout={onLogout}
      title="Hostel Management"
    >
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <div className="text-5xl mb-4">
            🔒
          </div>

          <h2 className="text-xl font-bold text-gray-800">
            Access Restricted
          </h2>

          <p className="text-sm text-gray-500 mt-2">
            You do not have permission to access Hostel Management.
          </p>
        </div>
      </div>
    </DashboardLayout>
  );
}
      return (
        <DashboardLayout user={user} onLogout={onLogout} title="Hostel Management">
          <div className="space-y-4 max-w-2xl mx-auto pb-6">

            {/* Stats */}
          {!activeScreen && (
<div className="grid grid-cols-3 gap-3">
              {[
                { label: 'Total', value: totalCount, icon: <Users size={20} />, bg: 'bg-blue-500' },
                { label: 'Boys', value: boysCount, icon: <UserIcon size={20} />, bg: 'bg-indigo-500' },
                { label: 'Girls', value: girlsCount, icon: <UserCheck size={20} />, bg: 'bg-pink-500' },
              ].map(stat => (
                <Card key={stat.label} sx={{ borderRadius: 3, boxShadow: '0 1px 4px rgba(0,0,0,0.08)' }}>
                  <CardContent className="p-3 text-center">
                    <div className={`${stat.bg} text-white p-2 rounded-2xl mb-2 w-fit mx-auto`}>{stat.icon}</div>
                    <p className="text-xs text-gray-500">{stat.label}</p>
                    <p className="text-xl font-bold text-gray-800">{stat.value}</p>
                  </CardContent>
                </Card>
              ))}
           </div>
)}

            {/* Quick Actions (3+3 grid) */}
            {!activeScreen && (
              <Card sx={{ borderRadius: 3, boxShadow: '0 1px 4px rgba(0,0,0,0.08)' }}>
                <CardContent className="p-4">
                  <h3 className="font-bold text-gray-700 text-sm mb-3">Quick Actions</h3>
                  <div className="grid grid-cols-3 gap-3">
                    {quickActions.map(qa => (
                      <button
                        key={qa.label}
                        onClick={() => setActiveScreen(qa.screen)}
                        className="flex flex-col items-center space-y-2 p-3 bg-gray-50 hover:bg-gray-100 active:scale-95 rounded-2xl transition-all"
                      >
                        <div className={`${qa.color} text-white p-3.5 rounded-2xl w-14 h-14 flex items-center justify-center shadow-sm`}>
                          {qa.icon}
                        </div>
                        <span className="text-xs text-gray-700 font-semibold">{qa.label}</span>
                      </button>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* ── SCREEN: ROOMS ── */}
            {activeScreen === 'rooms' && (
              <Card sx={{ borderRadius: 3, boxShadow: '0 1px 4px rgba(0,0,0,0.08)' }}>
                <div className="flex items-center px-4 pt-4 pb-2 border-b border-gray-100">
                  <button onClick={() => setActiveScreen(null)} className="p-1.5 mr-2 text-gray-500 hover:text-blue-600 bg-gray-100 rounded-xl active:scale-95 transition-transform">
                    <ArrowLeft size={18} />
                  </button>
                  <h3 className="font-bold text-gray-800">Room Management</h3>
                </div>
                <CardContent className="p-4">
                  <div className="space-y-3">
                    <div className="flex bg-gray-100 rounded-2xl p-1">
                      {(
     allowedHostelGenders
    ).map(g => (
                        <button key={g} onClick={() => setRoomGender(g)} className={`flex-1 py-2 rounded-xl text-sm font-semibold transition-all ${roomGender === g ? (g === 'boys' ? 'bg-blue-600 text-white shadow' : 'bg-pink-500 text-white shadow') : 'text-gray-500'}`}>
                          {g === 'boys' ? '👦 Boys' : '👧 Girls'}
                        </button>
                      ))}
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-sm font-bold text-gray-700">{filteredRooms.length} rooms</span>
                      <button onClick={() => { setNewRoomNum(''); setNewRoomCap(''); setAddRoomSheet(true); }} className="flex items-center space-x-1.5 bg-blue-600 text-white px-3 py-1.5 rounded-xl text-sm font-semibold shadow-sm active:scale-95 transition-transform">
                        <Plus size={15} /><span>Add Room</span>
                      </button>
                    </div>
                    {filteredRooms.map(room => {
                      const occ = room.students.length;
                      const pct = Math.round((occ / room.capacity) * 100);
                      return (
                        <div key={room.roomNumber} className="bg-white border border-gray-100 rounded-2xl p-4 shadow-sm">
                          <div className="flex items-center justify-between mb-3">
                            <div className="flex items-center space-x-3">
                              <div className="bg-indigo-100 p-2.5 rounded-xl"><Home size={18} className="text-indigo-600" /></div>
                              <div>
                                <p className="font-bold text-gray-800">Room {room.roomNumber}</p>
                                <p className="text-xs text-gray-400">{occ}/{room.capacity} occupied</p>
                              </div>
                            </div>
                            <div className="flex items-center space-x-2">
                              <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${occ >= room.capacity ? 'bg-red-100 text-red-600' : occ === 0 ? 'bg-green-100 text-green-600' : 'bg-yellow-100 text-yellow-700'}`}>
                                {occ >= room.capacity ? 'Full' : occ === 0 ? 'Vacant' : 'Available'}
                              </span>
                              <button onClick={() => { setEditRoomSheet({ open: true, room }); setEditRoomNum(room.roomNumber); setEditRoomCap(String(room.capacity)); }} className="bg-gray-100 p-1.5 rounded-lg active:scale-95 transition-transform">
                                <Edit2 size={14} className="text-gray-500" />
                              </button>
                            </div>
                          </div>
                          <div className="w-full bg-gray-100 rounded-full h-1.5 mb-3">
                            <div className={`h-1.5 rounded-full transition-all ${pct >= 100 ? 'bg-red-500' : pct >= 60 ? 'bg-yellow-400' : 'bg-green-400'}`} style={{ width: `${Math.min(pct, 100)}%` }} />
                          </div>
                          {room.students.length > 0 && (
                            <div className="space-y-1.5 mb-3">
                              {room.students.map(s => (
                               <div
  key={s.id}
  className="bg-gray-50 rounded-xl p-2 mb-2"
>
  <button
    onClick={() => {
      setSelectedStudent(s);
      setStudentSheetOpen(true);
    }}
    className="w-full flex items-center justify-between"
  >
    <div className="flex items-center space-x-2.5">
      <div
        className={`${
          s.gender === "boys"
            ? "bg-indigo-100"
            : "bg-pink-100"
        } p-1.5 rounded-lg`}
      >
  <div
  className={`w-9 h-9 rounded-full overflow-hidden ${
    s.gender === "boys"
      ? "bg-indigo-100"
      : "bg-pink-100"
  } flex items-center justify-center`}
>
  {s.profilePhoto ? (
    <img
      src={`https://api.madhapharma.in${s.profilePhoto}`}
      alt={s.name}
      className="w-full h-full object-cover cursor-pointer"
      onClick={(e) => {
        e.stopPropagation();

        setFullPhotoUrl(
          `https://api.madhapharma.in${s.profilePhoto}`
        );

        setFullPhotoOpen(true);
      }}
    />
  ) : (
    <UserCircle
      size={20}
      className={
        s.gender === "boys"
          ? "text-indigo-500"
          : "text-pink-500"
      }
    />
  )}
</div>
      </div>

      <div className="text-left">
        <p className="text-sm font-semibold text-blue-700">
          {s.name}
        </p>

        <p className="text-xs text-gray-500">
          {s.year} • {s.college}
        </p>
      </div>
    </div>

    <ChevronRight
      size={14}
      className="text-gray-300"
    />
  </button>

  <div className="flex gap-2 mt-3">

    <button
    onClick={() => {
  setMoveStudentSheet({
    open: true,
    studentId: s.id,
    currentRoom: room.roomNumber
  });

  setSelectedNewRoom("");
}}
      className="flex-1 bg-blue-600 text-white rounded-lg py-2 text-sm"
    >
      Move
    </button>

    <button
     onClick={() =>
  setRemoveDialog({
    open: true,
    studentId: s.id,
    studentName: s.name
  })
}
      className="flex-1 bg-red-600 text-white rounded-lg py-2 text-sm"
    >
      Remove
    </button>

  </div>
</div>
                              ))}
                            </div>
                          )}
                        <button
  onClick={async () => {
    try {
      const gender =
        room.gender === "boys"
          ? "male"
          : "female";

      console.log("================================");
      console.log("ADD STUDENT");
      console.log("Room:", room.roomNumber);
      console.log("Room Gender:", room.gender);
      console.log("API Gender:", gender);

    const students = await getAvailableStudents(
  gender,
  isManagement ? null : user.college
);

      console.log("AVAILABLE STUDENTS RAW:", students);

      const normalizedStudents = (students || []).map(
        (student: any) => ({
          studentId:
            student.studentId ??
            student.StudentId ??
            student.id ??
            "",

          studentName:
            student.studentName ??
            student.StudentName ??
            student.name ??
            "",

          year:
            student.year ??
            student.Year ??
            "",

          department:
            student.department ??
            student.Department ??
            "",

          college:
            student.collegeName ??
            student.CollegeName ??
            student.college ??
            ""
        })
      );

      console.log(
        "AVAILABLE STUDENTS NORMALIZED:",
        normalizedStudents
      );

      setAvailableStudents(normalizedStudents);

      setAddStudentSheet({
        open: true,
        roomNumber: room.roomNumber
      });

    } catch (error) {
      console.error(
        "FAILED TO LOAD AVAILABLE STUDENTS:",
        error
      );

      setAvailableStudents([]);

      setAddStudentSheet({
        open: true,
        roomNumber: room.roomNumber
      });

      toast.error(
        "Failed to load available students"
      );
    }
  }}
  disabled={room.students.length >= room.capacity}
  className="w-full flex items-center justify-center space-x-2 border-2 border-dashed border-gray-200 hover:border-blue-300 text-gray-400 hover:text-blue-500 py-2.5 rounded-xl text-sm font-medium transition-colors active:scale-[0.98]"
>
  <Plus size={15} />
  <span>Add Student</span>
</button>
                        </div>
                      );
                    })}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* ── SCREEN: STUDENTS ── */}
            {activeScreen === 'students' && (
              <Card sx={{ borderRadius: 3, boxShadow: '0 1px 4px rgba(0,0,0,0.08)' }}>
                <div className="flex items-center px-4 pt-4 pb-2 border-b border-gray-100">
                  <button onClick={() => setActiveScreen(null)} className="p-1.5 mr-2 text-gray-500 hover:text-blue-600 bg-gray-100 rounded-xl active:scale-95 transition-transform">
                    <ArrowLeft size={18} />
                  </button>
                  <h3 className="font-bold text-gray-800">All Students</h3>
                </div>
                <CardContent className="p-4">
                  <div className="space-y-3">
                    <div className="relative">
                      <div className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400"><Search size={18} /></div>
                      <input type="text"placeholder="Search Student Id " value={searchQuery} onChange={e => setSearchQuery(e.target.value)}
                        className="w-full bg-gray-100 rounded-2xl pl-10 pr-10 py-3 text-sm text-gray-800 placeholder-gray-400 outline-none focus:bg-blue-50 focus:ring-2 focus:ring-blue-200 transition-all" />
                      {searchQuery && <button onClick={() => setSearchQuery('')} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"><X size={16} /></button>}
                    </div>
                    {searchQuery.length > 1 && displayStudents.length === 0 && (
                      <div className="text-center py-8"><Search size={32} className="text-gray-300 mx-auto mb-2" /><p className="text-gray-400 text-sm">No students found</p></div>
                    )}
                    <div className="space-y-2">
                      {displayStudents.map(s => (
                        <button key={s.id} onClick={() => {
    setSelectedStudent(s);
    setStudentSheetOpen(true);
  }}className="w-full">
                          <div className="flex items-center justify-between bg-white border border-gray-100 hover:border-blue-200 hover:bg-blue-50 active:bg-blue-100 p-3.5 rounded-2xl transition-all shadow-sm">
                            <div className="flex items-center space-x-3">
                      <div
  className={`w-12 h-12 rounded-xl overflow-hidden flex items-center justify-center ${
    s.gender === "boys"
      ? "bg-indigo-100"
      : "bg-pink-100"
  }`}
  onClick={(e) => {
    e.stopPropagation();

    openStudentPhoto(
      s.id,
      s.profilePhoto
    );
  }}
>
  {getStudentPhotoUrl(
    s.id,
    s.profilePhoto
  ) ? (
    <img
      src={getStudentPhotoUrl(
        s.id,
        s.profilePhoto
      )!}
      alt={s.name}
      className="w-full h-full object-cover"
    />
  ) : (
    <UserCircle
      size={22}
      className={
        s.gender === "boys"
          ? "text-indigo-500"
          : "text-pink-500"
      }
    />
  )}
</div>
                              <div>
                                <p className="font-bold text-gray-800 text-sm">{s.name}</p>
                                <p className="text-xs text-gray-400">{s.id}</p>
                                <div className="flex items-center space-x-1 mt-0.5"><Phone size={10} className="text-gray-300" /><span className="text-xs text-gray-400">{s.phone}</span></div>
                              </div>
                            </div>
                            <div className="flex flex-col items-end space-y-1">
                              <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${s.gender === 'boys' ? 'bg-indigo-100 text-indigo-700' : 'bg-pink-100 text-pink-700'}`}>{s.gender === 'boys' ? 'Boy' : 'Girl'}</span>
                              <ChevronRight size={14} className="text-gray-300" />
                            </div>
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* ── SCREEN: OUTPASS ── */}
            {activeScreen === 'outpass' && (
              <Card sx={{ borderRadius: 3, boxShadow: '0 1px 4px rgba(0,0,0,0.08)' }}>
                <div className="flex items-center px-4 pt-4 pb-2 border-b border-gray-100">
                  <button onClick={() => setActiveScreen(null)} className="p-1.5 mr-2 text-gray-500 hover:text-blue-600 bg-gray-100 rounded-xl active:scale-95 transition-transform">
                    <ArrowLeft size={18} />
                  </button>
                  <h3 className="font-bold text-gray-800">Outpass Requests</h3>
                </div>
                <CardContent className="p-4">
                  <div className="space-y-3">
                  {/* Search Student */}
<div className="relative">
  <Search
    size={18}
    className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400"
  />

  <input
    type="text"
    placeholder="Search student name, ID or register number"
    value={outpassSearch}
    onChange={(e) => setOutpassSearch(e.target.value)}
    className="w-full bg-gray-100 rounded-2xl pl-10 pr-10 py-3 text-sm text-gray-800 placeholder-gray-400 outline-none focus:bg-orange-50 focus:ring-2 focus:ring-orange-200 transition-all"
  />

  {outpassSearch && (
    <button
      onClick={() => setOutpassSearch("")}
      className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
    >
      <X size={16} />
    </button>
  )}
</div>
                    <div className="flex bg-gray-100 rounded-2xl p-1">
                      {allowedHostelGenders.map(g => (
                        <button key={g} onClick={() => setOutpassGender(g)} className={`flex-1 py-2 rounded-xl text-sm font-semibold transition-all ${outpassGender === g ? (g === 'boys' ? 'bg-blue-600 text-white shadow' : 'bg-pink-500 text-white shadow') : 'text-gray-500'}`}>
                          {g === 'boys' ? '👦 Boys' : '👧 Girls'}
                        </button>
                      ))}
                    </div>
                  {pendingOutpasses.length === 0 && (
                      <div className="text-center py-10"><FileText size={36} className="text-gray-200 mx-auto mb-2" /><p className="text-gray-400 text-sm">No outpass requests</p></div>
                    )}
        {pendingOutpasses.map(req => (
                      <div key={req.id} className="bg-white border border-gray-100 rounded-2xl p-4 shadow-sm">
                        <div className="flex items-start justify-between mb-3">
                          <div className="flex items-center space-x-3">
                          <div
  className="w-11 h-11 rounded-xl overflow-hidden bg-orange-100 flex items-center justify-center cursor-pointer"
  onClick={() =>
    openStudentPhoto(
      req.studentId,
      req.profilePhoto ??
      req.ProfilePhoto
    )
  }
>
  {getStudentPhotoUrl(
    req.studentId,
    req.profilePhoto ??
    req.ProfilePhoto
  ) ? (
    <img
      src={getStudentPhotoUrl(
        req.studentId,
        req.profilePhoto ??
        req.ProfilePhoto
      )!}
      alt={req.studentName}
      className="w-full h-full object-cover"
    />
  ) : (
    <UserCircle
      size={20}
      className="text-orange-500"
    />
  )}
</div>        
<div>
  <p className="font-bold text-gray-800 text-sm">
    {req.studentName}
  </p>

  <p className="text-xs text-gray-400">
    {req.studentId}
  </p>

  <button
    type="button"
    onClick={() => openStudentProfile(req.studentId)}
    className="text-xs font-semibold text-blue-600 hover:text-blue-800 mt-1"
  >
    View Full Profile
  </button>
</div>
                          </div>
                        <span className={`text-xs px-2.5 py-1 rounded-full font-semibold ${req.status === 'approved' ? 'bg-green-100 text-green-700' : req.status === 'rejected' ? 'bg-red-100 text-red-700' : 'bg-amber-100 text-amber-700'}`}>
{req.status?.toLowerCase() === "pending"
  ? (
String(req.approvalStage ?? "None").trim() === "FirstApproved"
  ? `✓ ${req.firstApprovedBy ?? "Class Incharge"} — Waiting: Hostel Incharge`

        : String(req.approvalStage ?? "None").trim() === "SecondApproved"
        ? `✓ ${req.secondApprovedBy ?? "Hostel Incharge"} — Waiting: Principal`

        : "Waiting: Class Incharge"
    )
  : req.status?.charAt(0).toUpperCase() +
    req.status?.slice(1)}
                          </span>
                        </div>
                        <div className="bg-gray-50 rounded-xl p-3 space-y-1.5 mb-3">
                          {[
                                [
      "Parent Phone",
      getParentPhone(req.studentId) || "Not available"
    ],['Reason', req.reason], ['Destination', req.destination || '—'],[
      'Date & Time Out',
      `${req.validFrom?.split('T')[0]} ${new Date(`2000-01-01T${req.timeOut}`)
      .toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
        hour12: true
      })}`
    ],
    [
      'Return Time',
      `${req.validTo?.split('T')[0]} ${new Date(`2000-01-01T${req.returnTime}`)
      .toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
        hour12: true
      })}`
    ]].map(([k, v]) => (
                            <div key={k} className="flex justify-between text-sm">
                              <span className="text-gray-400">{k}</span>
                              <span className="font-medium text-gray-700">{v}</span>
                            </div>
                          ))}
                        </div>
                        {req.remarks && (
                          <div className="flex items-start space-x-2 bg-red-50 border border-red-100 rounded-xl p-3 mb-3">
                            <AlertCircle size={14} className="text-red-400 mt-0.5 shrink-0" />
                            <p className="text-xs text-red-700"><span className="font-semibold">Remark: </span>{req.remarks}</p>
                          </div>
                        )}
           {req.status?.toLowerCase() === "pending" &&
  canApproveStage(
    req.approvalStage,
    req.status
  ) && (
                          <div className="flex gap-2">
                            <button onClick={() => handleApprove(Number(req.id))} className="flex-1 flex items-center justify-center space-x-1.5 bg-green-500 hover:bg-green-600 active:scale-95 text-white py-2.5 rounded-xl text-sm font-semibold transition-all shadow-sm">
                              <CheckCircle2 size={15} /><span>Accept</span>
                            </button>
                            <button onClick={() => { setRejectSheet({ open: true, id: req.id, type: 'outpass' }); setRejectRemark(''); }} className="flex-1 flex items-center justify-center space-x-1.5 bg-white border-2 border-red-200 hover:bg-red-50 active:scale-95 text-red-500 py-2.5 rounded-xl text-sm font-semibold transition-all">
                              <X size={15} /><span>Reject</span>
                            </button>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* ── SCREEN: LEAVE ── */}
            {activeScreen === 'leave' && (
              <Card sx={{ borderRadius: 3, boxShadow: '0 1px 4px rgba(0,0,0,0.08)' }}>
                <div className="flex items-center px-4 pt-4 pb-2 border-b border-gray-100">
                  <button onClick={() => setActiveScreen(null)} className="p-1.5 mr-2 text-gray-500 hover:text-blue-600 bg-gray-100 rounded-xl active:scale-95 transition-transform">
                    <ArrowLeft size={18} />
                  </button>
                  <h3 className="font-bold text-gray-800">Leave Requests</h3>
                </div>
                <CardContent className="p-4">
                  <div className="space-y-3">
                  {/* Search Student */}
<div className="relative">
  <Search
    size={18}
    className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400"
  />

  <input
    type="text"
    placeholder="Search student name, ID or register number"
    value={leaveSearch}
    onChange={(e) => setLeaveSearch(e.target.value)}
    className="w-full bg-gray-100 rounded-2xl pl-10 pr-10 py-3 text-sm text-gray-800 placeholder-gray-400 outline-none focus:bg-teal-50 focus:ring-2 focus:ring-teal-200 transition-all"
  />

  {leaveSearch && (
    <button
      onClick={() => setLeaveSearch("")}
      className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
    >
      <X size={16} />
    </button>
  )}
</div>
                    <div className="flex bg-gray-100 rounded-2xl p-1">
                  {allowedHostelGenders.map(g => (
                        <button key={g} onClick={() => setOutpassGender(g)} className={`flex-1 py-2 rounded-xl text-sm font-semibold transition-all ${outpassGender === g ? (g === 'boys' ? 'bg-blue-600 text-white shadow' : 'bg-pink-500 text-white shadow') : 'text-gray-500'}`}>
                          {g === 'boys' ? '👦 Boys' : '👧 Girls'}
                        </button>
                      ))}
                    </div>
                  {leaveRequests.filter(o =>
  (outpassGender === "boys"
    ? o.gender?.toLowerCase() === "male"
    : o.gender?.toLowerCase() === "female") &&
  o.status?.toLowerCase() === "pending"
).length === 0 && (
                      <div className="text-center py-10"><Calendar size={36} className="text-gray-200 mx-auto mb-2" /><p className="text-gray-400 text-sm">No leave requests</p></div>
                    )}
                   {leaveRequests
  .filter(o =>
    (outpassGender === "boys"
      ? o.gender?.toLowerCase() === "male"
      : o.gender?.toLowerCase() === "female") &&
    o.status?.toLowerCase() === "pending"
  )
  .map(req => (
                      <div key={req.id} className="bg-white border border-gray-100 rounded-2xl p-4 shadow-sm">
                        <div className="flex items-start justify-between mb-3">
                          <div className="flex items-center space-x-3">
                          <div
  className="w-11 h-11 rounded-xl overflow-hidden bg-teal-100 flex items-center justify-center cursor-pointer"
  onClick={() =>
    openStudentPhoto(
      req.studentId,
      req.profilePhoto ??
      req.ProfilePhoto
    )
  }
>
  {getStudentPhotoUrl(
    req.studentId,
    req.profilePhoto ??
    req.ProfilePhoto
  ) ? (
    <img
      src={getStudentPhotoUrl(
        req.studentId,
        req.profilePhoto ??
        req.ProfilePhoto
      )!}
      alt={req.studentName}
      className="w-full h-full object-cover"
    />
  ) : (
    <UserCircle
      size={20}
      className="text-teal-500"
    />
  )}
</div>  <div>
  <p className="font-bold text-gray-800 text-sm">
    {req.studentName}
  </p>

  <p className="text-xs text-gray-400">
    {req.studentId}
  </p>

  <button
    type="button"
    onClick={() => openStudentProfile(req.studentId)}
    className="text-xs font-semibold text-teal-600 hover:text-teal-800 mt-1"
  >
    View Full Profile
  </button>
</div>
                          </div>
                        <span
  className={`text-xs px-2.5 py-1 rounded-full font-semibold ${
    req.status?.toLowerCase() === "approved"
      ? "bg-green-100 text-green-700"
      : req.status?.toLowerCase() === "rejected"
      ? "bg-red-100 text-red-700"
      : "bg-amber-100 text-amber-700"
  }`}
>
  {req.status?.toLowerCase() === "pending"
    ? (
        String(req.approvalStage ?? "None").trim() === "FirstApproved"
          ? `✓ ${req.firstApprovedBy ?? "Class Incharge"} — Waiting: Hostel Incharge`

          : String(req.approvalStage ?? "None").trim() === "SecondApproved"
          ? `✓ ${req.secondApprovedBy ?? "Hostel Incharge"} — Waiting: Principal`

          : "Waiting: Class Incharge"
      )
    : req.status?.toLowerCase() === "approved"
    ? "Approved"
    : req.status?.toLowerCase() === "rejected"
    ? "Rejected"
    : req.status}
</span>
                        </div>
                        {req.status === 'approved' && req.campus === 'outcampus' && (
                          <div className="flex items-center space-x-2 bg-blue-50 border border-blue-100 rounded-xl p-2.5 mb-3">
                            <FileText size={13} className="text-blue-500 shrink-0" />
                            <p className="text-xs text-blue-700 font-medium">Outpass auto-generated for this out-campus leave</p>
                          </div>
                        )}
                        <div className="bg-gray-50 rounded-xl p-3 space-y-1.5 mb-3">
                          {[[
  "Parent Phone",
  getParentPhone(req.studentId) || "Not available"
],
  [
    "Leave Type",
    req.leaveType
      ? req.leaveType.charAt(0).toUpperCase() +
        req.leaveType.slice(1) +
        " Leave"
      : "-"
  ],

  [
    "Campus",
    req.campus === "In Campus"
      ? "🏫 In Campus"
      : "🚪 Out Campus"
  ],

  ...(req.campus === "Out Campus"
    ? [["Destination", req.destination]]
    : []),

  [
    "Reason",
    req.reason
  ],

  [
    "From Date",
    req.fromDate?.split("T")[0]
  ],

  [
    "To Date",
    req.toDate?.split("T")[0]
  ]
].map(([k, v]) => (
  <div
    key={String(k)}
    className="flex justify-between text-sm"
  >
    <span className="text-gray-400">{k}</span>

    <span className="font-medium text-gray-700">
      {v}
    </span>
  </div>
))}
                        </div>
                        {req.remarks && (
                          <div className="flex items-start space-x-2 bg-red-50 border border-red-100 rounded-xl p-3 mb-3">
                            <AlertCircle size={14} className="text-red-400 mt-0.5 shrink-0" />
                            <p className="text-xs text-red-700"><span className="font-semibold">Remark: </span>{req.remarks}</p>
                          </div>
                        )}
                     {String(req.status ?? "").toLowerCase() === "pending" &&
  canApproveLeaveStage(
    req.approvalStage,
    req.status
  ) && (
                          <div className="flex gap-2">
                            <button  onClick={() => handleApproveLeave(Number(req.id))} className="flex-1 flex items-center justify-center space-x-1.5 bg-green-500 hover:bg-green-600 active:scale-95 text-white py-2.5 rounded-xl text-sm font-semibold transition-all shadow-sm">
                              <CheckCircle2 size={15} /><span>Accept</span>
                            </button>
                            <button onClick={() => { setRejectSheet({ open: true, id: req.id, type: 'leave' }); setRejectRemark(''); }} className="flex-1 flex items-center justify-center space-x-1.5 bg-white border-2 border-red-200 hover:bg-red-50 active:scale-95 text-red-500 py-2.5 rounded-xl text-sm font-semibold transition-all">
                              <X size={15} /><span>Reject</span>
                            </button>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* ── SCREEN: VACATING ── */}
            {activeScreen === 'vacating' && (
              <Card sx={{ borderRadius: 3, boxShadow: '0 1px 4px rgba(0,0,0,0.08)' }}>
                <div className="flex items-center px-4 pt-4 pb-2 border-b border-gray-100">
                  <button onClick={() => setActiveScreen(null)} className="p-1.5 mr-2 text-gray-500 hover:text-blue-600 bg-gray-100 rounded-xl active:scale-95 transition-transform">
                    <ArrowLeft size={18} />
                  </button>
                  <h3 className="font-bold text-gray-800">Vacating Requests</h3>
                </div>
                <CardContent className="p-4">
                  <div className="space-y-3">
                  {/* Search Student */}
<div className="relative">
  <Search
    size={18}
    className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400"
  />

  <input
    type="text"
    placeholder="Search student name, ID or register number"
    value={leaveSearch}
    onChange={(e) => setLeaveSearch(e.target.value)}
    className="w-full bg-gray-100 rounded-2xl pl-10 pr-10 py-3 text-sm text-gray-800 placeholder-gray-400 outline-none focus:bg-teal-50 focus:ring-2 focus:ring-teal-200 transition-all"
  />

  {leaveSearch && (
    <button
      onClick={() => setLeaveSearch("")}
      className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
    >
      <X size={16} />
    </button>
  )}
</div>
                    <div className="flex bg-gray-100 rounded-2xl p-1">
                     {allowedHostelGenders.map(g => (
                        <button key={g} onClick={() => setVacatingGender(g)} className={`flex-1 py-2 rounded-xl text-sm font-semibold transition-all ${ vacatingGender === g? (g === 'boys' ? 'bg-blue-600 text-white shadow' : 'bg-pink-500 text-white shadow') : 'text-gray-500'}`}>
                          {g === 'boys' ? '👦 Boys' : '👧 Girls'}
                        </button>
                      ))}
                    </div>
                {vacatingRequests.length === 0&& (
                      <div className="text-center py-10"><LogOut size={36} className="text-gray-200 mx-auto mb-2" /><p className="text-gray-400 text-sm">No vacating requests</p></div>
                    )}
                {filteredVacatingRequests.map(req => (
                      <div key={req.id} className={`bg-white border rounded-2xl p-4 shadow-sm ${req.status === 'closed' ? 'border-gray-300 bg-gray-50' : 'border-gray-100'}`}>
                        <div className="flex items-start justify-between mb-3">
                          <div className="flex items-center space-x-3">
                            <div className={`${req.status === 'closed' ? 'bg-gray-200' : 'bg-red-100'} p-2.5 rounded-xl`}>
                              <UserCircle size={20} className={req.status === 'closed' ? 'text-gray-400' : 'text-red-500'} />
                            </div>
                            <div>
                              <p className={`font-bold text-sm ${req.status === 'closed' ? 'text-gray-500' : 'text-gray-800'}`}>{req.studentName}</p>
                              <p className="text-xs text-gray-400">{req.studentId}</p>
                            </div>
                          </div>
                          <span className={`text-xs px-2.5 py-1 rounded-full font-semibold ${req.status === 'closed' ? 'bg-gray-200 text-gray-600' : 'bg-amber-100 text-amber-700'}`}>
                            {req.status === 'closed' ? 'Account Closed' : 'Pending'}
                          </span>
                        </div>
                        <div className="bg-gray-50 rounded-xl p-3 space-y-1.5 mb-3">
                          {[['Department', req.department], ['Year', req.year], ['Batch', req.batch], ['Room', req.roomNumber], ['Phone', req.phone], ['Requested', req.requestDate]].map(([k, v]) => (
                            <div key={k} className="flex justify-between text-sm">
                              <span className="text-gray-400">{k}</span>
                              <span className={`font-medium ${req.status === 'closed' ? 'text-gray-500' : 'text-gray-700'}`}>{v}</span>
                            </div>
                          ))}
                        </div>
                        <div className="bg-red-50 border border-red-100 rounded-xl p-3 mb-3">
                          <p className="text-xs font-semibold text-red-700 mb-1">Reason for Vacating:</p>
                          <p className="text-xs text-red-600">{req.reason}</p>
                        </div>
                        {req.status?.toLowerCase() === "pending" && (
      <div className="space-y-2">
        <button
          onClick={() => handleApproveVacating(Number(req.id))}
          className="w-full flex items-center justify-center space-x-1.5 bg-red-500 hover:bg-red-600 active:scale-95 text-white py-2.5 rounded-xl text-sm font-semibold transition-all shadow-sm"
        >
          <CheckCircle2 size={15} />
          <span>Approve & Close Account</span>
        </button>

        <button
          onClick={() => handleRejectVacating(Number(req.id))}
          className="w-full flex items-center justify-center space-x-1.5 bg-white border-2 border-red-200 hover:bg-red-50 active:scale-95 text-red-500 py-2.5 rounded-xl text-sm font-semibold transition-all"
        >
          <X size={15} />
          <span>Reject</span>
        </button>
      </div>
    )}
                        {req.status === 'closed' && (
                          <div className="flex items-center justify-center space-x-2 bg-gray-100 py-2.5 rounded-xl">
                            <CheckCircle2 size={14} className="text-gray-500" />
                            <span className="text-xs font-semibold text-gray-500">Account Closed - Data Archived</span>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* ── SCREEN: HISTORY ── */}
            {activeScreen === 'history' && (
              <Card sx={{ borderRadius: 3, boxShadow: '0 1px 4px rgba(0,0,0,0.08)' }}>
                <div className="flex items-center px-4 pt-4 pb-2 border-b border-gray-100">
                  <button onClick={() => setActiveScreen(null)} className="p-1.5 mr-2 text-gray-500 hover:text-blue-600 bg-gray-100 rounded-xl active:scale-95 transition-transform">
                    <ArrowLeft size={18} />
                  </button>
                  <h3 className="font-bold text-gray-800">History</h3>
                </div>
                <CardContent className="p-4">

{historyError && (
  <div
    role="alert"
    className="mb-3 rounded-xl bg-red-50 border border-red-200 p-3 text-sm text-red-700"
  >
    Could not load history: {historyError}

    <button
      type="button"
      className="ml-3 font-semibold underline"
      onClick={() => void loadHistory()}
    >
      Retry
    </button>
  </div>
)}

{historyLoading && (
  <p className="mb-3 text-sm text-gray-500">
    Loading history...
  </p>
)}

                  <div className="space-y-3">
                  {/* =========================
    HISTORY FILTERS
========================= */}

<div className="space-y-3">

  {/* Search */}
  <div className="relative">

    <Search
      size={18}
      className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400"
    />

    <input
      type="text"
      placeholder="Search name, ID, register number, phone..."
      value={historySearch}
      onChange={(e) =>
        setHistorySearch(e.target.value)
      }
      className="w-full bg-gray-100 rounded-2xl pl-10 pr-10 py-3 text-sm text-gray-800 placeholder-gray-400 outline-none focus:bg-indigo-50 focus:ring-2 focus:ring-indigo-200 transition-all"
    />

    {historySearch && (
      <button
        onClick={() => setHistorySearch("")}
        className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
      >
        <X size={16} />
      </button>
    )}

  </div>


  {/* College */}
{isManagement && (
  <div> 
 
    <label className="block text-sm font-semibold text-gray-700 mb-2"> 
      🏫 Select College 
    </label> 
 
    <select 
      value={historyCollege} 
      onChange={(e) => 
        setHistoryCollege(e.target.value) 
      } 
      className="w-full bg-gray-100 rounded-2xl px-4 py-3 text-sm text-gray-800 outline-none focus:bg-indigo-50 focus:ring-2 focus:ring-indigo-200" 
    > 
 
      {historyColleges.map(college => ( 
        <option 
          key={college} 
          value={college} 
        > 
          {college === "All" 
            ? "All Colleges" 
            : college} 
        </option> 
      ))} 
 
    </select> 
 
  </div>
)}


  {/* Time Period */}
  <div>

    <label className="block text-sm font-semibold text-gray-700 mb-2">
      📅 Time Period
    </label>

    <select
      value={historyPeriod}
      onChange={(e) =>
        setHistoryPeriod(e.target.value)
      }
      className="w-full bg-gray-100 rounded-2xl px-4 py-3 text-sm text-gray-800 outline-none focus:bg-indigo-50 focus:ring-2 focus:ring-indigo-200"
    >

      <option value="all">
        All Time
      </option>

      <option value="today">
        Today
      </option>

      <option value="7days">
        Last 7 Days
      </option>

      <option value="30days">
        Last 30 Days
      </option>

      <option value="3months">
        Last 3 Months
      </option>

      <option value="6months">
        Last 6 Months
      </option>

      <option value="1year">
        Last 1 Year
      </option>

      <option value="custom">
        Custom Range
      </option>

    </select>

  </div>


  {/* Custom Range */}

  {historyPeriod === "custom" && (

    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">

      <div>

        <label className="block text-sm font-semibold text-gray-700 mb-2">
          From Date
        </label>

        <input
          type="date"
          value={historyFromDate}
          onChange={(e) =>
            setHistoryFromDate(e.target.value)
          }
          className="w-full bg-gray-100 rounded-2xl px-4 py-3 text-sm text-gray-800 outline-none focus:bg-indigo-50 focus:ring-2 focus:ring-indigo-200"
        />

      </div>

      <div>

        <label className="block text-sm font-semibold text-gray-700 mb-2">
          To Date
        </label>

        <input
          type="date"
          value={historyToDate}
          onChange={(e) =>
            setHistoryToDate(e.target.value)
          }
          className="w-full bg-gray-100 rounded-2xl px-4 py-3 text-sm text-gray-800 outline-none focus:bg-indigo-50 focus:ring-2 focus:ring-indigo-200"
        />

      </div>

    </div>

  )}

</div>
                    {/* Gender toggle */}
                <div className="flex bg-gray-100 rounded-2xl p-1">
  {(
    [
      'outpass',
      'leave',
      ...(canManageAdmissions ? ['applications'] : []),
      ...(canManageVacating ? ['vacating'] : [])
    ] as const
  ).map(t => (
    <button
      key={t}
      onClick={() => setHistoryType(t)}
      className={`flex-1 py-2 rounded-xl text-sm font-semibold transition-all ${
        historyType === t
          ? 'bg-white text-gray-800 shadow'
          : 'text-gray-500'
      }`}
    >
      {
        t === 'outpass'
          ? '📋 Outpass History'
          : t === 'leave'
          ? '🗓 Leave History'
          : t === 'applications'
          ? '👨‍🎓 Applications'
          : '🚪 Vacating'
      }
    </button>
  ))}
</div>

                    {historyType === 'outpass' && (
                      <>
{outpassHistory
.filter(h => {
  const gender = h.gender?.toLowerCase();
  const status = h.status?.toLowerCase();

  const matchesGender =
    historyGender === "boys"
      ? gender === "male"
      : gender === "female";

const approvalStage =
  String(h.approvalStage ?? "").trim().toLowerCase();

const matchesStatus =
  status === "approved" ||
  status === "completed" ||
  status === "cancelled" ||
  status === "rejected" ||
  status === "not accepted by hostel incharge" ||

  approvalStage === "firstapproved" ||
  approvalStage === "secondapproved" ||
  approvalStage === "finalapproved";
  // Management can see both boys and girls.

  if (!matchesHistoryFilters(h)) {
    return false;
  }
  // College staff are restricted by their selected hostel gender.
return (
  matchesHistoryFilters(h) &&
  matchesStatus &&
  !h.leaveRequestId
);
})
    .sort(
      (a, b) =>
        new Date(b.createdAt).getTime() -
        new Date(a.createdAt).getTime()
    )
    .map(h => {
   
const now = new Date();

const exitTime = new Date(
  `${h.validFrom.split("T")[0]}T${h.timeOut}`
);

const returnTime = new Date(
  `${h.validTo.split("T")[0]}T${h.returnTime}`
);

const waitingForExit =
  !h.actualExitTime &&
  now < returnTime;

const expiredWithoutExit =
  !h.actualExitTime &&
  now >= returnTime;

const exitedEarly =
  h.actualExitTime &&
  new Date(h.actualExitTime) < exitTime;

const studentOutside =
  h.actualExitTime &&
  !h.actualReturnTime &&
  now <= returnTime;

const stillOut =
  h.actualExitTime &&
  !h.actualReturnTime &&
  now > returnTime;

const returnedLate =
  h.actualReturnTime &&
  (h.lateMinutes || 0) > 0;

const returnedInTime =
  h.actualReturnTime &&
  (h.lateMinutes || 0) === 0;

const earlyMinutes =
  h.earlyExitMinutes || 0;

const delayMins =
  h.lateMinutes || 0;
                            return (
                            <div key={h.id} className={`bg-white border rounded-2xl p-4 shadow-sm ${
  isManagement
    ? stillOut
      ? "border-red-300"
      : returnedLate
      ? "border-amber-200"
      : "border-gray-100"
    : "border-gray-100"
}`}>
                              <div className="flex items-start justify-between mb-3">
                                <div className="flex items-center space-x-3">
                           <div
  className={`w-11 h-11 rounded-xl overflow-hidden flex items-center justify-center cursor-pointer ${
    isManagement
      ? stillOut
        ? "bg-red-100"
        : returnedLate
        ? "bg-amber-100"
        : "bg-green-100"
      : "bg-green-100"
  }`}
  onClick={() =>
    openStudentPhoto(
      h.studentId,
      h.profilePhoto ?? h.ProfilePhoto
    )
  }
>
  {getStudentPhotoUrl(
    h.studentId,
    h.profilePhoto ?? h.ProfilePhoto
  ) ? (
    <img
      src={getStudentPhotoUrl(
        h.studentId,
        h.profilePhoto ?? h.ProfilePhoto
      )!}
      alt={h.studentName}
      className="w-full h-full object-cover"
    />
  ) : (
    <UserCircle
      size={20}
      className={
        isManagement
          ? stillOut
            ? "text-red-500"
            : returnedLate
            ? "text-amber-600"
            : "text-green-600"
          : "text-green-600"
      }
    />
  )}
</div>
                              <div>
  <p className="font-bold text-gray-800 text-sm">
    {h.studentName}
  </p>

  <p className="text-xs text-gray-400">
    {h.studentId}
  </p>

  <button
    type="button"
    onClick={() => openStudentProfile(h.studentId)}
    className="text-xs font-semibold text-green-600 hover:text-green-800 mt-1"
  >
    View Full Profile
  </button>
</div>
                                </div>
                                <span
className={`text-xs px-2.5 py-1 rounded-full font-semibold ${
stillOut
? "bg-red-100 text-red-700"
: returnedLate
? "bg-amber-100 text-amber-700"
: "bg-green-100 text-green-700"
}`}
>
{isManagement ? (
  <>
    {h.status === "Cancelled"
      ? "❌ Cancelled"
      : h.status === "Not Accepted By Hostel Incharge"
      ? "❌ Not Accepted By Hostel Incharge"
      : h.status === "Rejected"
      ? "❌ Rejected"
      : waitingForExit
      ? "🟡 Waiting For Exit"
      : expiredWithoutExit
      ? "❌ Not Exited"
      : exitedEarly
      ? `🟠 Exited Early (${earlyMinutes} min)`
      : studentOutside
      ? "🟢 Student Outside"
      : stillOut
      ? "🔴 Still Out"
      : returnedLate
      ? `⚠️ Returned Late (${h.lateMinutes} min)`
      : returnedInTime
      ? "✅ Returned In Time"
      : "Completed"}
  </>
) : (
  <>
    {h.status === "Approved"
      ? "✅ Approved"
      : h.status === "Cancelled"
      ? "❌ Cancelled"
      : h.status === "Rejected"
      ? "❌ Rejected"
      : h.status === "Not Accepted By Hostel Incharge"
      ? "❌ Not Accepted By Hostel Incharge"
      : h.status || "Completed"}
  </>
)}
                   </span>
                              </div>
                              <div className="bg-gray-50 rounded-xl p-3 space-y-1.5">
                                {[  [
      "Date",
      h.validFrom
        ? new Date(h.validFrom).toLocaleDateString("en-IN", {
            day: "2-digit",
            month: "2-digit",
            year: "numeric",
          })
        : "-"
    ],

                                  ['Reason', h.reason], ['Destination', h.destination], [
'Time Out',
new Date(`2000-01-01T${h.timeOut}`)
.toLocaleTimeString([],{
hour:'numeric',
minute:'2-digit',
hour12:true
})
],

[
'Expected Return',
new Date(`2000-01-01T${h.returnTime}`)
.toLocaleTimeString([],{
hour:'numeric',
minute:'2-digit',
hour12:true
})
]].map(([k, v]) => (
                                  <div key={k} className="flex justify-between text-sm">
                                    <span className="text-gray-400">{k}</span>
                                    <span className="font-medium text-gray-700">{v}</span>
                                  </div>
                                ))}
                             {isManagement && h.actualExitTime && (
  <div className="flex justify-between text-sm">
    <span className="text-gray-400">
      Actual Exit
    </span>

    <span
      className={`font-medium ${
        exitedEarly
          ? "text-orange-600"
          : "text-green-600"
      }`}
    >
      {new Date(h.actualExitTime).toLocaleString(
        "en-IN",
        {
          day: "2-digit",
          month: "2-digit",
          year: "numeric",
          hour: "numeric",
          minute: "2-digit",
          second: "2-digit",
          hour12: true,
        }
      )}
    </span>
  </div>
)}
                             {isManagement && h.actualReturnTime && (
  <div className="flex justify-between text-sm">
    <span className="text-gray-400">
      Actual Return
    </span>

    <span
      className={`font-medium ${
        returnedLate
          ? "text-amber-600"
          : "text-green-600"
      }`}
    >
      {new Date(h.actualReturnTime).toLocaleString(
        "en-IN",
        {
          day: "2-digit",
          month: "2-digit",
          year: "numeric",
          hour: "numeric",
          minute: "2-digit",
          hour12: true,
        }
      )}
    </span>
  </div>
)}
{isManagement &&
 h.status !== "Cancelled" &&
 h.status !== "Rejected" &&
 h.status !== "Not Accepted By Hostel Incharge" &&
 waitingForExit && (
  <div className="bg-blue-50 border border-blue-200 rounded-xl p-3">
    <p className="text-blue-700 text-sm font-medium">
      ⏳ Waiting for Exit
    </p>
  </div>
)}
{h.status === "Not Accepted By Hostel Incharge" ? (

<div className="bg-red-50 border border-red-200 rounded-xl p-3 mt-3 text-red-700 text-sm font-semibold">
❌ Outpass request was not approved by the hostel incharge.
</div>

) : (

isManagement && expiredWithoutExit && (
<div className="bg-red-50 border border-red-200 rounded-xl p-3 mt-3 text-red-700 text-sm font-semibold">
❌ Student did not exit before the outpass expired.
</div>
)

)}

{isManagement && exitedEarly && (
<div className="bg-orange-50 border border-orange-200 rounded-xl p-3 mt-3 text-orange-700 text-sm font-semibold">
🟠 Student exited {earlyMinutes} minute(s) early.
</div>
)}
{isManagement && returnedInTime && (
<div className="bg-green-50 border border-green-200 rounded-xl p-3 mt-3 text-green-700 text-sm font-semibold">
✅ Student returned within the permitted time.
</div>
)}
{isManagement && studentOutside && (
<div className="bg-blue-50 border border-blue-200 rounded-xl p-3 mt-3">
  <p className="text-sm font-semibold text-blue-700">
    🟢 Student is currently outside the hostel and is within the permitted outpass time.
  </p>
</div>
)}
                              </div>
                              {h.status === "Rejected" && (
  <div className="mt-3 bg-red-50 border border-red-200 rounded-xl p-3 space-y-2">

    <div className="flex justify-between text-sm">
      <span className="text-red-500 font-medium">
        Rejected By
      </span>

      <span className="font-semibold text-red-700">
        {h.rejectedBy || "Unknown"}
      </span>
    </div>

    <div className="text-sm">
      <span className="text-red-500 font-medium">
        Reason
      </span>

      <p className="text-red-700 mt-1">
        {h.rejectReason || "No reason provided"}
      </p>
    </div>

  </div>
)}
                             {isManagement && returnedLate && h.actualReturnTime && (
                                <div className="flex items-center space-x-2 bg-amber-50 border border-amber-200 rounded-xl p-2.5 mt-3">
                                  <Clock size={14} className="text-amber-600 shrink-0" />
                                  <p className="text-xs text-amber-800 font-semibold">Returned {delayMins} min{delayMins !== 1 ? 's' : ''} late — entered campus at {h.actualReturnTime}</p>
                                </div>
                              )}
                            {isManagement && stillOut && (
                                <div className="flex items-center space-x-2 bg-red-50 border border-red-200 rounded-xl p-2.5 mt-3">
                                  <AlertCircle size={14} className="text-red-500 shrink-0" />
                                  <p className="text-xs text-red-700 font-semibold">🔴 Student is still outside after the permitted return time. — expected by {h.expectedReturn}</p>
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </>
                    )}
                {historyType === "applications" && (
    <>

{applicationHistory.length === 0 &&
  !historyLoading &&
  !historyError && (
    <div className="rounded-xl bg-gray-50 border border-gray-200 p-5 text-center">
      <p className="font-semibold text-gray-700">
        No Application History Found
      </p>

      <p className="mt-2 text-sm text-gray-500">
        No approved or rejected hostel applications
        were returned from the server.
      </p>
    </div>
  )}

{applicationHistory
  .filter((item: any) => {
    if (!matchesHistoryFilters(item)) {
      return false;
    }

    // Management can view applications for both genders.
    if (isManagement) {
      return true;
    }

    const gender = String(item.gender ?? "")
      .trim()
      .toLowerCase();

    return historyGender === "boys"
      ? gender === "male" || gender === "boys"
      : gender === "female" || gender === "girls";
  })

        .map((item: any) => (
          <div
            key={item.id}
            className={`bg-white border rounded-2xl p-4 shadow-sm ${
              item.status === "Approved"
                ? "border-green-200"
                : "border-red-200"
            }`}
          >
            <div className="flex items-start justify-between mb-3">
              <div className="flex items-center gap-3">
                <div
                  className={`p-2.5 rounded-xl ${
                    item.status === "Approved"
                      ? "bg-green-100"
                      : "bg-red-100"
                  }`}
                >
                  <UserCircle
                    size={20}
                    className={
                      item.status === "Approved"
                        ? "text-green-600"
                        : "text-red-600"
                    }
                  />
                </div>

                <div>
                  <p className="font-bold text-gray-800">
                    {item.studentName}
                  </p>
<p className="text-xs text-blue-600 font-semibold">
  Token No : {item.tokenNumber}
</p>
                  <p className="text-xs text-gray-500">
                    {item.registerNumber}
                  </p>
                </div>
              </div>

              <span
                className={`px-3 py-1 rounded-full text-xs font-semibold ${
                  item.status === "Approved"
                    ? "bg-green-100 text-green-700"
                    : "bg-red-100 text-red-700"
                }`}
              >
                {
isApprovedApplication(item)
  ? "✅ Approved"
  : "❌ Rejected"
}
              </span>
            </div>

            <div className="bg-gray-50 rounded-xl p-3 space-y-2">
              <div className="flex justify-between">
                <span>🏫 College</span>
                <span>{item.collegeName}</span>
              </div>

              <div className="flex justify-between">
                <span>📚 Department</span>
                <span>{item.department}</span>
              </div>

              <div className="flex justify-between">
                <span>🎓 Year</span>
                <span>{item.year}</span>
              </div>

              <div className="flex justify-between">
                <span>📱 Phone</span>
                <span>{item.phone}</span>
              </div>
            </div>

            <div
              className={`mt-3 rounded-xl p-3 border ${
                item.status === "Approved"
                  ? "bg-green-50 border-green-200"
                  : "bg-red-50 border-red-200"
              }`}
            >
              <p
                className={`text-sm font-semibold ${
                  item.status === "Approved"
                    ? "text-green-700"
                    : "text-red-700"
                }`}
              >
                {item.status === "Approved"
                  ? "Hostel Application Approved"
                  : "Hostel Application Rejected"}
              </p>
            </div>
          </div>
        ))}
    </>
  )}
  {historyType === "vacating" && (
    <>

{vacatingHistory.length === 0 && !historyLoading && !historyError && (
  <div className="rounded-xl bg-gray-50 border border-gray-200 p-5 text-center">
    <p className="font-semibold text-gray-700">
      No Vacating History Found
    </p>

    <p className="mt-2 text-sm text-gray-500">
      No approved or rejected vacating requests
      were returned from the server.
    </p>
  </div>
)}

{vacatingHistory
  .filter((item: any) => {
    if (!matchesHistoryFilters(item)) {
      return false;
    }

    // Management can view both boys and girls.
    if (isManagement) {
      return true;
    }

    const gender = String(item.gender ?? "")
      .trim()
      .toLowerCase();

    return historyGender === "boys"
      ? gender === "male" || gender === "boys"
      : gender === "female" || gender === "girls";
  })

        .map((item: any) => (
          <div
            key={item.id}
            className={`bg-white border rounded-2xl p-4 shadow-sm ${
              item.status === "Approved"
                ? "border-green-200"
                : "border-red-200"
            }`}
          >
            <div className="flex items-start justify-between mb-3">
              <div className="flex items-center gap-3">
                <div
                  className={`p-2.5 rounded-xl ${
                    item.status === "Approved"
                      ? "bg-green-100"
                      : "bg-red-100"
                  }`}
                >
                  <LogOut
                    size={20}
                    className={
                      item.status === "Approved"
                        ? "text-green-600"
                        : "text-red-600"
                    }
                  />
                </div>

                <div>
                  <p className="font-bold text-gray-800">
                    {item.studentName}
                  </p>

                  <p className="text-xs text-gray-500">
                    Room {item.roomNumber}
                  </p>
                </div>
              </div>

              <span
                className={`px-3 py-1 rounded-full text-xs font-semibold ${
                  item.status === "Approved"
                    ? "bg-green-100 text-green-700"
                    : "bg-red-100 text-red-700"
                }`}
              >
                {item.status === "Approved"
                  ? "✅ Approved"
                  : "❌ Rejected"}
              </span>
            </div>

            <div className="bg-gray-50 rounded-xl p-3 space-y-2">
              <div className="flex justify-between">
                <span>📚 Department</span>
                <span>{item.department}</span>
              </div>

              <div className="flex justify-between">
                <span>🎓 Year</span>
                <span>{item.year}</span>
              </div>

              <div className="flex justify-between">
                <span>📱 Phone</span>
                <span>{item.phone}</span>
              </div>

              <div className="flex justify-between">
                <span>🚪 Room</span>
                <span>{item.roomNumber}</span>
              </div>
            </div>

            <div className="bg-red-50 border border-red-200 rounded-xl p-3 mt-3">
              <p className="font-semibold text-red-700 mb-1">
                Reason For Vacating
              </p>

              <p className="text-sm text-red-600">
                {item.reason}
              </p>
            </div>

            <div
              className={`mt-3 rounded-xl p-3 border ${
                item.status === "Approved"
                  ? "bg-green-50 border-green-200"
                  : "bg-red-50 border-red-200"
              }`}
            >
              <p
                className={`text-sm font-semibold ${
                  item.status === "Approved"
                    ? "text-green-700"
                    : "text-red-700"
                }`}
              >
                {item.status === "Approved"
                  ? "Account Closed Successfully"
                  : "Vacating Request Rejected"}
              </p>
            </div>
          </div>
        ))}
    </>
  )}
{historyType === 'leave' && (
  <>
    {leaveHistory
      .filter(h => {
        return matchesHistoryFilters(h);
      })
      .map(h => {
                         const now = new Date();

const exitTime = new Date(
  `${h.fromDate.split("T")[0]}T${h.exitTime || "00:00"}`
);

const returnTime = new Date(
  `${h.toDate.split("T")[0]}T${h.returnTime || "23:59"}`
);

const isOutCampus = h.campus === "Out Campus";

const waitingForExit =
  isOutCampus &&
  !h.actualExitTime &&
  now < exitTime;

const activeNotExited =
  isOutCampus &&
  !h.actualExitTime &&
  now >= exitTime &&
  now <= returnTime;

const expiredWithoutExit =
  isOutCampus &&
  !h.actualExitTime &&
  now > returnTime;
const outsideCampus =
  isOutCampus &&
  h.actualExitTime &&
  !h.actualReturnTime &&
  now <= returnTime;

const overdueOutside =
  isOutCampus &&
  h.actualExitTime &&
  !h.actualReturnTime &&
  now > returnTime;

const returnedLate =
  h.actualReturnTime &&
  (h.lateMinutes || 0) > 0;

const returnedInTime =
  h.actualReturnTime &&
  (h.lateMinutes || 0) === 0;
const exitedEarly =
  (h.earlyExitMinutes || 0) > 0;
const scheduledExitTime = new Date(
  `${h.fromDate.split("T")[0]}T${h.exitTime}`
);
                     const delayDays =
    h.lateMinutes && h.actualReturnTime
        ? Math.round(
            (
              new Date(h.actualReturnTime).getTime() -
              new Date(h.toDate).getTime()
            ) / 86400000
          )
        : 0;
                          const isDelayed = delayDays > 0;
                          return (
                           <div
key={h.id}
className={`bg-white border rounded-2xl p-4 shadow-sm ${
  isManagement
    ? overdueOutside
      ? "border-red-300"
      : outsideCampus
      ? "border-blue-300"
      : returnedLate
      ? "border-amber-300"
      : "border-gray-100"
    : "border-gray-100"
}`}
>
                              <div className="flex items-start justify-between mb-3">
                                <div className="flex items-center space-x-3">
                       

<div
  className={`w-11 h-11 rounded-xl overflow-hidden flex items-center justify-center cursor-pointer ${
    isManagement
      ? overdueOutside
        ? "bg-red-100"
        : outsideCampus
        ? "bg-blue-100"
        : returnedLate
        ? "bg-amber-100"
        : "bg-green-100"
      : "bg-green-100"
  }`}
  onClick={() =>
    openStudentPhoto(
      h.studentId,
      h.profilePhoto ?? h.ProfilePhoto
    )
  }
>
  {getStudentPhotoUrl(
    h.studentId,
    h.profilePhoto ?? h.ProfilePhoto
  ) ? (
    <img
      src={getStudentPhotoUrl(
        h.studentId,
        h.profilePhoto ?? h.ProfilePhoto
      )!}
      alt={h.studentName}
      className="w-full h-full object-cover"
    />
  ) : (
    <UserCircle
      size={20}
      className={
        isManagement
          ? overdueOutside
            ? "text-red-500"
            : outsideCampus
            ? "text-blue-600"
            : returnedLate
            ? "text-amber-600"
            : "text-teal-600"
          : "text-teal-600"
      }
    />
  )}
</div>

<div>
  <p className="font-bold text-gray-800 text-sm">
    {h.studentName}
  </p>

  <p className="text-xs text-gray-400">
    {h.studentId}
  </p>

  <button
    type="button"
    onClick={() => openStudentProfile(h.studentId)}
    className="text-xs font-semibold text-indigo-600 hover:text-indigo-800 mt-1"
  >
    View Full Profile
  </button>
</div>

</div>                                <div className="flex flex-col items-end gap-1">
                                  
                                 <span
className={`text-xs px-2 py-0.5 rounded-full font-semibold ${
    h.status === "Cancelled"
        ? "bg-gray-100 text-gray-700"
    : h.status === "Rejected"
        ? "bg-red-100 text-red-700"
    : h.status === "Pending"
        ? "bg-yellow-100 text-yellow-700"
    : overdueOutside
        ? "bg-red-100 text-red-700"
    : outsideCampus
        ? "bg-blue-100 text-blue-700"
    : returnedLate
        ? "bg-amber-100 text-amber-700"
    : waitingForExit
        ? "bg-yellow-100 text-yellow-700"
        : "bg-green-100 text-green-700"
}`}
>
{isManagement ? (
  <>
    {h.status === "Not Accepted By Hostel Incharge"
      ? "❌ Not Accepted By Hostel Incharge"
      : h.status === "Cancelled"
      ? "❌ Cancelled"
      : h.status === "Rejected"
      ? "❌ Rejected"
      : h.status === "Pending"
      ? "🟡 Pending"
      : h.status === "Approved" && !isOutCampus
      ? now <= returnTime
        ? "🟢 Active Leave"
        : "✅ Leave Completed"
    : waitingForExit
? "🟡 Waiting For Exit"
: activeNotExited
? "🟢 Active Leave — Not Exited"
: expiredWithoutExit
? "❌ Not Exited"
      : exitedEarly
      ? `🔴 Exited Early (${h.earlyExitMinutes} min)`
      : outsideCampus
      ? "🟢 Outside Campus"
      : overdueOutside
      ? "🔴 Outside Beyond Return Time"
      : returnedLate
      ? `⚠️ Returned Late (${h.lateMinutes} min)`
      : returnedInTime
      ? "✅ Returned In Time"
      : "Completed"}
  </>
) : (
  <>
    {h.status === "Approved"
      ? "✅ Approved"
      : h.status === "Cancelled"
      ? "❌ Cancelled"
      : h.status === "Rejected"
      ? "❌ Rejected"
      : h.status === "Not Accepted By Hostel Incharge"
      ? "❌ Not Accepted By Hostel Incharge"
      : h.status === "Pending"
      ? "🟡 Pending"
      : h.status || "Completed"}
  </>
)}
                                  </span>
                                </div>
                              </div>
                              <div className="bg-gray-50 rounded-xl p-3 space-y-1.5">
                                {[
  [
    "Leave Type",
    h.leaveType + " Leave"
  ],

[
"Campus",
h.campus === "In Campus"
    ? "🏫 In Campus"
    : "🚪 Out Campus"
],

...(h.campus?.toLowerCase() === "out campus"
|| h.campus?.toLowerCase() === "outcampus"
? [["Destination", h.destination || "-"]]
: []),

  [
    "Reason",
    h.reason
  ],

  [
    "From Date",
    h.fromDate?.split("T")[0]
  ],

  [
    "Expected Return",
    h.toDate?.split("T")[0]
  ]
  
].map(([k, v]) => (
                                  <div key={k} className="flex justify-between text-sm">
                                    <span className="text-gray-400">{k}</span>
                                    <span className="font-medium text-gray-700">{v}</span>
                                  </div>
                                ))}
                                {isManagement && h.actualExitTime && (
  <div className="flex justify-between text-sm">
    <span className="text-gray-400">
      Actual Exit
    </span>

    <span className="font-medium text-red-600">
      {new Date(h.actualExitTime).toLocaleString(
        "en-IN",
        {
          day: "2-digit",
          month: "2-digit",
          year: "numeric",
          hour: "numeric",
          minute: "2-digit",
          hour12: true
        }
      )}
    </span>
  </div>
)}
                       {isManagement && h.actualReturnTime && (
                                  <div className="flex justify-between text-sm">
                                   <span className="text-gray-400">
  Actual Return
</span>

<span
  className={`font-medium ${
    isDelayed
      ? "text-amber-600"
      : "text-green-600"
  }`}
>
  {new Date(h.actualReturnTime).toLocaleString(
    "en-IN",
    {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
      hour12: true
    }
  )}
</span>
                                  </div>
                                )}
                              </div>
                              {h.status === "Rejected" && (
  <div className="mt-3 bg-red-50 border border-red-200 rounded-xl p-3 space-y-2">

    <div className="flex justify-between text-sm">
      <span className="text-red-500 font-medium">
        Rejected By
      </span>

      <span className="font-semibold text-red-700">
        {h.rejectedBy || "Unknown"}
      </span>
    </div>

    <div className="text-sm">
      <span className="text-red-500 font-medium">
        Reason
      </span>

      <p className="text-red-700 mt-1">
        {h.rejectReason || "No reason provided"}
      </p>
    </div>

  </div>
)}
                     {isManagement && returnedLate && h.actualReturnTime && (
      <div className="flex items-center space-x-2 bg-amber-50 border border-amber-200 rounded-xl p-2.5 mt-3">
        <Clock size={14} className="text-amber-600 shrink-0" />
        <p className="text-xs text-amber-800 font-semibold">
          Returned {delayDays} day{delayDays !== 1 ? 's' : ''} late —
          entered campus at{" "}
{new Date(h.actualReturnTime).toLocaleString(
  "en-IN",
  {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true
  }
)}
        </p>
      </div>
    )}
                         {isManagement && isOutCampus && outsideCampus && (
<div className="bg-blue-50 border border-blue-200 rounded-xl p-3 mt-3">
    <p className="text-sm font-semibold text-blue-700">
        🟢 Student is currently outside the campus and is still within the permitted leave time.
    </p>
</div>
)}
{isManagement && isOutCampus && overdueOutside && (
<div className="flex items-center space-x-2 bg-red-50 border border-red-200 rounded-xl p-3 mt-3">
    <AlertCircle
        size={14}
        className="text-red-500"
    />

    <p className="text-sm font-semibold text-red-700">
        Student is still outside the campus after the permitted return time.
    </p>
</div>
)}
 {isManagement &&
 isOutCampus &&
  (h.status === "Not Accepted By Hostel Incharge" ? (
    <div className="bg-red-50 border border-red-200 rounded-xl p-3 mt-3">
      <p className="text-sm font-semibold text-red-700">
        ❌ Leave was not accepted by the hostel incharge.
      </p>
    </div>
  ) : (
       h.status !== "Cancelled" &&
    h.status !== "Rejected" &&
    h.status !== "Not Accepted By Hostel Incharge" &&
isManagement && expiredWithoutExit && (
      <div className="bg-red-50 border border-red-200 rounded-xl p-3 mt-3">
        <p className="text-sm font-semibold text-red-700">
          ❌ Leave expired before the student exited.
        </p>
      </div>
    )
  ))}
{isManagement &&
 isOutCampus &&
 exitedEarly &&
 h.actualExitTime && (
  <div className="bg-red-50 border border-red-200 rounded-xl p-3 mt-3">
    <p className="text-sm font-semibold text-red-700">
      🔴 Student exited {h.earlyExitMinutes} minute{h.earlyExitMinutes !== 1 ? "s" : ""} early.
    </p>

    <p className="text-xs text-red-600 mt-1">
      Expected Exit :
      {" "}
      {scheduledExitTime.toLocaleTimeString("en-IN", {
        hour: "numeric",
        minute: "2-digit",
        hour12: true
      })}
    </p>

    <p className="text-xs text-red-600">
      Actual Exit :
      {" "}
      {new Date(h.actualExitTime).toLocaleTimeString("en-IN", {
        hour: "numeric",
        minute: "2-digit",
        hour12: true
      })}
    </p>
  </div>
)}
{isManagement && returnedInTime && (  
  <div className="bg-green-50 border border-green-200 rounded-xl p-3 mt-3">
    <p className="text-sm font-semibold text-green-700">
      ✅ Student returned within the permitted leave period.
    </p>
  </div>
)}
                            </div>
                          );
                          
                        })}
                      </>
                    )}
                  </div>
                </CardContent>
              </Card>
            )}

        {activeScreen === "reports" && (
  <Card sx={{ borderRadius: 3 }}>
    <div className="flex items-center px-4 pt-4 pb-3 border-b">
      <button
        onClick={() => setActiveScreen(null)}
        className="mr-2"
      >
        <ArrowLeft size={18} />
      </button>

      <h3 className="font-bold text-lg">
        Reports
      </h3>
    </div>

    <CardContent className="space-y-5">

      {/* Gender */}

      <div>
        <p className="text-sm font-semibold mb-2 text-gray-700">
          Select Hostel
        </p>

        <div className="flex bg-gray-100 rounded-2xl p-1">

       {[
  ...(canManageBoysHostel ? ["boys"] : []),
  ...(canManageGirlsHostel ? ["girls"] : [])
].map(g => (

            <button
              key={g}
              onClick={() =>
                setReportGender(g as "boys" | "girls")
              }
              className={`flex-1 py-3 rounded-xl font-semibold transition ${
                reportGender === g
                  ? g === "boys"
                    ? "bg-blue-600 text-white"
                    : "bg-pink-500 text-white"
                  : "text-gray-600"
              }`}
            >
              {g === "boys"
                ? "👦 Boys Hostel"
                : "👧 Girls Hostel"}
            </button>

          ))}

        </div>
      </div>
{/* College */}

<div>

  <p className="text-sm font-semibold mb-3 text-gray-700">
    Select College
  </p>

  <TextField
    select
    fullWidth
    value={reportCollege}
    onChange={(e) =>
      setReportCollege(e.target.value)
    }
    SelectProps={{
      native: true
    }}
  >
    <option value="All">All Colleges</option>

    <option value="Madha Dental College & Hospital">
      Madha Dental College & Hospital
    </option>

    <option value="Madha College of Nursing">
      Madha College of Nursing
    </option>

    <option value="Madha College of Physiotherapy">
      Madha College of Physiotherapy
    </option>



  </TextField>

</div>
      {/* Report Type */}

      <div>

        <p className="text-sm font-semibold mb-3 text-gray-700">
          Select Report
        </p>

        <div className="grid grid-cols-1 gap-3">

          {reportTypes.map(item => (

            <button
              key={item.value}
              onClick={() =>
                setReportType(item.value)
              }
              className={`text-left border rounded-2xl p-4 transition ${
                reportType === item.value
                  ? "border-blue-600 bg-blue-50"
                  : "border-gray-200"
              }`}
            >
              <div className="font-bold text-base">
                {item.icon} {item.title}
              </div>

              <div className="text-xs text-gray-500 mt-1">
                Download {item.title} Excel Report
              </div>

            </button>

          ))}

        </div>

      </div>

      {/* Time Period */}

      <div>

        <p className="text-sm font-semibold mb-3 text-gray-700">
          Select Time Period
        </p>

        <div className="grid grid-cols-2 gap-3">

          {reportPeriods.map(item => (

            <button
              key={item.value}
              onClick={() =>
                setReportPeriod(item.value)
              }
              className={`rounded-xl border p-3 text-sm font-medium transition ${
                reportPeriod === item.value
                  ? "bg-blue-600 text-white border-blue-600"
                  : "border-gray-200"
              }`}
            >
              {item.label}
            </button>

          ))}

        </div>

      </div>

      {/* Custom Date */}
{reportPeriod === "custom" && (

<Card
    sx={{
        borderRadius: 4,
        border: "1px solid #E5E7EB",
        boxShadow: "none",
        mt: 1
    }}
>

<CardContent className="space-y-5">

<div className="flex items-center gap-2">

<div className="w-10 h-10 rounded-xl bg-blue-100 flex items-center justify-center">
📅
</div>

<div>
<div className="font-bold">
Custom Date Range
</div>

<div className="text-sm text-gray-500">
Choose report start and end dates
</div>

</div>

</div>
<div className="space-y-4">

  <div>
    <p className="text-sm font-semibold text-gray-600 mb-2">
      From Date
    </p>

    <TextField
      fullWidth
      type="date"
      value={fromDate}
      onChange={(e) => setFromDate(e.target.value)}
      InputLabelProps={{ shrink: true }}
      sx={{
        "& .MuiOutlinedInput-root": {
          borderRadius: "14px",
          background: "#fff",
          height: 52
        }
      }}
    />
  </div>

  <div>
    <p className="text-sm font-semibold text-gray-600 mb-2">
      To Date
    </p>

    <TextField
      fullWidth
      type="date"
      value={toDate}
      onChange={(e) => setToDate(e.target.value)}
      InputLabelProps={{ shrink: true }}
      sx={{
        "& .MuiOutlinedInput-root": {
          borderRadius: "14px",
          background: "#fff",
          height: 52
        }
      }}
    />
  </div>

</div>

</CardContent>

</Card>

)}

      {/* Summary */}

      <Card
        sx={{
          borderRadius: 3,
          bgcolor: "#F9FAFB"
        }}
      >

        <CardContent>

          <div className="font-bold mb-4">
            📊 Report Summary
          </div>

          <div className="space-y-3">

            <div className="flex justify-between">
              <span>Hostel</span>

              <b>
                {reportGender === "boys"
                  ? "👦 Boys"
                  : "👧 Girls"}
              </b>
            </div>

            <div className="flex justify-between">
              <span>Report</span>

              <b>
                {
                  reportTypes.find(
                    x => x.value === reportType
                  )?.title
                }
              </b>
            </div>

            <div className="flex justify-between">
              <span>Period</span>

              <b>
                {
                  reportPeriods.find(
                    x => x.value === reportPeriod
                  )?.label
                }
              </b>
            </div>

          </div>

        </CardContent>

      </Card>

      {/* Download */}

      <button
    onClick={downloadReport}
    className="w-full bg-green-600 hover:bg-green-700 text-white py-3 rounded-2xl font-bold transition-all"
>
    ⬇ Download Excel Report
</button>

    </CardContent>

  </Card>
)}
            {/* ── SCREEN: APPLICATIONS ── */}
            {activeScreen === 'applications' && (
              <Card sx={{ borderRadius: 3, boxShadow: '0 1px 4px rgba(0,0,0,0.08)' }}>
                <div className="flex items-center px-4 pt-4 pb-2 border-b border-gray-100">
                  <button onClick={() => setActiveScreen(null)} className="p-1.5 mr-2 text-gray-500 hover:text-blue-600 bg-gray-100 rounded-xl active:scale-95 transition-transform">
                    <ArrowLeft size={18} />
                  </button>
                  <h3 className="font-bold text-gray-800">Hostel Applications</h3>
                  <span className="ml-auto text-xs bg-amber-100 text-amber-700 px-2.5 py-1 rounded-full font-semibold">
   {
applications.filter((a:any)=>{

const gender=a.gender?.toLowerCase();

const genderMatch=
applicationGender==="boys"
? gender==="male"
: gender==="female";

return genderMatch &&
a.status?.toLowerCase()==="pending";

}).length
} Pending
  </span></div>
                <CardContent className="p-4">
                  <div className="space-y-3">
                    <div className="flex bg-gray-100 rounded-2xl p-1 mb-3">
{allowedHostelGenders.map(g => (
    <button
      key={g}
      onClick={() => setApplicationGender(g as "boys" | "girls")}
      className={`flex-1 py-2 rounded-xl text-sm font-semibold ${
        applicationGender === g
          ? g === "boys"
            ? "bg-blue-600 text-white"
            : "bg-pink-500 text-white"
          : "text-gray-500"
      }`}
    >
      {g === "boys" ? "👦 Boys" : "👧 Girls"}
    </button>
  ))}
</div>
                   {applications
.filter((app:any)=>{

const gender=app.gender?.toLowerCase();

return applicationGender==="boys"
? gender==="male"
: gender==="female";

})
.map((app:any)=>(
                      <div key={app.id} className={`bg-white border rounded-2xl p-4 shadow-sm ${app.status === 'approved' ? 'border-green-200 bg-green-50' : 'border-gray-100'}`}>
                        <div className="flex items-start justify-between mb-3">
                          <div className="flex items-center space-x-3">
                            <div className={`p-2.5 rounded-xl ${app.gender === 'Boys' ? 'bg-indigo-100' : 'bg-pink-100'}`}>
                              <UserCircle size={20} className={app.gender === 'Boys' ? 'text-indigo-500' : 'text-pink-500'} />
                            </div>
                            <div>
                             <p className="font-bold text-gray-800 text-sm">
  {app.studentName}
</p>

<p className="text-xs text-blue-600 font-semibold">
  Token No : {app.tokenNumber}
</p>

<p className="text-xs text-gray-400">
  {app.registerNumber}
</p>
                            </div>
                          </div>
                        <span
    className={`text-xs px-2.5 py-1 rounded-full font-semibold ${
      app.status?.toLowerCase() === "approved"
        ? "bg-green-200 text-green-800"
        : app.status?.toLowerCase() === "rejected"
        ? "bg-red-200 text-red-800"
        : "bg-amber-100 text-amber-700"
    }`}
  >
    {app.status?.toLowerCase() === "approved"
      ? "✅ Approved"
      : app.status?.toLowerCase() === "rejected"
      ? "❌ Rejected"
      : "⏳ Pending"}
  </span>
                        </div>

                        <div className="bg-gray-50 rounded-xl p-3 space-y-1.5 mb-3">
                          {[
                            ['College', app.collegeName],
                            ['Department', app.department],
                            ['Year', app.year],
                            ['Batch', app.batch],
                            ['Gender', app.gender],
                            ['Phone', app.phone],
                            ['Applied', app.date],
                          ].map(([k, v]) => (
                            <div key={k} className="flex justify-between text-sm">
                              <span className="text-gray-400">{k}</span>
                              <span className="font-medium text-gray-700">{v}</span>
                            </div>
                          ))}
                        </div>

                        <div className="bg-blue-50 border border-blue-100 rounded-xl p-3 mb-3">
                          <p className="text-xs font-semibold text-blue-700 mb-0.5">Parent / Guardian</p>
                          <p className="text-xs text-blue-600">{app.parentName} — {app.parentPhone}</p>
                          <p className="text-xs text-blue-500 mt-0.5">{app.address}</p>
                        </div>

                        {app.status?.toLowerCase() === 'pending' && (
                          <div className="flex gap-2">
                            <button
           onClick={async () => {
        await fetch(
          `${API_URL}/StudentRegistrations/approve/${app.id}`,
          {
            method: "POST",
            headers: {
              Authorization: `Bearer ${localStorage.getItem("authToken")}`,
            },
          }
        );

        loadApplications();
      }}
                            
                            className="flex-1 flex items-center justify-center space-x-1.5 bg-green-500 hover:bg-green-600 active:scale-95 text-white py-2.5 rounded-xl text-sm font-semibold transition-all shadow-sm">
                              <CheckCircle2 size={15} /><span>Accept</span>
                            </button>
                            <button 
           onClick={async () => {
        await fetch(
          `${API_URL}/StudentRegistrations/reject/${app.id}`,
          {
            method: "POST",
            headers: {
              Authorization: `Bearer ${localStorage.getItem("authToken")}`,
            },
          }
        );

        loadApplications();
      }}

                            className="flex-1 flex items-center justify-center space-x-1.5 bg-white border-2 border-red-200 hover:bg-red-50 active:scale-95 text-red-500 py-2.5 rounded-xl text-sm font-semibold transition-all">
                              <X size={15} /><span>Reject</span>
                            </button>
                          </div>
                        )}
                        {app.status?.toLowerCase() === 'approved' && (
                          <div className="flex items-center justify-center space-x-2 bg-green-100 py-2.5 rounded-xl">
                            <CheckCircle2 size={14} className="text-green-600" />
                            <span className="text-xs font-semibold text-green-700">Application Approved — Room to be Allocated</span>
                          </div>
                          
                        )}
                        {app.status?.toLowerCase() === 'rejected' && (
    <div className="flex items-center justify-center space-x-2 bg-red-100 py-2.5 rounded-xl">
      <X size={14} className="text-red-600" />
      <span className="text-xs font-semibold text-red-700">
        Application Rejected
      </span>
    </div>
  )}
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}
          </div>

          {/* ── REJECT BOTTOM SHEET ── */}
          <BottomSheet
            open={rejectSheet.open}
            onClose={() => setRejectSheet({ open: false, id: '', type: '' })}
            title={`Reject ${rejectSheet.type === 'leave' ? 'Leave' : 'Outpass'} Request`}
          >
            <div className="space-y-4">
              <div className="flex items-center space-x-2 bg-red-50 border border-red-100 rounded-2xl p-3">
                <AlertCircle size={16} className="text-red-400 shrink-0" />
                <p className="text-xs text-red-600">Please provide a reason for rejection. This will be visible to the student.</p>
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">Rejection Remarks</label>
                <textarea
                  value={rejectRemark}
                  onChange={e => setRejectRemark(e.target.value)}
                  placeholder="e.g. Insufficient reason provided, please reapply..."
                  rows={4}
                  className="w-full bg-gray-50 border border-gray-200 focus:border-red-300 focus:ring-2 focus:ring-red-100 rounded-2xl px-4 py-3 text-sm text-gray-800 placeholder-gray-400 outline-none resize-none transition-all"
                />
              </div>
              <div className="flex gap-3 pt-1">
                <button
                  onClick={() => handleReject(Number(req.id))}
                  className="flex-1 py-3 rounded-2xl border-2 border-gray-200 text-gray-600 text-sm font-semibold active:scale-95 transition-transform"
                >
                  Cancel
                </button>
                <button
                  onClick={confirmReject}
                  disabled={!rejectRemark.trim()}
                  className="flex-1 py-3 rounded-2xl bg-red-500 disabled:bg-red-200 text-white text-sm font-semibold active:scale-95 transition-transform"
                >
                  Confirm Reject
                </button>
              </div>
            </div>
          </BottomSheet>

          {/* ── ADD ROOM BOTTOM SHEET ── */}
          <BottomSheet open={addRoomSheet} onClose={() => setAddRoomSheet(false)} title={`Add ${roomGender === 'boys' ? 'Boys' : 'Girls'} Room`}>
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">Room Number</label>
                <input
                  value={newRoomNum}
                  onChange={e => setNewRoomNum(e.target.value)}
                  placeholder="e.g. B-401"
                  className="w-full bg-gray-50 border border-gray-200 focus:border-blue-400 focus:ring-2 focus:ring-blue-100 rounded-2xl px-4 py-3 text-sm text-gray-800 outline-none transition-all"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">Capacity (beds)</label>
                <input
                  type="number"
                  value={newRoomCap}
                  onChange={e => setNewRoomCap(e.target.value)}
                  placeholder="e.g. 4"
                  className="w-full bg-gray-50 border border-gray-200 focus:border-blue-400 focus:ring-2 focus:ring-blue-100 rounded-2xl px-4 py-3 text-sm text-gray-800 outline-none transition-all"
                />
              </div>
              <div className={`flex items-center space-x-2 p-3 rounded-2xl ${roomGender === 'boys' ? 'bg-indigo-50 border border-indigo-100' : 'bg-pink-50 border border-pink-100'}`}>
                <span className="text-lg">{roomGender === 'boys' ? '👦' : '👧'}</span>
                <span className={`text-sm font-semibold ${roomGender === 'boys' ? 'text-indigo-700' : 'text-pink-700'}`}>
                  This room will be added to {roomGender === 'boys' ? 'Boys' : 'Girls'} Hostel
                </span>
              </div>
              <div className="flex gap-3 pt-1">
                <button onClick={() => setAddRoomSheet(false)} className="flex-1 py-3 rounded-2xl border-2 border-gray-200 text-gray-600 text-sm font-semibold active:scale-95 transition-transform">Cancel</button>
                <button
                  onClick={handleAddRoom}
                  disabled={!newRoomNum || !newRoomCap}
                  className="flex-1 py-3 rounded-2xl bg-blue-600 disabled:bg-blue-200 text-white text-sm font-semibold active:scale-95 transition-transform"
                >
                  Add Room
                </button>
              </div>
            </div>
          </BottomSheet>

          {/* ── EDIT ROOM BOTTOM SHEET ── */}
          <BottomSheet open={editRoomSheet.open} onClose={() => setEditRoomSheet({ open: false, room: null })} title="Edit Room">
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">Room Number</label>
                <input
                  value={editRoomNum}
                  onChange={e => setEditRoomNum(e.target.value)}
                  className="w-full bg-gray-50 border border-gray-200 focus:border-blue-400 focus:ring-2 focus:ring-blue-100 rounded-2xl px-4 py-3 text-sm text-gray-800 outline-none transition-all"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">Capacity (beds)</label>
                <input
                  type="number"
                  value={editRoomCap}
                  onChange={e => setEditRoomCap(e.target.value)}
                  className="w-full bg-gray-50 border border-gray-200 focus:border-blue-400 focus:ring-2 focus:ring-blue-100 rounded-2xl px-4 py-3 text-sm text-gray-800 outline-none transition-all"
                />
              </div>
              <div className="flex gap-3 pt-1">
                <button onClick={() => setEditRoomSheet({ open: false, room: null })} className="flex-1 py-3 rounded-2xl border-2 border-gray-200 text-gray-600 text-sm font-semibold active:scale-95 transition-transform">Cancel</button>
                <button onClick={handleEditRoom} className="flex-1 py-3 rounded-2xl bg-blue-600 text-white text-sm font-semibold active:scale-95 transition-transform">Save Changes</button>
              </div>
            </div>
          </BottomSheet>

          {/* ── ADD STUDENT BOTTOM SHEET ── */}
        <BottomSheet
      open={addStudentSheet.open}
      onClose={() =>
        setAddStudentSheet({
          open: false,
          roomNumber: ""
        })
      }
      title={`Add Student - Room ${addStudentSheet.roomNumber}`}
    >
      <div className="space-y-3">
        {availableStudents.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-10">
      <Users
        size={48}
        className="text-gray-300 mb-3"
      />

      <p className="text-gray-500 font-medium">
        No Students Available
      </p>

      <p className="text-sm text-gray-400">
        All students are already allocated
      </p>
    </div>
        ) : (
          availableStudents.map((student) => (
          <div
      key={student.studentId}
      className="bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-100 rounded-2xl p-4 shadow-sm hover:shadow-md transition-all"
    >
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-3">

          <div className="bg-blue-100 p-3 rounded-xl">
            <GraduationCap
              size={22}
              className="text-blue-600"
            />
          </div>

          <div>
            <h3 className="font-bold text-gray-800 text-base">
              {student.studentName}
            </h3>

            <p className="text-sm text-gray-500">
              ID: {student.studentId}
            </p>

            <div className="flex gap-2 mt-2">
              <Chip
                size="small"
                label={student.year}
                color="primary"
              />

              <Chip
                size="small"
                label={student.department}
                color="success"
              />
            </div>
          </div>
        </div>

        <button
          onClick={() => allocateStudent(student)}
          className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-xl font-semibold shadow-sm"
        >
          Allocate
        </button>
      </div>
    </div>
          ))
        )}
      </div>
    </BottomSheet>
<BottomSheet
  open={moveStudentSheet.open}
  onClose={() =>
    setMoveStudentSheet({
      open: false,
      studentId: "",
      currentRoom: ""
    })
  }
  title="Move Student"
>
  <div className="space-y-3">

   {rooms.filter(
  r =>
    r.gender === roomGender &&
    r.roomNumber !== moveStudentSheet.currentRoom &&
    r.students.length < r.capacity
).length === 0 ? (

  <div className="text-center py-8">

    <DoorOpen
      size={48}
      className="mx-auto text-gray-300 mb-3"
    />

    <p className="font-semibold text-gray-600">
      No Rooms Available
    </p>

    <p className="text-sm text-gray-400">
      Every room is already full.
    </p>

  </div>

) : (

 rooms
  .filter(
    r =>
      r.gender === roomGender &&
      r.roomNumber !== moveStudentSheet.currentRoom &&
      r.students.length < r.capacity
  )
  .map(room => (

      <button
        key={room.roomNumber}
        onClick={() =>
          setSelectedNewRoom(room.roomNumber)
        }
        className={`w-full border rounded-xl p-4 text-left ${
          selectedNewRoom === room.roomNumber
            ? "border-blue-600 bg-blue-50"
            : "border-gray-200"
        }`}
      >
        <div className="font-semibold">
          Room {room.roomNumber}
        </div>

        <div className="text-sm text-gray-500">
          {room.students.length}/{room.capacity} Occupied
        </div>
      </button>

    ))

)}

    <button
      disabled={!selectedNewRoom}
      onClick={async () => {

        await changeStudentRoom(
          moveStudentSheet.studentId,
          selectedNewRoom
        );

        toast.success("Student Moved");

        setMoveStudentSheet({
          open: false,
          studentId: "",
          currentRoom: ""
        });

        loadRooms();

      }}
      className="w-full bg-blue-600 text-white rounded-xl py-3 disabled:bg-gray-300"
    >
      Move Student
    </button>
<button
  onClick={() =>
    setRejectSheet({
      open: false,
      id: "",
      type: ""
    })
  }
  className="flex-1 py-3 rounded-2xl border-2 border-gray-200 text-gray-600 text-sm font-semibold active:scale-95 transition-transform"
>
  Cancel
</button>
  </div>
</BottomSheet>
<BottomSheet
  open={removeDialog.open}
  onClose={() =>
    setRemoveDialog({
      open: false,
      studentId: "",
      studentName: ""
    })
  }
  title="Remove Student"
>
  <div className="space-y-4">

    <div className="bg-red-50 border border-red-200 rounded-xl p-4">
      <p className="font-semibold text-red-700">
        Remove {removeDialog.studentName} from this room?
      </p>

      <p className="text-sm text-gray-600 mt-2">
        The student will become unallocated and can be assigned to another room later.
      </p>
    </div>

    <div className="flex gap-3">

      <button
        onClick={() =>
          setRemoveDialog({
            open: false,
            studentId: "",
            studentName: ""
          })
        }
        className="flex-1 py-3 rounded-xl border"
      >
        Cancel
      </button>

      <button
        onClick={async () => {
          await removeStudentFromRoom(removeDialog.studentId);

          toast.success("Student Removed");

          setRemoveDialog({
            open: false,
            studentId: "",
            studentName: ""
          });

          loadRooms();
        }}
        className="flex-1 py-3 rounded-xl bg-red-600 text-white"
      >
        Remove
      </button>

    </div>

  </div>
</BottomSheet>
  
        </DashboardLayout>
      );
    }
