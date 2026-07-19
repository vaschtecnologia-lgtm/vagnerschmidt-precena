import React, { useState, useEffect } from "react";
import { Course, Student, Session, AttendanceStatus, Teacher, SystemOperator, ActivityLog, Institution } from "./types";
import { INITIAL_COURSES, INITIAL_STUDENTS, INITIAL_SESSIONS, INITIAL_TEACHERS } from "./mockData";
import Dashboard from "./components/Dashboard";
import CoursesTab from "./components/CoursesTab";
import StudentsTab from "./components/StudentsTab";
import AttendanceTab from "./components/AttendanceTab";
import ReportsTab from "./components/ReportsTab";
import TeachersTab from "./components/TeachersTab";
import EnrollmentsTab from "./components/EnrollmentsTab";
import SchedulesTab from "./components/SchedulesTab";
import { 
  GraduationCap, 
  BookOpen, 
  Users, 
  CheckCircle2, 
  FileText, 
  Layers, 
  Calendar, 
  RotateCcw, 
  Menu, 
  X,
  Sparkles,
  Award,
  Clock,
  Download,
  Upload,
  UserCheck,
  ShieldAlert,
  KeyRound,
  Lock,
  Eye,
  EyeOff,
  ChevronDown,
  Sun,
  Moon
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

export default function App() {
  // Theme state initialized from LocalStorage
  const [theme, setTheme] = useState<"light" | "dark" | null>(null);

  // Initialize theme from LocalStorage on mount to prevent any server-side mismatches
  useEffect(() => {
    const saved = localStorage.getItem("presence_tracker_theme") as "light" | "dark" | null;
    setTheme(saved === "dark" ? "dark" : "light");
  }, []);

  // Apply theme to DOM
  useEffect(() => {
    if (theme === null) return;
    const root = window.document.documentElement;
    if (theme === "dark") {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }
    localStorage.setItem("presence_tracker_theme", theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme(prev => (prev === "light" ? "dark" : "light"));
  };

  // Navigation states
  const [currentTab, setCurrentTab] = useState<string>("painel");
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  
  // Cross-tab direct parameter navigation states (e.g. from Dashboard click to Courses detail)
  const [selectedCourseIdParam, setSelectedCourseIdParam] = useState<string | null>(null);
  const [selectedStudentIdParam, setSelectedStudentIdParam] = useState<string | null>(null);

  // Database core states
  const [courses, setCourses] = useState<Course[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [sessions, setSessions] = useState<Session[]>([]);
  const [teachers, setTeachers] = useState<Teacher[]>([]);

  // System Operators & Security Settings
  const [operators, setOperators] = useState<SystemOperator[]>([]);
  const [adminPassword, setAdminPassword] = useState<string>("2020");
  const [activityLogs, setActivityLogs] = useState<ActivityLog[]>([]);
  const [activeOperatorId, setActiveOperatorId] = useState<string>("op_1");

  // Institution State
  const [institution, setInstitution] = useState<Institution>({
    name: "Presença Já Acadêmico",
    cep: "",
    street: "",
    number: "",
    complement: "",
    neighborhood: "",
    city: "",
    state: "",
    logo: ""
  });

  // Global Custom Dialog / Modal State for non-blocking iframe-friendly confirms & prompts
  const [customDialog, setCustomDialog] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    requirePassword?: boolean;
    passwordValue?: string;
    errorMsg?: string;
    onConfirm: (pwd?: string) => void;
    onCancel: () => void;
  } | null>(null);

  const showCustomDialog = (
    title: string,
    message: string,
    requirePassword: boolean,
    onConfirm: () => void
  ) => {
    setCustomDialog({
      isOpen: true,
      title,
      message,
      requirePassword,
      passwordValue: "",
      errorMsg: "",
      onConfirm: (pwd?: string) => {
        if (requirePassword) {
          if (pwd === adminPassword) {
            onConfirm();
            setCustomDialog(null);
          } else {
            setCustomDialog(prev => prev ? { ...prev, errorMsg: "Senha de segurança incorreta!" } : null);
          }
        } else {
          onConfirm();
          setCustomDialog(null);
        }
      },
      onCancel: () => setCustomDialog(null)
    });
  };

  // 1. LocalStorage Initialization on Mount
  useEffect(() => {
    const savedCourses = localStorage.getItem("presence_tracker_courses");
    const savedStudents = localStorage.getItem("presence_tracker_students");
    const savedSessions = localStorage.getItem("presence_tracker_sessions");
    const savedTeachers = localStorage.getItem("presence_tracker_teachers");
    const savedOperators = localStorage.getItem("presence_tracker_operators");
    const savedAdminPassword = localStorage.getItem("presence_tracker_admin_password");
    const savedLogs = localStorage.getItem("presence_tracker_activity_logs");
    const savedActiveOpId = localStorage.getItem("presence_tracker_active_operator_id");
    const savedInstitution = localStorage.getItem("presence_tracker_institution");

    if (savedInstitution) {
      setInstitution(JSON.parse(savedInstitution));
    } else {
      const defaultInstitution: Institution = {
        name: "Presença Já Acadêmico",
        cep: "",
        street: "",
        number: "",
        complement: "",
        neighborhood: "",
        city: "",
        state: "",
        logo: ""
      };
      setInstitution(defaultInstitution);
      localStorage.setItem("presence_tracker_institution", JSON.stringify(defaultInstitution));
    }

    if (savedAdminPassword) {
      setAdminPassword(savedAdminPassword);
    } else {
      localStorage.setItem("presence_tracker_admin_password", "2020");
    }

    if (savedOperators) {
      setOperators(JSON.parse(savedOperators));
    } else {
      const initialOperators: SystemOperator[] = [
        { id: "op_1", name: "Vagner Schmidt", username: "vagner.schmidt", email: "schmidtvagner@gmail.com", role: "Administrador", status: "Ativo" },
        { id: "op_2", name: "Ana Clara Silva", username: "ana.silva", email: "ana.clara@escola.br", role: "Secretário", status: "Ativo" },
        { id: "op_3", name: "Carlos Eduardo", username: "carlos.eduardo", email: "carlos.edu@escola.br", role: "Operador", status: "Ativo" }
      ];
      setOperators(initialOperators);
      localStorage.setItem("presence_tracker_operators", JSON.stringify(initialOperators));
    }

    if (savedLogs) {
      setActivityLogs(JSON.parse(savedLogs));
    } else {
      const initialLogs: ActivityLog[] = [
        {
          id: "log_1",
          timestamp: new Date(Date.now() - 3600000 * 2).toISOString(),
          operatorName: "Vagner Schmidt",
          operatorUsername: "vagner.schmidt",
          action: "Inicialização",
          details: "Sistema acadêmico iniciado com sucesso."
        },
        {
          id: "log_2",
          timestamp: new Date(Date.now() - 3600000).toISOString(),
          operatorName: "Ana Clara Silva",
          operatorUsername: "ana.silva",
          action: "Configuração",
          details: "Carregou dados iniciais de demonstração (cursos, alunos e professores)."
        }
      ];
      setActivityLogs(initialLogs);
      localStorage.setItem("presence_tracker_activity_logs", JSON.stringify(initialLogs));
    }

    if (savedActiveOpId) {
      setActiveOperatorId(savedActiveOpId);
    } else {
      setActiveOperatorId("op_1");
    }

    if (savedCourses && savedStudents && savedSessions && savedTeachers) {
      const parsedStudents = JSON.parse(savedStudents) as Student[];
      const parsedTeachers = JSON.parse(savedTeachers) as Teacher[];
      const sortedStudents = [...parsedStudents].sort((a, b) => a.name.localeCompare(b.name, "pt-BR", { sensitivity: "base" }));
      const sortedTeachers = [...parsedTeachers].sort((a, b) => a.name.localeCompare(b.name, "pt-BR", { sensitivity: "base" }));

      setCourses(JSON.parse(savedCourses));
      setStudents(sortedStudents);
      setSessions(JSON.parse(savedSessions));
      setTeachers(sortedTeachers);
    } else {
      // Seed initial Portuguese datasets on first opening
      const sortedStudents = [...INITIAL_STUDENTS].sort((a, b) => a.name.localeCompare(b.name, "pt-BR", { sensitivity: "base" }));
      const sortedTeachers = [...INITIAL_TEACHERS].sort((a, b) => a.name.localeCompare(b.name, "pt-BR", { sensitivity: "base" }));

      setCourses(INITIAL_COURSES);
      setStudents(sortedStudents);
      setSessions(INITIAL_SESSIONS);
      setTeachers(sortedTeachers);
      
      localStorage.setItem("presence_tracker_courses", JSON.stringify(INITIAL_COURSES));
      localStorage.setItem("presence_tracker_students", JSON.stringify(sortedStudents));
      localStorage.setItem("presence_tracker_sessions", JSON.stringify(INITIAL_SESSIONS));
      localStorage.setItem("presence_tracker_teachers", JSON.stringify(sortedTeachers));
    }
  }, []);

  // 2. Persist states in LocalStorage whenever any core state changes
  const saveState = (
    updatedCourses: Course[], 
    updatedStudents: Student[], 
    updatedSessions: Session[],
    updatedTeachers: Teacher[] = teachers
  ) => {
    const sortedStudents = [...updatedStudents].sort((a, b) => a.name.localeCompare(b.name, "pt-BR", { sensitivity: "base" }));
    const sortedTeachers = [...updatedTeachers].sort((a, b) => a.name.localeCompare(b.name, "pt-BR", { sensitivity: "base" }));

    setCourses(updatedCourses);
    setStudents(sortedStudents);
    setSessions(updatedSessions);
    setTeachers(sortedTeachers);
    localStorage.setItem("presence_tracker_courses", JSON.stringify(updatedCourses));
    localStorage.setItem("presence_tracker_students", JSON.stringify(sortedStudents));
    localStorage.setItem("presence_tracker_sessions", JSON.stringify(updatedSessions));
    localStorage.setItem("presence_tracker_teachers", JSON.stringify(sortedTeachers));
  };

  // 3. Reset database function
  const handleResetToDefaults = () => {
    showCustomDialog(
      "Restaurar Dados Padrão",
      "Deseja realmente restaurar os dados padrão? Todas as alterações personalizadas, operadores do sistema e senhas serão perdidas.",
      false,
      () => {
        const initialOperators: SystemOperator[] = [
          { id: "op_1", name: "Vagner Schmidt", username: "vagner.schmidt", email: "schmidtvagner@gmail.com", role: "Administrador", status: "Ativo" },
          { id: "op_2", name: "Ana Clara Silva", username: "ana.silva", email: "ana.clara@escola.br", role: "Secretário", status: "Ativo" },
          { id: "op_3", name: "Carlos Eduardo", username: "carlos.eduardo", email: "carlos.edu@escola.br", role: "Operador", status: "Ativo" }
        ];
        setOperators(initialOperators);
        setAdminPassword("2020");
        localStorage.setItem("presence_tracker_operators", JSON.stringify(initialOperators));
        localStorage.setItem("presence_tracker_admin_password", "2020");

        const defaultLogs: ActivityLog[] = [
          {
            id: `log_${Date.now()}`,
            timestamp: new Date().toISOString(),
            operatorName: "Sistema",
            operatorUsername: "sistema",
            action: "Restauração",
            details: "Banco de dados restaurado para as configurações originais de fábrica."
          }
        ];
        setActivityLogs(defaultLogs);
        localStorage.setItem("presence_tracker_activity_logs", JSON.stringify(defaultLogs));

        saveState(INITIAL_COURSES, INITIAL_STUDENTS, INITIAL_SESSIONS, INITIAL_TEACHERS);
        setCurrentTab("painel");
        setSelectedCourseIdParam(null);
        setSelectedStudentIdParam(null);
      }
    );
  };

  // Export database as JSON file for secure backup (including security elements)
  const handleExportBackup = () => {
    try {
      const backupData = {
        version: "1.2.0",
        timestamp: new Date().toISOString(),
        courses,
        students,
        sessions,
        teachers,
        operators,
        adminPassword,
        activityLogs,
        institution
      };
      
      const jsonString = `data:text/json;charset=utf-8,${encodeURIComponent(
        JSON.stringify(backupData, null, 2)
      )}`;
      const downloadAnchor = document.createElement("a");
      const dateStr = new Date().toISOString().split("T")[0];
      downloadAnchor.setAttribute("href", jsonString);
      downloadAnchor.setAttribute("download", `presenca_ja_backup_${dateStr}.json`);
      document.body.appendChild(downloadAnchor);
      downloadAnchor.click();
      downloadAnchor.remove();
      
      addActivityLog("Backup", "Exportou um arquivo JSON de backup completo do banco de dados.");
    } catch (error) {
      alert("Erro ao gerar o arquivo de backup. Por favor, tente novamente.");
    }
  };

  // Import database from a JSON backup file
  const handleImportBackup = (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileReader = new FileReader();
    const file = e.target.files?.[0];
    if (!file) return;

    fileReader.onload = (event) => {
      try {
        const parsed = JSON.parse(event.target?.result as string);
        
        if (!parsed || typeof parsed !== "object") {
          throw new Error("Formato de arquivo inválido.");
        }
        
        const importedCourses = Array.isArray(parsed.courses) ? parsed.courses : [];
        const importedStudents = Array.isArray(parsed.students) ? parsed.students : [];
        const importedSessions = Array.isArray(parsed.sessions) ? parsed.sessions : [];
        const importedTeachers = Array.isArray(parsed.teachers) ? parsed.teachers : [];
        const importedOperators = Array.isArray(parsed.operators) ? parsed.operators : [];
        const importedAdminPassword = typeof parsed.adminPassword === "string" ? parsed.adminPassword : "2020";
        const importedLogs = Array.isArray(parsed.activityLogs) ? parsed.activityLogs : [];
        const importedInstitution = parsed.institution && typeof parsed.institution === "object" ? parsed.institution : null;

        const confirmMsg = `Deseja realmente restaurar este backup?\nEsta ação irá substituir todos os dados atuais do aplicativo!\n\nDados encontrados no backup:\n- Cursos/Disciplinas: ${importedCourses.length}\n- Alunos: ${importedStudents.length}\n- Professores: ${importedTeachers.length}\n- Aulas Registradas: ${importedSessions.length}\n- Operadores do Sistema: ${importedOperators.length}\n\nClique em OK para confirmar e restaurar.`;

        showCustomDialog(
          "Restaurar Backup",
          confirmMsg,
          false,
          () => {
            setOperators(importedOperators.length > 0 ? importedOperators : [
              { id: "op_1", name: "Vagner Schmidt", username: "vagner.schmidt", email: "schmidtvagner@gmail.com", role: "Administrador", status: "Ativo" }
            ]);
            setAdminPassword(importedAdminPassword);
            localStorage.setItem("presence_tracker_operators", JSON.stringify(importedOperators));
            localStorage.setItem("presence_tracker_admin_password", importedAdminPassword);

            const finalLogs = importedLogs.length > 0 ? importedLogs : [
              {
                id: `log_import_${Date.now()}`,
                timestamp: new Date().toISOString(),
                operatorName: "Sistema",
                operatorUsername: "sistema",
                action: "Restauração",
                details: "Backup importado com sucesso substituindo os dados anteriores."
              }
            ];
            setActivityLogs(finalLogs);
            localStorage.setItem("presence_tracker_activity_logs", JSON.stringify(finalLogs));

            if (importedInstitution) {
              setInstitution(importedInstitution);
              localStorage.setItem("presence_tracker_institution", JSON.stringify(importedInstitution));
            }

            saveState(importedCourses, importedStudents, importedSessions, importedTeachers);
            alert("Backup restaurado com sucesso!");
            setCurrentTab("painel");
          }
        );
      } catch (err) {
        alert("Erro ao processar o arquivo de backup. Certifique-se de que é um arquivo JSON válido exportado anteriormente.");
      }
    };
    
    fileReader.readAsText(file);
    e.target.value = ""; // Reset value
  };

  // 4. Navigation handler (with option parameter support for cross-referencing)
  const handleNavigate = (tab: string, param?: string) => {
    setCurrentTab(tab);
    setIsMobileMenuOpen(false);
    
    if (tab === "cursos") {
      setSelectedCourseIdParam(param || null);
    } else if (tab === "alunos") {
      setSelectedStudentIdParam(param || null);
    }
  };

  // ==========================================
  // ACTIVITY LOGS ENGINE
  // ==========================================
  const addActivityLog = (action: string, details: string) => {
    const operator = operators.find(op => op.id === activeOperatorId && op.status === "Ativo") || operators.find(op => op.status === "Ativo") || operators[0];
    const newLog: ActivityLog = {
      id: `log_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
      timestamp: new Date().toISOString(),
      operatorName: operator ? operator.name : "Sistema",
      operatorUsername: operator ? operator.username : "sistema",
      action,
      details
    };
    setActivityLogs(prev => {
      const updated = [newLog, ...prev].slice(0, 100);
      localStorage.setItem("presence_tracker_activity_logs", JSON.stringify(updated));
      return updated;
    });
  };

  // ==========================================
  // SYSTEM OPERATORS & PASSWORD HANDLERS
  // ==========================================
  const handleAddOperator = (op: Omit<SystemOperator, "id">) => {
    const newOp: SystemOperator = {
      ...op,
      id: `op_${Date.now()}`
    };
    const updated = [...operators, newOp];
    setOperators(updated);
    localStorage.setItem("presence_tracker_operators", JSON.stringify(updated));
    addActivityLog("Cadastro", `Adicionou o operador do sistema "${op.name}" (@${op.username}) com nível ${op.role}.`);
  };

  const handleEditOperator = (edited: SystemOperator) => {
    const updated = operators.map(op => op.id === edited.id ? edited : op);
    setOperators(updated);
    localStorage.setItem("presence_tracker_operators", JSON.stringify(updated));
    addActivityLog("Edição", `Editou dados do operador do sistema "${edited.name}" (@${edited.username}).`);
  };

  const handleDeleteOperator = (opId: string) => {
    const op = operators.find(o => o.id === opId);
    const opName = op ? op.name : "Operador";
    
    showCustomDialog(
      "Confirmar Exclusão de Operador",
      `Deseja realmente excluir o operador de sistema "${opName}"?`,
      true,
      () => {
        const updated = operators.filter(o => o.id !== opId);
        setOperators(updated);
        localStorage.setItem("presence_tracker_operators", JSON.stringify(updated));
        addActivityLog("Exclusão", `Excluiu o operador do sistema "${opName}".`);
      }
    );
  };

  const handleChangeAdminPassword = (newPass: string) => {
    setAdminPassword(newPass);
    localStorage.setItem("presence_tracker_admin_password", newPass);
    addActivityLog("Segurança", "Alterou a senha de segurança de exclusão administrativa.");
  };

  // ==========================================
  // COURSE DATABASE MUTATORS
  // ==========================================
  const handleAddCourse = (courseData: Omit<Course, "id">) => {
    const newCourse: Course = {
      ...courseData,
      id: `c_${Date.now()}`
    };
    const updated = [...courses, newCourse];
    saveState(updated, students, sessions);
    addActivityLog("Cadastro", `Criou o curso/disciplina "${newCourse.name}".`);
  };

  const handleEditCourse = (edited: Course) => {
    const updated = courses.map(c => c.id === edited.id ? edited : c);
    saveState(updated, students, sessions);
    addActivityLog("Edição", `Editou o curso/disciplina "${edited.name}".`);
  };

  const handleDeleteCourse = (courseId: string) => {
    const course = courses.find(c => c.id === courseId);
    const courseName = course ? course.name : "Curso";
    
    showCustomDialog(
      "Confirmar Exclusão de Curso",
      `Deseja realmente excluir o curso "${courseName}"? Todas as aulas e matrículas associadas serão impactadas. Esta ação é irreversível.`,
      true,
      () => {
        // 1. Remove course
        const updatedCourses = courses.filter(c => c.id !== courseId);
        
        // 2. Un-enroll students belonging to this course
        const updatedStudents = students.map(student => ({
          ...student,
          courseIds: student.courseIds.filter(id => id !== courseId)
        }));

        // 3. Remove history of sessions relating to this course
        const updatedSessions = sessions.filter(session => session.courseId !== courseId);

        saveState(updatedCourses, updatedStudents, updatedSessions);
        addActivityLog("Exclusão", `Excluiu o curso/disciplina "${courseName}" e todos os registros de aula e matrículas associados.`);
      }
    );
  };

  // Multi-enroll students from Course Details Tab
  const handleUpdateCourseEnrollment = (courseId: string, studentIds: string[]) => {
    const course = courses.find(c => c.id === courseId);
    const courseName = course ? course.name : "Curso";
    const updatedStudents = students.map(student => {
      const isSelected = studentIds.includes(student.id);
      const isAlreadyEnrolled = student.courseIds.includes(courseId);

      if (isSelected && !isAlreadyEnrolled) {
        return { ...student, courseIds: [...student.courseIds, courseId] };
      } else if (!isSelected && isAlreadyEnrolled) {
        return { ...student, courseIds: student.courseIds.filter(id => id !== courseId) };
      }
      return student;
    });

    saveState(courses, updatedStudents, sessions);
    addActivityLog("Matrícula", `Atualizou em lote as matrículas de alunos no curso "${courseName}".`);
  };

  // ==========================================
  // STUDENT DATABASE MUTATORS
  // ==========================================
  const handleAddStudent = (studentData: Omit<Student, "id">) => {
    const newStudent: Student = {
      ...studentData,
      id: `s_${Date.now()}`
    };
    const updated = [...students, newStudent];
    saveState(courses, updated, sessions);
    addActivityLog("Cadastro", `Cadastrou o aluno "${newStudent.name}" (Matrícula: ${newStudent.registrationNumber}).`);
  };

  const handleEditStudent = (edited: Student) => {
    const updated = students.map(s => s.id === edited.id ? edited : s);
    saveState(courses, updated, sessions);
    addActivityLog("Edição", `Editou o perfil do aluno "${edited.name}".`);
  };

  const handleDeleteStudent = (studentId: string) => {
    const student = students.find(s => s.id === studentId);
    const studentName = student ? student.name : "Aluno";
    
    showCustomDialog(
      "Confirmar Exclusão de Aluno",
      `Deseja realmente remover o(a) aluno(a) "${studentName}"? Todos os seus registros de presença históricos serão excluídos permanentemente.`,
      true,
      () => {
        // 1. Remove student from directory
        const updatedStudents = students.filter(s => s.id !== studentId);
        
        // 2. Remove student record from historical attendance lists
        const updatedSessions = sessions.map(session => ({
          ...session,
          records: session.records.filter(r => r.studentId !== studentId)
        }));

        saveState(courses, updatedStudents, updatedSessions);
        addActivityLog("Exclusão", `Excluiu o aluno "${studentName}" e removeu seu histórico de presença de todas as aulas.`);
      }
    );
  };

  // Enroll single student in courses
  const handleEnrollStudentInCourses = (studentId: string, courseIds: string[]) => {
    const studentName = students.find(s => s.id === studentId)?.name || "Aluno";
    const updatedStudents = students.map(s => 
      s.id === studentId ? { ...s, courseIds } : s
    );
    saveState(courses, updatedStudents, sessions);
    addActivityLog("Matrícula", `Atualizou as matrículas do aluno "${studentName}".`);
  };

  // Add specific single enrollment
  const handleAddEnrollment = (studentId: string, courseId: string) => {
    const student = students.find(s => s.id === studentId);
    const course = courses.find(c => c.id === courseId);
    const updatedStudents = students.map(s => {
      if (s.id === studentId) {
        if (!s.courseIds.includes(courseId)) {
          return { ...s, courseIds: [...s.courseIds, courseId] };
        }
      }
      return s;
    });
    saveState(courses, updatedStudents, sessions);
    addActivityLog("Matrícula", `Matriculou o aluno "${student?.name || "Aluno"}" no curso "${course?.name || "Curso"}".`);
  };

  // Update/Transfer single enrollment
  const handleUpdateEnrollment = (studentId: string, oldCourseId: string, newCourseId: string) => {
    const student = students.find(s => s.id === studentId);
    const oldCourse = courses.find(c => c.id === oldCourseId);
    const newCourse = courses.find(c => c.id === newCourseId);
    const updatedStudents = students.map(s => {
      if (s.id === studentId) {
        const filtered = s.courseIds.filter(id => id !== oldCourseId);
        if (!filtered.includes(newCourseId)) {
          filtered.push(newCourseId);
        }
        return { ...s, courseIds: filtered };
      }
      return s;
    });
    saveState(courses, updatedStudents, sessions);
    addActivityLog("Matrícula", `Transferiu a matrícula de "${student?.name || "Aluno"}" de "${oldCourse?.name || "Curso Antigo"}" para "${newCourse?.name || "Curso Novo"}".`);
  };

  // Delete single enrollment
  const handleDeleteEnrollment = (studentId: string, courseId: string) => {
    const student = students.find(s => s.id === studentId);
    const course = courses.find(c => c.id === courseId);
    const studentName = student ? student.name : "Aluno";
    const courseName = course ? course.name : "Curso";
    
    showCustomDialog(
      "Confirmar Cancelamento de Matrícula",
      `Deseja realmente cancelar a matrícula de "${studentName}" no curso "${courseName}"?`,
      true,
      () => {
        const updatedStudents = students.map(s => {
          if (s.id === studentId) {
            return { ...s, courseIds: s.courseIds.filter(id => id !== courseId) };
          }
          return s;
        });
        saveState(courses, updatedStudents, sessions);
        addActivityLog("Exclusão", `Cancelou a matrícula de "${studentName}" no curso "${courseName}".`);
      }
    );
  };

  // ==========================================
  // TEACHER DATABASE MUTATORS
  // ==========================================
  const handleAddTeacher = (teacherData: Omit<Teacher, "id">) => {
    const newTeacher: Teacher = {
      ...teacherData,
      id: `t_${Date.now()}`
    };
    const updated = [...teachers, newTeacher];
    saveState(courses, students, sessions, updated);
    addActivityLog("Cadastro", `Adicionou o professor "${newTeacher.name}" (${newTeacher.subject}).`);
  };

  const handleEditTeacher = (edited: Teacher) => {
    const oldTeacher = teachers.find(t => t.id === edited.id);
    const oldName = oldTeacher ? oldTeacher.name : "";
    const updatedTeachers = teachers.map(t => t.id === edited.id ? edited : t);
    
    // Update course teacher names if they match the old name
    const updatedCourses = courses.map(c => {
      if (oldName && c.teacher === oldName) {
        return { ...c, teacher: edited.name };
      }
      return c;
    });

    saveState(updatedCourses, students, sessions, updatedTeachers);
    addActivityLog("Edição", `Editou o perfil do professor "${edited.name}".`);
  };

  const handleDeleteTeacher = (teacherId: string) => {
    const teacher = teachers.find(t => t.id === teacherId);
    const teacherName = teacher ? teacher.name : "Professor";
    
    showCustomDialog(
      "Confirmar Exclusão de Professor",
      `Deseja realmente excluir o(a) professor(a) "${teacherName}"? Ele(a) será desvinculado(a) de seus respectivos cursos.`,
      true,
      () => {
        // 1. Filter out from teachers list
        const updatedTeachers = teachers.filter(t => t.id !== teacherId);
        
        // 2. Clear teacher from affected courses (setting them back to empty or fallback string)
        const updatedCourses = courses.map(c => 
          c.teacher === teacherName ? { ...c, teacher: "Sem Professor" } : c
        );

        saveState(updatedCourses, students, sessions, updatedTeachers);
        addActivityLog("Exclusão", `Excluiu o professor "${teacherName}" e removeu-o das disciplinas associadas.`);
      }
    );
  };

  // ==========================================
  // ATTENDANCE SESSIONS MUTATORS
  // ==========================================
  const handleSaveSession = (newSession: Session) => {
    const course = courses.find(c => c.id === newSession.courseId);
    const updated = [newSession, ...sessions];
    saveState(courses, students, updated);
    addActivityLog("Presença", `Registrou a chamada da aula "${newSession.title}" no curso "${course?.name || "Curso"}".`);
  };

  const handleSaveMultipleSessions = (sessionsToSave: Session[]) => {
    const savedIds = new Set(sessionsToSave.map(s => s.id));
    const filteredExisting = sessions.filter(s => !savedIds.has(s.id));
    const updated = [...sessionsToSave, ...filteredExisting];
    saveState(courses, students, updated);
    addActivityLog("Presença", `Registrou chamadas em lote (${sessionsToSave.length} aulas processadas).`);
  };

  const handleUpdateSession = (updatedSession: Session) => {
    const course = courses.find(c => c.id === updatedSession.courseId);
    const updated = sessions.map(s => s.id === updatedSession.id ? updatedSession : s);
    saveState(courses, students, updated);
    addActivityLog("Presença", `Atualizou os registros de presença da aula "${updatedSession.title}" no curso "${course?.name || "Curso"}".`);
  };

  const handleDeleteSession = (sessionId: string) => {
    const session = sessions.find(s => s.id === sessionId);
    const sessionTitle = session ? session.title : "Aula";
    
    showCustomDialog(
      "Confirmar Exclusão de Aula",
      `Deseja realmente apagar a aula "${sessionTitle}" e todos os seus registros de presença? Esta ação é irreversível.`,
      true,
      () => {
        const updated = sessions.filter(s => s.id !== sessionId);
        saveState(courses, students, updated);
        addActivityLog("Exclusão", `Excluiu o registro de chamada da aula "${sessionTitle}".`);
      }
    );
  };

  const handleUpdateInstitution = (updated: Institution) => {
    setInstitution(updated);
    localStorage.setItem("presence_tracker_institution", JSON.stringify(updated));
    addActivityLog("Configuração", `Atualizou os dados cadastrais da instituição "${updated.name}".`);
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col md:flex-row antialiased">
      
      {/* SIDEBAR NAVIGATION PANEL (DESKTOP) */}
      <aside className="w-64 bg-slate-900 text-slate-300 flex-col justify-between hidden md:flex shrink-0 no-print">
        {/* Brand Header */}
        <div className="p-6 border-b border-slate-800">
          <div className="flex items-center gap-3">
            {institution.logo ? (
              <img src={institution.logo} alt="Logo" className="w-9 h-9 rounded-xl object-cover bg-white p-0.5 shadow-md" />
            ) : (
              <div className="w-9 h-9 bg-blue-600 rounded-xl flex items-center justify-center text-white shadow-md">
                <GraduationCap className="w-5 h-5" />
              </div>
            )}
            <div className="flex-1 min-w-0">
              <h1 className="text-sm font-bold font-display text-white tracking-wide uppercase truncate" title={institution.name || "Presença Já"}>
                {institution.name || "Presença Já"}
              </h1>
              <p className="text-[10px] text-slate-400 font-medium tracking-tight">Controle de Frequência</p>
            </div>
            {/* Botão de Alternância de Tema */}
            <button
              onClick={toggleTheme}
              className="p-1.5 hover:bg-slate-800 text-slate-400 hover:text-white rounded-lg transition-colors duration-150 flex items-center justify-center cursor-pointer"
              title={theme === "dark" ? "Mudar para Tema Claro" : "Mudar para Tema Escuro"}
            >
              {theme === "dark" ? <Sun className="w-4 h-4 text-yellow-400" /> : <Moon className="w-4 h-4 text-amber-400" />}
            </button>
          </div>
        </div>

        {/* Active Operator Selector */}
        <div className="px-6 py-4 border-b border-slate-800 bg-slate-950/20">
          <label className="text-[9px] font-bold text-slate-500 uppercase tracking-wider block mb-1.5">
            Operador Ativo (Auditoria)
          </label>
          <div className="relative">
            <select
              value={activeOperatorId}
              onChange={(e) => {
                setActiveOperatorId(e.target.value);
                localStorage.setItem("presence_tracker_active_operator_id", e.target.value);
              }}
              className="w-full bg-slate-800 border border-slate-700/60 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-blue-500 font-medium cursor-pointer appearance-none pr-8"
            >
              {operators.map(op => (
                <option key={op.id} value={op.id} disabled={op.status === "Inativo"}>
                  {op.name} ({op.role}){op.status === "Inativo" ? " - Inativo" : ""}
                </option>
              ))}
            </select>
            <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2 text-slate-400">
              <ChevronDown className="w-4 h-4" />
            </div>
          </div>
        </div>

        {/* Navigation Items */}
        <nav className="p-4 flex-1 space-y-1.5 mt-4">
          <button
            id="nav-tab-painel"
            onClick={() => handleNavigate("painel")}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-xs font-semibold tracking-wide transition-all duration-150 text-left ${
              currentTab === "painel"
                ? "bg-blue-600/90 text-white shadow-xs"
                : "hover:bg-slate-800 hover:text-slate-100"
            }`}
          >
            <Layers className="w-4 h-4" />
            Painel Geral
          </button>

          <button
            id="nav-tab-cursos"
            onClick={() => handleNavigate("cursos")}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-xs font-semibold tracking-wide transition-all duration-150 text-left ${
              currentTab === "cursos"
                ? "bg-blue-600/90 text-white shadow-xs"
                : "hover:bg-slate-800 hover:text-slate-100"
            }`}
          >
            <BookOpen className="w-4 h-4" />
            Cursos & Disciplinas
          </button>

          <button
            id="nav-tab-alunos"
            onClick={() => handleNavigate("alunos")}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-xs font-semibold tracking-wide transition-all duration-150 text-left ${
              currentTab === "alunos"
                ? "bg-blue-600/90 text-white shadow-xs"
                : "hover:bg-slate-800 hover:text-slate-100"
            }`}
          >
            <Users className="w-4 h-4" />
            Alunos & Turmas
          </button>

          <button
            id="nav-tab-matriculas"
            onClick={() => handleNavigate("matriculas")}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-xs font-semibold tracking-wide transition-all duration-150 text-left ${
              currentTab === "matriculas"
                ? "bg-blue-600/90 text-white shadow-xs"
                : "hover:bg-slate-800 hover:text-slate-100"
            }`}
          >
            <UserCheck className="w-4 h-4" />
            Controle de Matrículas
          </button>

          <button
            id="nav-tab-professores"
            onClick={() => handleNavigate("professores")}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-xs font-semibold tracking-wide transition-all duration-150 text-left ${
              currentTab === "professores"
                ? "bg-blue-600/90 text-white shadow-xs"
                : "hover:bg-slate-800 hover:text-slate-100"
            }`}
          >
            <Award className="w-4 h-4" />
            Professores
          </button>

          <button
            id="nav-tab-lancar"
            onClick={() => handleNavigate("lancar")}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-xs font-semibold tracking-wide transition-all duration-150 text-left ${
              currentTab === "lancar"
                ? "bg-blue-600/90 text-white shadow-xs"
                : "hover:bg-slate-800 hover:text-slate-100"
            }`}
          >
            <CheckCircle2 className="w-4 h-4" />
            Lançar Presença
          </button>

          <button
            id="nav-tab-horarios"
            onClick={() => handleNavigate("horarios")}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-xs font-semibold tracking-wide transition-all duration-150 text-left ${
              currentTab === "horarios"
                ? "bg-blue-600/90 text-white shadow-xs"
                : "hover:bg-slate-800 hover:text-slate-100"
            }`}
          >
            <Clock className="w-4 h-4" />
            Configuração de Horários
          </button>

          <button
            id="nav-tab-relatorios"
            onClick={() => handleNavigate("relatorios")}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-xs font-semibold tracking-wide transition-all duration-150 text-left ${
              currentTab === "relatorios"
                ? "bg-blue-600/90 text-white shadow-xs"
                : "hover:bg-slate-800 hover:text-slate-100"
            }`}
          >
            <FileText className="w-4 h-4" />
            Histórico & Relatórios
          </button>
        </nav>

        {/* Database Control Footer */}
        <div className="p-4 border-t border-slate-800 space-y-2">
          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={handleExportBackup}
              className="flex items-center justify-center gap-1.5 px-2 py-2 bg-slate-800 hover:bg-slate-700 border border-slate-700 hover:border-blue-700/50 text-slate-300 rounded-xl text-[10px] font-bold tracking-wider uppercase transition-all duration-150"
              title="Exportar Backup do Banco de Dados"
            >
              <Download className="w-3.5 h-3.5 text-blue-500" />
              Backup
            </button>
            <label className="flex items-center justify-center gap-1.5 px-2 py-2 bg-slate-800 hover:bg-slate-700 border border-slate-700 hover:border-blue-700/50 text-slate-300 rounded-xl text-[10px] font-bold tracking-wider uppercase cursor-pointer transition-all duration-150" title="Restaurar Backup do Banco de Dados">
              <Upload className="w-3.5 h-3.5 text-blue-500" />
              Importar
              <input
                type="file"
                accept=".json"
                onChange={handleImportBackup}
                className="hidden"
              />
            </label>
          </div>

          <button
            id="btn-factory-reset"
            onClick={handleResetToDefaults}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 bg-slate-800/45 hover:bg-rose-950/40 hover:text-rose-400 border border-slate-800 hover:border-rose-900 rounded-xl text-[10px] font-bold tracking-wider uppercase transition-all duration-150"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Restaurar Padrão
          </button>
          <div className="text-[10px] text-center text-slate-500 font-medium">
            Presença Já v1.1.0 • Off-line
          </div>
        </div>
      </aside>

      {/* MOBILE HEADER BAR & HAMBURGER */}
      <header className="bg-slate-900 text-white px-5 py-4 flex justify-between items-center md:hidden no-print">
        <div className="flex items-center gap-2.5">
          {institution.logo ? (
            <img src={institution.logo} alt="Logo" className="w-8 h-8 rounded-lg object-cover bg-white p-0.5" />
          ) : (
            <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center text-white">
              <GraduationCap className="w-4.5 h-4.5" />
            </div>
          )}
          <div>
            <span className="text-xs font-bold tracking-wider uppercase truncate max-w-[150px] inline-block align-middle">
              {institution.name || "Presença Já"}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* Botão de Alternância de Tema */}
          <button
            onClick={toggleTheme}
            className="p-1.5 hover:bg-slate-800 text-slate-400 hover:text-white rounded-lg transition-colors duration-150 flex items-center justify-center cursor-pointer"
            title={theme === "dark" ? "Mudar para Tema Claro" : "Mudar para Tema Escuro"}
          >
            {theme === "dark" ? <Sun className="w-4 h-4 text-yellow-400" /> : <Moon className="w-4 h-4 text-amber-400" />}
          </button>

          <button
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            className="text-slate-300 hover:text-white p-1.5 hover:bg-slate-800 rounded-lg transition-colors duration-150"
          >
            {isMobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </header>

      {/* MOBILE ACCORDION DRAWER OVERLAY */}
      {isMobileMenuOpen && (
        <div className="absolute inset-x-0 top-14 bg-slate-900 z-50 p-4 space-y-2 flex flex-col border-b border-slate-800 md:hidden no-print">
          {/* Mobile Active Operator Selector */}
          <div className="px-4 py-2 border-b border-slate-800 bg-slate-950/20 rounded-xl mb-2">
            <label className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
              Operador Ativo (Auditoria)
            </label>
            <div className="relative">
              <select
                value={activeOperatorId}
                onChange={(e) => {
                  setActiveOperatorId(e.target.value);
                  localStorage.setItem("presence_tracker_active_operator_id", e.target.value);
                }}
                className="w-full bg-slate-800 border border-slate-700/60 rounded-xl px-3 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-blue-500 font-medium cursor-pointer appearance-none pr-8"
              >
                {operators.map(op => (
                  <option key={op.id} value={op.id} disabled={op.status === "Inativo"}>
                    {op.name} ({op.role})
                  </option>
                ))}
              </select>
              <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2 text-slate-400 font-bold">
                <ChevronDown className="w-3.5 h-3.5" />
              </div>
            </div>
          </div>

          <button
            onClick={() => handleNavigate("painel")}
            className={`w-full py-2.5 px-4 rounded-xl text-xs font-semibold text-left transition-colors ${
              currentTab === "painel" ? "bg-blue-600 text-white" : "text-slate-300 hover:bg-slate-800"
            }`}
          >
            Painel Geral
          </button>
          <button
            onClick={() => handleNavigate("cursos")}
            className={`w-full py-2.5 px-4 rounded-xl text-xs font-semibold text-left transition-colors ${
              currentTab === "cursos" ? "bg-blue-600 text-white" : "text-slate-300 hover:bg-slate-800"
            }`}
          >
            Cursos & Disciplinas
          </button>
          <button
            onClick={() => handleNavigate("alunos")}
            className={`w-full py-2.5 px-4 rounded-xl text-xs font-semibold text-left transition-colors ${
              currentTab === "alunos" ? "bg-blue-600 text-white" : "text-slate-300 hover:bg-slate-800"
            }`}
          >
            Alunos & Turmas
          </button>
          <button
            onClick={() => handleNavigate("matriculas")}
            className={`w-full py-2.5 px-4 rounded-xl text-xs font-semibold text-left transition-colors ${
              currentTab === "matriculas" ? "bg-blue-600 text-white" : "text-slate-300 hover:bg-slate-800"
            }`}
          >
            Controle de Matrículas
          </button>
          <button
            onClick={() => handleNavigate("professores")}
            className={`w-full py-2.5 px-4 rounded-xl text-xs font-semibold text-left transition-colors ${
              currentTab === "professores" ? "bg-blue-600 text-white" : "text-slate-300 hover:bg-slate-800"
            }`}
          >
            Professores
          </button>
          <button
            onClick={() => handleNavigate("lancar")}
            className={`w-full py-2.5 px-4 rounded-xl text-xs font-semibold text-left transition-colors ${
              currentTab === "lancar" ? "bg-blue-600 text-white" : "text-slate-300 hover:bg-slate-800"
            }`}
          >
            Lançar Presença
          </button>
          <button
            onClick={() => handleNavigate("horarios")}
            className={`w-full py-2.5 px-4 rounded-xl text-xs font-semibold text-left transition-colors ${
              currentTab === "horarios" ? "bg-blue-600 text-white" : "text-slate-300 hover:bg-slate-800"
            }`}
          >
            Configuração de Horários
          </button>
          <button
            onClick={() => handleNavigate("relatorios")}
            className={`w-full py-2.5 px-4 rounded-xl text-xs font-semibold text-left transition-colors ${
              currentTab === "relatorios" ? "bg-blue-600 text-white" : "text-slate-300 hover:bg-slate-800"
            }`}
          >
            Histórico & Relatórios
          </button>

          <div className="pt-2 border-t border-slate-800 flex flex-col gap-2">
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={handleExportBackup}
                className="flex items-center justify-center gap-1.5 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-[10px] font-bold uppercase tracking-wider transition-colors"
              >
                <Download className="w-3.5 h-3.5 text-blue-500" /> Exportar JSON
              </button>
              <label className="flex items-center justify-center gap-1.5 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-[10px] font-bold uppercase tracking-wider cursor-pointer transition-colors">
                <Upload className="w-3.5 h-3.5 text-blue-500" /> Importar JSON
                <input
                  type="file"
                  accept=".json"
                  onChange={handleImportBackup}
                  className="hidden"
                />
              </label>
            </div>
            
            <button
              onClick={handleResetToDefaults}
              className="w-full py-2 bg-slate-800/50 hover:bg-rose-950/40 text-rose-400 rounded-xl text-[10px] font-bold tracking-wider uppercase transition-colors"
            >
              Restaurar Dados Originais
            </button>
          </div>
        </div>
      )}

      {/* CORE CONTENT SWITCHBOARD */}
      <main className="flex-1 p-6 md:p-10 max-w-7xl mx-auto w-full overflow-y-auto">
        <AnimatePresence mode="wait">
          <motion.div
            key={currentTab}
            initial={{ opacity: 0, y: 5 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -5 }}
            transition={{ duration: 0.15 }}
            className="h-full"
          >
            {currentTab === "painel" && (
              <Dashboard 
                courses={courses} 
                students={students} 
                sessions={sessions}
                operators={operators}
                adminPassword={adminPassword}
                activityLogs={activityLogs}
                institution={institution}
                onUpdateInstitution={handleUpdateInstitution}
                onNavigate={handleNavigate}
                onAddOperator={handleAddOperator}
                onEditOperator={handleEditOperator}
                onDeleteOperator={handleDeleteOperator}
                onChangeAdminPassword={handleChangeAdminPassword}
              />
            )}

            {currentTab === "cursos" && (
              <CoursesTab
                courses={courses}
                students={students}
                sessions={sessions}
                teachers={teachers}
                institution={institution}
                onAddCourse={handleAddCourse}
                onEditCourse={handleEditCourse}
                onDeleteCourse={handleDeleteCourse}
                onUpdateEnrollment={handleUpdateCourseEnrollment}
                selectedCourseIdParam={selectedCourseIdParam}
                onClearParam={() => setSelectedCourseIdParam(null)}
              />
            )}

            {currentTab === "alunos" && (
              <StudentsTab
                students={students}
                courses={courses}
                sessions={sessions}
                institution={institution}
                onAddStudent={handleAddStudent}
                onEditStudent={handleEditStudent}
                onDeleteStudent={handleDeleteStudent}
                onEnrollStudentInCourses={handleEnrollStudentInCourses}
                selectedStudentIdParam={selectedStudentIdParam}
                onClearParam={() => setSelectedStudentIdParam(null)}
              />
            )}

            {currentTab === "matriculas" && (
              <EnrollmentsTab
                students={students}
                courses={courses}
                onAddEnrollment={handleAddEnrollment}
                onUpdateEnrollment={handleUpdateEnrollment}
                onDeleteEnrollment={handleDeleteEnrollment}
              />
            )}

            {currentTab === "professores" && (
              <TeachersTab
                teachers={teachers}
                courses={courses}
                institution={institution}
                onAddTeacher={handleAddTeacher}
                onEditTeacher={handleEditTeacher}
                onDeleteTeacher={handleDeleteTeacher}
              />
            )}

            {currentTab === "lancar" && (
              <AttendanceTab
                courses={courses}
                students={students}
                sessions={sessions}
                institution={institution}
                onSaveSession={handleSaveSession}
                onSaveMultipleSessions={handleSaveMultipleSessions}
                onNavigate={handleNavigate}
              />
            )}

            {currentTab === "horarios" && (
              <SchedulesTab
                courses={courses}
                onEditCourse={handleEditCourse}
              />
            )}

            {currentTab === "relatorios" && (
              <ReportsTab
                courses={courses}
                students={students}
                sessions={sessions}
                institution={institution}
                onUpdateSession={handleUpdateSession}
                onDeleteSession={handleDeleteSession}
              />
            )}
          </motion.div>
        </AnimatePresence>
      </main>

      {/* CUSTOM DIALOG MODAL */}
      <AnimatePresence>
        {customDialog && (
          <div className="fixed inset-0 bg-slate-900/65 backdrop-blur-xs flex items-center justify-center p-4 z-50">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              transition={{ duration: 0.15 }}
              className="bg-white rounded-2xl shadow-xl border border-slate-100 max-w-md w-full overflow-hidden"
            >
              <div className="p-6 border-b border-slate-50 flex justify-between items-center bg-slate-50/50">
                <h3 className="text-sm font-bold font-display text-slate-900 flex items-center gap-2">
                  <ShieldAlert className="w-5 h-5 text-rose-500 shrink-0" />
                  {customDialog.title}
                </h3>
                <button
                  onClick={customDialog.onCancel}
                  className="p-1 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-6 space-y-4">
                <p className="text-xs text-slate-600 font-medium leading-relaxed whitespace-pre-line">
                  {customDialog.message}
                </p>

                {customDialog.requirePassword && (
                  <div className="space-y-1.5 pt-2">
                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">
                      Senha Administrativa de Segurança
                    </label>
                    <div className="relative">
                      <input
                        type="password"
                        value={customDialog.passwordValue || ""}
                        onChange={(e) => {
                          const val = e.target.value;
                          setCustomDialog(prev => prev ? { ...prev, passwordValue: val, errorMsg: "" } : null);
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            customDialog.onConfirm(customDialog.passwordValue);
                          }
                        }}
                        placeholder="Digite a senha (padrão: 2020)"
                        className="w-full px-3.5 py-2 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-rose-500 pr-10 uppercase font-mono tracking-widest"
                        autoFocus
                      />
                      <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none text-slate-400">
                        <KeyRound className="w-4 h-4" />
                      </div>
                    </div>
                    {customDialog.errorMsg && (
                      <p className="text-[10px] font-bold text-rose-500 uppercase">
                        {customDialog.errorMsg}
                      </p>
                    )}
                  </div>
                )}
              </div>

              <div className="p-4 bg-slate-50 border-t border-slate-100 flex justify-end gap-2">
                <button
                  onClick={customDialog.onCancel}
                  className="px-4 py-2 border border-slate-200 text-slate-500 hover:bg-slate-100 rounded-xl text-xs font-bold uppercase transition-colors"
                >
                  Cancelar
                </button>
                <button
                  onClick={() => customDialog.onConfirm(customDialog.passwordValue)}
                  className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold uppercase transition-colors shadow-xs"
                >
                  Confirmar
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
}
