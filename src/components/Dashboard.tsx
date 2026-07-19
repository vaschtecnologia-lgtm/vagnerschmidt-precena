import React, { useState, useEffect } from "react";
import { Course, Student, Session, AttendanceStatus, SystemOperator, ActivityLog, Institution } from "../types";
import { 
  BookOpen, 
  Users, 
  CheckCircle2, 
  AlertTriangle, 
  ArrowRight, 
  GraduationCap, 
  TrendingUp, 
  Search, 
  Cake, 
  Gift, 
  Calendar,
  Lock,
  Shield,
  UserPlus,
  Edit3,
  Trash2,
  Key,
  Eye,
  EyeOff,
  UserCheck,
  X,
  Clock,
  Building,
  Upload,
  Check
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

interface DashboardProps {
  courses: Course[];
  students: Student[];
  sessions: Session[];
  operators: SystemOperator[];
  adminPassword: string;
  activityLogs: ActivityLog[];
  institution: Institution;
  onUpdateInstitution: (institution: Institution) => void;
  onNavigate: (tab: string, param?: string) => void;
  onAddOperator: (operator: Omit<SystemOperator, "id">) => void;
  onEditOperator: (operator: SystemOperator) => void;
  onDeleteOperator: (id: string) => void;
  onChangeAdminPassword: (newPassword: string) => void;
}

export default function Dashboard({ 
  courses, 
  students, 
  sessions, 
  operators,
  adminPassword,
  activityLogs,
  institution,
  onUpdateInstitution,
  onNavigate,
  onAddOperator,
  onEditOperator,
  onDeleteOperator,
  onChangeAdminPassword
}: DashboardProps) {
  // Institution states
  const [instName, setInstName] = useState(institution.name || "");
  const [instCnpj, setInstCnpj] = useState(institution.cnpj || "");
  const [instCep, setInstCep] = useState(institution.cep || "");
  const [instStreet, setInstStreet] = useState(institution.street || "");
  const [instNumber, setInstNumber] = useState(institution.number || "");
  const [instComplement, setInstComplement] = useState(institution.complement || "");
  const [instNeighborhood, setInstNeighborhood] = useState(institution.neighborhood || "");
  const [instCity, setInstCity] = useState(institution.city || "");
  const [instState, setInstState] = useState(institution.state || "");
  const [instLogo, setInstLogo] = useState(institution.logo || "");
  const [instSponsor1Name, setInstSponsor1Name] = useState(institution.sponsor1Name || "");
  const [instSponsor1Logo, setInstSponsor1Logo] = useState(institution.sponsor1Logo || "");
  const [instSponsor2Name, setInstSponsor2Name] = useState(institution.sponsor2Name || "");
  const [instSponsor2Logo, setInstSponsor2Logo] = useState(institution.sponsor2Logo || "");
  const [instSponsor3Name, setInstSponsor3Name] = useState(institution.sponsor3Name || "");
  const [instSponsor3Logo, setInstSponsor3Logo] = useState(institution.sponsor3Logo || "");
  const [loadingInstCep, setLoadingInstCep] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  // Sync state when institution changes in parent
  useEffect(() => {
    setInstName(institution.name || "");
    setInstCnpj(institution.cnpj || "");
    setInstCep(institution.cep || "");
    setInstStreet(institution.street || "");
    setInstNumber(institution.number || "");
    setInstComplement(institution.complement || "");
    setInstNeighborhood(institution.neighborhood || "");
    setInstCity(institution.city || "");
    setInstState(institution.state || "");
    setInstLogo(institution.logo || "");
    setInstSponsor1Name(institution.sponsor1Name || "");
    setInstSponsor1Logo(institution.sponsor1Logo || "");
    setInstSponsor2Name(institution.sponsor2Name || "");
    setInstSponsor2Logo(institution.sponsor2Logo || "");
    setInstSponsor3Name(institution.sponsor3Name || "");
    setInstSponsor3Logo(institution.sponsor3Logo || "");
  }, [institution]);

  // Automatic CEP Search for Institution
  const handleInstCepSearch = async (cepValue: string) => {
    const cleanedCep = cepValue.replace(/\D/g, "");
    if (cleanedCep.length === 8) {
      setLoadingInstCep(true);
      try {
        const response = await fetch(`https://viacep.com.br/ws/${cleanedCep}/json/`);
        const data = await response.json();
        if (data.erro) {
          alert("CEP da instituição não encontrado.");
        } else {
          setInstStreet(data.logradouro || "");
          setInstNeighborhood(data.bairro || "");
          setInstCity(data.localidade || "");
          setInstState(data.uf || "");
        }
      } catch (error) {
        console.error("Erro ao buscar CEP da instituição:", error);
      } finally {
        setLoadingInstCep(false);
      }
    }
  };

  const handleInstCepChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    let value = e.target.value;
    value = value.replace(/\D/g, "");
    if (value.length > 8) value = value.slice(0, 8);
    if (value.length > 5) {
      value = value.slice(0, 5) + "-" + value.slice(5);
    }
    setInstCep(value);
    if (value.replace(/\D/g, "").length === 8) {
      handleInstCepSearch(value);
    }
  };

  // Logo file upload handler
  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 2 * 1024 * 1024) {
        alert("A imagem selecionada é muito grande. O tamanho máximo permitido é de 2MB.");
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        setInstLogo(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  // Reusable sponsor logo file upload handler
  const handleSponsorLogoUpload = (e: React.ChangeEvent<HTMLInputElement>, setLogoFn: (logo: string) => void) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 2 * 1024 * 1024) {
        alert("A imagem selecionada é muito grande. O tamanho máximo permitido é de 2MB.");
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        setLogoFn(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  // Handle saving institution registration
  const handleSaveInstitution = (e: React.FormEvent) => {
    e.preventDefault();
    if (!instName.trim()) {
      alert("Por favor, preencha o nome da instituição.");
      return;
    }
    onUpdateInstitution({
      name: instName.toUpperCase().trim(),
      cnpj: instCnpj.toUpperCase().trim() || undefined,
      cep: instCep.trim(),
      street: instStreet.toUpperCase().trim(),
      number: instNumber.toUpperCase().trim(),
      complement: instComplement.toUpperCase().trim() || undefined,
      neighborhood: instNeighborhood.toUpperCase().trim(),
      city: instCity.toUpperCase().trim(),
      state: instState.toUpperCase().trim(),
      logo: instLogo || undefined,
      sponsor1Name: instSponsor1Name.trim() || undefined,
      sponsor1Logo: instSponsor1Logo || undefined,
      sponsor2Name: instSponsor2Name.trim() || undefined,
      sponsor2Logo: instSponsor2Logo || undefined,
      sponsor3Name: instSponsor3Name.trim() || undefined,
      sponsor3Logo: instSponsor3Logo || undefined
    });
    setSaveSuccess(true);
    setTimeout(() => setSaveSuccess(false), 4000);
  };

  // System Operators states
  const [isOpModalOpen, setIsOpModalOpen] = useState(false);
  const [editingOp, setEditingOp] = useState<SystemOperator | null>(null);
  
  // Operator Form states
  const [opName, setOpName] = useState("");
  const [opEmail, setOpEmail] = useState("");
  const [opUsername, setOpUsername] = useState("");
  const [opRole, setOpRole] = useState<SystemOperator["role"]>("Operador");
  const [opStatus, setOpStatus] = useState<SystemOperator["status"]>("Ativo");

  // Password Changer states
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [newPasswordInput, setNewPasswordInput] = useState("");
  const [confirmPasswordInput, setConfirmPasswordInput] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [passwordSuccess, setPasswordSuccess] = useState("");

  const handleOpenAddOp = () => {
    setOpName("");
    setOpEmail("");
    setOpUsername("");
    setOpRole("Operador");
    setOpStatus("Ativo");
    setEditingOp(null);
    setIsOpModalOpen(true);
  };

  const handleOpenEditOp = (op: SystemOperator) => {
    setOpName(op.name);
    setOpEmail(op.email);
    setOpUsername(op.username);
    setOpRole(op.role);
    setOpStatus(op.status);
    setEditingOp(op);
    setIsOpModalOpen(true);
  };

  const handleOpSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!opName || !opUsername || !opEmail) {
      alert("Por favor, preencha todos os campos obrigatórios.");
      return;
    }

    if (editingOp) {
      onEditOperator({
        ...editingOp,
        name: opName.toUpperCase().trim(),
        email: opEmail.toUpperCase().trim(),
        username: opUsername.toLowerCase().replace(/[^a-z0-9._-]/g, ""),
        role: opRole,
        status: opStatus
      });
    } else {
      onAddOperator({
        name: opName.toUpperCase().trim(),
        email: opEmail.toUpperCase().trim(),
        username: opUsername.toLowerCase().replace(/[^a-z0-9._-]/g, ""),
        role: opRole,
        status: opStatus
      });
    }

    setIsOpModalOpen(false);
  };

  const handlePasswordChangeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError("");
    setPasswordSuccess("");

    if (!newPasswordInput) {
      setPasswordError("A nova senha não pode ser vazia.");
      return;
    }

    if (newPasswordInput.length < 4) {
      setPasswordError("A senha deve conter pelo menos 4 caracteres.");
      return;
    }

    if (newPasswordInput !== confirmPasswordInput) {
      setPasswordError("As senhas não coincidem.");
      return;
    }

    onChangeAdminPassword(newPasswordInput);
    setPasswordSuccess("Senha de exclusão atualizada com sucesso!");
    setNewPasswordInput("");
    setConfirmPasswordInput("");

    // Automatically hide success alert after 4 seconds
    setTimeout(() => {
      setPasswordSuccess("");
    }, 4000);
  };
  // 1. Calculate general statistics
  const totalCourses = courses.length;
  const totalStudents = students.length;

  // Calculate total sessions and overall attendance rate
  let totalRecords = 0;
  let totalPresents = 0;
  let totalJustified = 0;

  sessions.forEach(s => {
    s.records.forEach(r => {
      totalRecords++;
      if (r.status === AttendanceStatus.PRESENT) {
        totalPresents++;
      } else if (r.status === AttendanceStatus.JUSTIFIED) {
        totalJustified++;
      }
    });
  });

  // Overall attendance rate (excluding justified, or count justified as present? Typically justified is neutral or counts as present/excused. Let's count present / total)
  const averageAttendance = totalRecords > 0 
    ? Math.round(((totalPresents + totalJustified) / totalRecords) * 100) 
    : 100;

  // 2. Calculate statistics per student to find students at risk (< 75% attendance)
  // Student risk is active courses' average attendance
  const studentsWithStats = students.map(student => {
    const studentSessions = sessions.filter(s => 
      s.records.some(r => r.studentId === student.id)
    );
    
    let studentPresent = 0;
    let studentJustified = 0;
    let studentTotal = 0;

    studentSessions.forEach(s => {
      const record = s.records.find(r => r.studentId === student.id);
      if (record) {
        studentTotal++;
        if (record.status === AttendanceStatus.PRESENT) {
          studentPresent++;
        } else if (record.status === AttendanceStatus.JUSTIFIED) {
          studentJustified++;
        }
      }
    });

    const rate = studentTotal > 0 
      ? Math.round(((studentPresent + studentJustified) / studentTotal) * 100) 
      : 100;

    return {
      student,
      rate,
      totalClasses: studentTotal,
      absences: studentTotal - (studentPresent + studentJustified)
    };
  });

  const studentsAtRisk = studentsWithStats.filter(s => s.totalClasses > 0 && s.rate < 75);

  // 3. Attendance statistics per course
  const coursesWithStats = courses.map(course => {
    const courseSessions = sessions.filter(s => s.courseId === course.id);
    
    let presents = 0;
    let total = 0;
    let justified = 0;

    courseSessions.forEach(s => {
      s.records.forEach(r => {
        total++;
        if (r.status === AttendanceStatus.PRESENT) {
          presents++;
        } else if (r.status === AttendanceStatus.JUSTIFIED) {
          justified++;
        }
      });
    });

    const rate = total > 0 ? Math.round(((presents + justified) / total) * 100) : 100;
    const enrolledCount = students.filter(s => s.courseIds.includes(course.id)).length;

    return {
      course,
      rate,
      sessionCount: courseSessions.length,
      enrolledCount
    };
  });

  // Calculate birthday students of the current month
  const currentMonthNum = String(new Date().getMonth() + 1).padStart(2, "0");
  const monthNamesPT = [
    "Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho",
    "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"
  ];
  const currentMonthName = monthNamesPT[new Date().getMonth()];

  const birthdayStudents = students
    .filter(student => {
      if (!student.birthDate) return false;
      const parts = student.birthDate.split("-");
      if (parts.length < 2) return false;
      const month = parts[1]; // "MM"
      return month === currentMonthNum;
    })
    .map(student => {
      const parts = student.birthDate!.split("-");
      const day = parseInt(parts[2], 10);
      const birthYear = parseInt(parts[0], 10);
      const turningAge = !isNaN(birthYear) ? new Date().getFullYear() - birthYear : undefined;
      return {
        student,
        day,
        turningAge
      };
    })
    .sort((a, b) => a.day - b.day);

  return (
    <div className="space-y-8">
      {/* Welcome & Time Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold font-display tracking-tight text-slate-900">
            Painel de Controle de Presenças
          </h1>
          <p className="text-slate-500 mt-1 text-sm">
            Monitore a frequência dos alunos, identifique casos de risco e gerencie as aulas.
          </p>
        </div>
        <div className="flex flex-col sm:flex-row gap-3 no-print w-full sm:w-auto">
          <button
            id="btn-quick-record"
            onClick={() => onNavigate("lancar")}
            className="flex items-center justify-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl shadow-sm text-sm font-medium transition-colors duration-150 w-full sm:w-auto"
          >
            <CheckCircle2 className="w-4 h-4" />
            Lançar Presença
          </button>
          <button
            id="btn-quick-student"
            onClick={() => onNavigate("alunos")}
            className="flex items-center justify-center gap-2 px-4 py-2.5 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 rounded-xl shadow-sm text-sm font-medium transition-colors duration-150 w-full sm:w-auto"
          >
            <Users className="w-4 h-4" />
            Novo Aluno
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {/* KPI 1: Courses */}
        <div className="bg-white border border-slate-100 rounded-2xl p-6 shadow-xs flex items-center justify-between">
          <div className="space-y-2">
            <p className="text-sm font-medium text-slate-500">Cursos Ativos</p>
            <h3 className="text-3xl font-bold font-display text-slate-900">{totalCourses}</h3>
            <button 
              onClick={() => onNavigate("cursos")} 
              className="text-xs font-medium text-blue-600 hover:text-blue-700 flex items-center gap-1 transition-colors mt-2"
            >
              Ver todos os cursos <ArrowRight className="w-3 h-3" />
            </button>
          </div>
          <div className="w-12 h-12 bg-slate-50 rounded-xl flex items-center justify-center text-slate-600">
            <BookOpen className="w-6 h-6" />
          </div>
        </div>

        {/* KPI 2: Students */}
        <div className="bg-white border border-slate-100 rounded-2xl p-6 shadow-xs flex items-center justify-between">
          <div className="space-y-2">
            <p className="text-sm font-medium text-slate-500">Total de Alunos</p>
            <h3 className="text-3xl font-bold font-display text-slate-900">{totalStudents}</h3>
            <button 
              onClick={() => onNavigate("alunos")} 
              className="text-xs font-medium text-blue-600 hover:text-blue-700 flex items-center gap-1 transition-colors mt-2"
            >
              Gerenciar alunos <ArrowRight className="w-3 h-3" />
            </button>
          </div>
          <div className="w-12 h-12 bg-slate-50 rounded-xl flex items-center justify-center text-slate-600">
            <GraduationCap className="w-6 h-6" />
          </div>
        </div>

        {/* KPI 3: Average Attendance */}
        <div className="bg-white border border-slate-100 rounded-2xl p-6 shadow-xs flex items-center justify-between">
          <div className="space-y-2">
            <p className="text-sm font-medium text-slate-500">Frequência Geral</p>
            <div className="flex items-baseline gap-2">
              <h3 className="text-3xl font-bold font-display text-slate-900">{averageAttendance}%</h3>
              <span className="text-xs text-blue-600 font-medium flex items-center gap-0.5">
                <TrendingUp className="w-3 h-3" /> Justificadas inclusas
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-1">Total de {sessions.length} aulas registradas</p>
          </div>
          <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${averageAttendance >= 85 ? 'bg-blue-50 text-blue-600' : 'bg-amber-50 text-amber-600'}`}>
            <CheckCircle2 className="w-6 h-6" />
          </div>
        </div>

        {/* KPI 4: Students at Risk */}
        <div className="bg-white border border-slate-100 rounded-2xl p-6 shadow-xs flex items-center justify-between">
          <div className="space-y-2">
            <p className="text-sm font-medium text-slate-500">Alunos em Risco (&lt;75%)</p>
            <h3 className="text-3xl font-bold font-display text-rose-600">{studentsAtRisk.length}</h3>
            <p className="text-xs text-slate-400 mt-1">Frequência crítica nas matérias</p>
          </div>
          <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${studentsAtRisk.length > 0 ? 'bg-rose-50 text-rose-500 animate-pulse' : 'bg-slate-50 text-slate-400'}`}>
            <AlertTriangle className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* Graphical Analytics & Alert System */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Course Frequencies Visual Chart */}
        <div className="bg-white border border-slate-100 rounded-2xl p-6 shadow-xs lg:col-span-2">
          <div className="flex justify-between items-center mb-6">
            <div>
              <h3 className="text-lg font-bold text-slate-900 font-display">Aproveitamento de Presença por Curso</h3>
              <p className="text-xs text-slate-400 mt-0.5">Taxa de presença acumulada incluindo justificativas aceitas.</p>
            </div>
          </div>
          
          <div className="space-y-5">
            {coursesWithStats.map(({ course, rate, enrolledCount, sessionCount }, idx) => (
              <div key={course.id} className="space-y-2">
                <div className="flex justify-between text-xs font-medium">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 bg-blue-600 rounded-full"></span>
                    <span className="text-slate-700 font-medium truncate max-w-xs md:max-w-md">{course.name}</span>
                  </div>
                  <div className="text-slate-500">
                    <span className="text-slate-900 font-semibold">{rate}%</span>
                    <span className="mx-1.5">•</span>
                    <span>{enrolledCount} {enrolledCount === 1 ? 'aluno' : 'alunos'}</span>
                    <span className="mx-1.5">•</span>
                    <span>{sessionCount} {sessionCount === 1 ? 'aula' : 'aulas'}</span>
                  </div>
                </div>
                {/* Visual Bar */}
                <div className="w-full h-3 bg-slate-100 rounded-full overflow-hidden">
                  <motion.div 
                    initial={{ width: 0 }}
                    animate={{ width: `${rate}%` }}
                    transition={{ duration: 0.8, delay: idx * 0.1 }}
                    className={`h-full rounded-full ${
                      rate >= 85 ? 'bg-blue-500' : rate >= 75 ? 'bg-amber-500' : 'bg-rose-500'
                    }`}
                  />
                </div>
              </div>
            ))}

            {courses.length === 0 && (
              <div className="text-center py-8 text-slate-400 text-sm">
                Nenhum curso cadastrado para exibir gráficos.
              </div>
            )}
          </div>
        </div>

        {/* Alarm & Alert Panel (Students at Risk list) */}
        <div className="bg-white border border-slate-100 rounded-2xl p-6 shadow-xs">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-lg font-bold text-slate-900 font-display">Alerta de Frequência</h3>
            <span className="px-2 py-0.5 bg-rose-50 text-rose-600 text-[10px] font-bold tracking-wider uppercase rounded-full">Alunos em Risco</span>
          </div>

          <div className="divide-y divide-slate-100 max-h-[280px] overflow-y-auto pr-1">
            {studentsAtRisk.map(({ student, rate, absences, totalClasses }) => (
              <div 
                key={student.id} 
                className="py-3 flex items-center justify-between hover:bg-slate-50/50 rounded-lg px-2 -mx-2 transition-colors duration-150 cursor-pointer"
                onClick={() => onNavigate("alunos", student.id)}
              >
                <div className="space-y-1 truncate pr-2">
                  <p className="text-sm font-semibold text-slate-800 truncate">{student.name}</p>
                  <p className="text-xs text-slate-400 font-mono">{student.registrationNumber}</p>
                </div>
                <div className="text-right shrink-0">
                  <p className="text-sm font-bold text-rose-600 font-mono">{rate}%</p>
                  <p className="text-[10px] text-slate-400">
                    {absences} {absences === 1 ? 'falta' : 'faltas'} em {totalClasses} {totalClasses === 1 ? 'aula' : 'aulas'}
                  </p>
                </div>
              </div>
            ))}

            {studentsAtRisk.length === 0 && (
              <div className="h-full flex flex-col items-center justify-center text-center py-12 px-4">
                <CheckCircle2 className="w-10 h-10 text-blue-500 mb-2" />
                <p className="text-sm font-medium text-slate-800">Parabéns!</p>
                <p className="text-xs text-slate-400 mt-1">Todos os alunos possuem frequência acima de 75%.</p>
              </div>
            )}
          </div>
          
          <div className="mt-4 pt-4 border-t border-slate-100">
            <p className="text-[11px] text-slate-400 leading-normal">
              💡 Alunos com frequência abaixo de 75% correm o risco de reprovação por falta conforme regras acadêmicas padrão.
            </p>
          </div>
        </div>

      </div>

      {/* Bottom Grid: Recent Classes & Birthday Students */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Quick History of Recent Classes */}
        <div className="bg-white border border-slate-100 rounded-2xl p-6 shadow-xs lg:col-span-2">
          <div className="flex justify-between items-center mb-6">
            <div>
              <h3 className="text-lg font-bold text-slate-900 font-display">Aulas Lançadas Recentemente</h3>
              <p className="text-xs text-slate-400 mt-0.5">Últimas sessões registradas nos cursos.</p>
            </div>
            <button 
              onClick={() => onNavigate("relatorios")} 
              className="text-xs font-semibold text-blue-600 hover:text-blue-700 flex items-center gap-1 transition-colors"
            >
              Ver histórico completo <ArrowRight className="w-3 h-3" />
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100 text-xs text-slate-400 font-bold uppercase tracking-wider">
                  <th className="pb-3 font-medium">Data</th>
                  <th className="pb-3 font-medium">Curso</th>
                  <th className="pb-3 font-medium">Tema / Conteúdo da Aula</th>
                  <th className="pb-3 font-medium text-center">Frequência</th>
                  <th className="pb-3 font-medium text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50 text-sm">
                {sessions.slice().sort((a, b) => b.date.localeCompare(a.date)).slice(0, 5).map(session => {
                  const course = courses.find(c => c.id === session.courseId);
                  const presents = session.records.filter(r => r.status === AttendanceStatus.PRESENT).length;
                  const justified = session.records.filter(r => r.status === AttendanceStatus.JUSTIFIED).length;
                  const absents = session.records.filter(r => r.status === AttendanceStatus.ABSENT).length;
                  const total = session.records.length;
                  const percentage = total > 0 ? Math.round(((presents + justified) / total) * 100) : 0;

                  return (
                    <tr key={session.id} className="hover:bg-slate-50/40 transition-colors">
                      <td className="py-3.5 font-medium text-slate-600">
                        {new Date(session.date + "T00:00:00").toLocaleDateString("pt-BR")}
                      </td>
                      <td className="py-3.5 font-medium text-slate-900">
                        {course?.name || "Curso Removido"}
                      </td>
                      <td className="py-3.5 text-slate-500 max-w-xs truncate">
                        {session.title}
                      </td>
                      <td className="py-3.5 text-center">
                        <div className="inline-flex items-center gap-1.5 px-2 py-1 bg-slate-50 rounded-lg border border-slate-100 text-xs font-medium text-slate-700">
                          <span className="font-mono text-slate-900">{percentage}%</span>
                          <span className="text-slate-300">|</span>
                          <span className="text-blue-600">{presents}P</span>
                          <span className="text-slate-300">·</span>
                          <span className="text-amber-500">{justified}J</span>
                          <span className="text-slate-300">·</span>
                          <span className="text-rose-500">{absents}F</span>
                        </div>
                      </td>
                      <td className="py-3.5 text-right">
                        <button 
                          onClick={() => onNavigate("relatorios")} 
                          className="text-blue-600 hover:text-blue-700 text-xs font-semibold hover:underline"
                        >
                          Ver Detalhes
                        </button>
                      </td>
                    </tr>
                  );
                })}

                {sessions.length === 0 && (
                  <tr>
                    <td colSpan={5} className="text-center py-8 text-slate-400">
                      Nenhuma aula registrada ainda. Comece lançando uma presença!
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Birthday Students Section */}
        <div className="bg-white border border-slate-100 rounded-2xl p-6 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex justify-between items-center mb-4">
              <div>
                <h3 className="text-lg font-bold text-slate-900 font-display flex items-center gap-1.5">
                  <Cake className="w-5 h-5 text-rose-500 shrink-0" />
                  Aniversariantes
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Mês de <span className="text-rose-600 font-semibold">{currentMonthName}</span>
                </p>
              </div>
              <span className="px-2.5 py-0.5 bg-rose-50 text-rose-600 text-[10px] font-bold tracking-wider uppercase rounded-full">
                {birthdayStudents.length} {birthdayStudents.length === 1 ? "aluno" : "alunos"}
              </span>
            </div>

            <div className="divide-y divide-slate-100 max-h-[300px] overflow-y-auto pr-1">
              {birthdayStudents.map(({ student, day, turningAge }) => (
                <div 
                  key={student.id} 
                  className="py-3 flex items-center justify-between hover:bg-slate-50/50 rounded-xl px-2 -mx-2 transition-all duration-150"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-full bg-rose-50 text-rose-600 border border-rose-100 font-bold font-mono flex items-center justify-center shrink-0">
                      {day}
                    </div>
                    <div className="truncate">
                      <p 
                        onClick={() => onNavigate("alunos", student.id)}
                        className="text-sm font-semibold text-slate-800 hover:text-rose-600 transition-colors cursor-pointer truncate"
                        title="Ver ficha do aluno"
                      >
                        {student.name}
                      </p>
                      <p className="text-[10px] text-slate-400 font-medium">
                        {turningAge !== undefined ? `Completa ${turningAge} anos` : `Aniversário dia ${day}`}
                      </p>
                    </div>
                  </div>

                  <div className="flex gap-1.5 shrink-0">
                    <button
                      onClick={() => {
                        const msg = `Feliz aniversário, ${student.name}! 🎉 Desejamos a você um dia incrível, repleto de realizações, saúde e muito sucesso em sua jornada de estudos conosco! Parabéns! 🎂`;
                        navigator.clipboard.writeText(msg);
                        alert(`Mensagem de aniversário para ${student.name} copiada!`);
                      }}
                      className="p-1.5 text-slate-400 hover:text-rose-500 hover:bg-rose-50 rounded-lg transition-colors"
                      title="Copiar mensagem de aniversário padrão"
                    >
                      <Gift className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => onNavigate("alunos", student.id)}
                      className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors text-xs font-semibold"
                      title="Ver perfil completo do aluno"
                    >
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}

              {birthdayStudents.length === 0 && (
                <div className="h-full flex flex-col items-center justify-center text-center py-16 px-4">
                  <div className="w-12 h-12 rounded-full bg-slate-50 flex items-center justify-center text-slate-300 mb-2">
                    <Cake className="w-6 h-6" />
                  </div>
                  <p className="text-sm font-medium text-slate-600">Nenhum aniversariante</p>
                  <p className="text-xs text-slate-400 mt-1">Não há alunos fazendo aniversário em {currentMonthName}.</p>
                </div>
              )}
            </div>
          </div>

          <div className="mt-4 pt-4 border-t border-slate-100">
            <p className="text-[11px] text-slate-400 leading-normal">
              🎁 Clique no ícone de presente para copiar uma mensagem de parabéns personalizada para enviar ao aluno.
            </p>
          </div>
        </div>
      </div>

      {/* Cadastro da Instituição & Marca Section */}
      <div className="border-t border-slate-100 pt-8 mt-4 no-print">
        <div className="flex items-center gap-2 mb-6">
          <div className="p-2 bg-slate-100 rounded-xl text-slate-700">
            <Building className="w-5 h-5 text-blue-600" />
          </div>
          <div>
            <h2 className="text-xl font-bold font-display text-slate-800">Dados da Instituição & Logomarca</h2>
            <p className="text-xs text-slate-500 mt-0.5">Configure os dados cadastrais, endereço e o logotipo oficial da sua instituição de ensino para relatórios e documentos.</p>
          </div>
        </div>

        <form onSubmit={handleSaveInstitution} className="bg-white border border-slate-100 rounded-2xl p-6 shadow-xs space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            
            {/* Logo Upload Column */}
            <div className="space-y-4 flex flex-col items-center justify-center p-6 border border-dashed border-slate-200 rounded-2xl bg-slate-50/50">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider block text-center w-full">Logotipo da Instituição</span>
              <div className="relative group w-32 h-32 rounded-2xl border-2 border-dashed border-slate-200 bg-white flex items-center justify-center overflow-hidden shadow-xs">
                {instLogo ? (
                  <>
                    <img src={instLogo} alt="Logo" className="w-full h-full object-contain p-2" />
                    <button
                      type="button"
                      onClick={() => setInstLogo("")}
                      className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 flex items-center justify-center text-white text-xs font-semibold rounded-2xl transition-opacity duration-150"
                    >
                      Remover Marca
                    </button>
                  </>
                ) : (
                  <div className="flex flex-col items-center justify-center text-slate-400 p-4 text-center">
                    <Building className="w-8 h-8 mb-1.5 stroke-1" />
                    <span className="text-[10px] font-semibold leading-tight">Sem Imagem</span>
                  </div>
                )}
              </div>
              
              <div className="flex flex-col items-center gap-3 w-full">
                <label className="flex items-center justify-center gap-1.5 px-3 py-2 bg-slate-100 hover:bg-slate-200 border border-slate-200 text-slate-700 rounded-xl text-xs font-semibold cursor-pointer transition-colors duration-150 w-full text-center">
                  <Upload className="w-3.5 h-3.5 text-slate-500" /> Upload de Logomarca
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleLogoUpload}
                    className="hidden"
                  />
                </label>
                
                <div className="w-full space-y-1">
                  <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block text-center">Ou URL da Imagem</span>
                  <input
                    type="url"
                    value={instLogo.startsWith("data:") ? "" : instLogo}
                    onChange={e => setInstLogo(e.target.value)}
                    placeholder="https://exemplo.com/sua-logo.png"
                    className="w-full px-3 py-1.5 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-blue-500 bg-white text-slate-700 font-medium"
                  />
                </div>
              </div>
              
              <p className="text-[10px] text-slate-400 text-center max-w-[200px]">Formatos aceitos: PNG, JPG ou WEBP. Tamanho máximo recomendado de 2MB.</p>
            </div>

            {/* Fields Column (Grid within 2/3 width) */}
            <div className="lg:col-span-2 grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="md:col-span-2 space-y-1">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Razão Social / Nome da Instituição *</label>
                <input
                  type="text"
                  required
                  value={instName}
                  onChange={e => setInstName(e.target.value)}
                  placeholder="Ex: COLEGIO PRESTIGIO ACADEMICO LTDA"
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-blue-500 font-medium"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">CNPJ (Opcional)</label>
                <input
                  type="text"
                  value={instCnpj}
                  onChange={e => setInstCnpj(e.target.value)}
                  placeholder="Ex: 00.000.000/0000-00"
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-blue-500 font-medium"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">CEP *</label>
                <div className="relative">
                  <input
                    type="text"
                    required
                    value={instCep}
                    onChange={handleInstCepChange}
                    placeholder="Ex: 01310-100"
                    className={`w-full px-3 py-2 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-blue-500 font-medium ${loadingInstCep ? "pr-8" : ""}`}
                  />
                  {loadingInstCep && (
                    <div className="absolute right-3 top-2.5 animate-spin w-4 h-4 border-2 border-blue-500 border-t-transparent rounded-full" />
                  )}
                </div>
              </div>

              <div className="md:col-span-2 space-y-1">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Rua / Logradouro *</label>
                <input
                  type="text"
                  required
                  value={instStreet}
                  onChange={e => setInstStreet(e.target.value)}
                  placeholder="Ex: AVENIDA PAULISTA"
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-blue-500 font-medium"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Número *</label>
                <input
                  type="text"
                  required
                  value={instNumber}
                  onChange={e => setInstNumber(e.target.value)}
                  placeholder="Ex: 1000"
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-blue-500 font-medium"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Complemento</label>
                <input
                  type="text"
                  value={instComplement}
                  onChange={e => setInstComplement(e.target.value)}
                  placeholder="Ex: SALA 12"
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-blue-500 font-medium"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Bairro *</label>
                <input
                  type="text"
                  required
                  value={instNeighborhood}
                  onChange={e => setInstNeighborhood(e.target.value)}
                  placeholder="Ex: BELA VISTA"
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-blue-500 font-medium"
                />
              </div>

              <div className="space-y-1 font-medium">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Cidade *</label>
                <input
                  type="text"
                  required
                  value={instCity}
                  onChange={e => setInstCity(e.target.value)}
                  placeholder="Ex: SAO PAULO"
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-blue-500"
                />
              </div>

              <div className="space-y-1 font-medium">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Estado (UF) *</label>
                <input
                  type="text"
                  required
                  value={instState}
                  onChange={e => setInstState(e.target.value)}
                  placeholder="Ex: SP"
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-blue-500"
                />
              </div>
            </div>
          </div>

          {/* Patrocinadores da Instituição */}
          <div className="border-t border-slate-100 pt-6 mt-6 space-y-4">
            <div className="flex justify-between items-center">
              <div>
                <h3 className="text-sm font-bold text-slate-800 font-display">Patrocinadores / Apoiadores da Instituição (Até 3)</h3>
                <p className="text-xs text-slate-500">Adicione logomarcas e nomes de apoiadores para serem exibidos nos relatórios quando o curso não possuir apoiadores próprios.</p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* Sponsor 1 */}
              <div className="p-4 border border-slate-100 rounded-2xl bg-slate-50/30 space-y-3">
                <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">Patrocinador 1</span>
                <div className="space-y-2">
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-500 uppercase">Nome / Razão Social</label>
                    <input
                      type="text"
                      value={instSponsor1Name}
                      onChange={e => setInstSponsor1Name(e.target.value)}
                      placeholder="Ex: Patrocinador Principal"
                      className="w-full px-3 py-1.5 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-blue-500 font-medium bg-white"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-500 uppercase block">Logo</label>
                    <div className="flex items-center gap-2">
                      <div className="w-12 h-12 border border-slate-200 bg-white rounded-xl flex items-center justify-center shrink-0 overflow-hidden relative group">
                        {instSponsor1Logo ? (
                          <>
                            <img src={instSponsor1Logo} alt="Sponsor 1" className="w-full h-full object-contain p-1" />
                            <button
                              type="button"
                              onClick={() => setInstSponsor1Logo("")}
                              className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 flex items-center justify-center text-[10px] text-white font-bold"
                              title="Remover"
                            >
                              X
                            </button>
                          </>
                        ) : (
                          <span className="text-[9px] text-slate-400">Logo</span>
                        )}
                      </div>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={e => handleSponsorLogoUpload(e, setInstSponsor1Logo)}
                        className="text-[10px] text-slate-500 w-full file:mr-2 file:py-1 file:px-2.5 file:rounded-lg file:border-0 file:text-[10px] file:bg-slate-100 file:text-slate-700 hover:file:bg-slate-200 cursor-pointer"
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Sponsor 2 */}
              <div className="p-4 border border-slate-100 rounded-2xl bg-slate-50/30 space-y-3">
                <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">Patrocinador 2</span>
                <div className="space-y-2">
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-500 uppercase">Nome / Razão Social</label>
                    <input
                      type="text"
                      value={instSponsor2Name}
                      onChange={e => setInstSponsor2Name(e.target.value)}
                      placeholder="Ex: Parceiro Institucional"
                      className="w-full px-3 py-1.5 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-blue-500 font-medium bg-white"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-500 uppercase block">Logo</label>
                    <div className="flex items-center gap-2">
                      <div className="w-12 h-12 border border-slate-200 bg-white rounded-xl flex items-center justify-center shrink-0 overflow-hidden relative group">
                        {instSponsor2Logo ? (
                          <>
                            <img src={instSponsor2Logo} alt="Sponsor 2" className="w-full h-full object-contain p-1" />
                            <button
                              type="button"
                              onClick={() => setInstSponsor2Logo("")}
                              className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 flex items-center justify-center text-[10px] text-white font-bold"
                              title="Remover"
                            >
                              X
                            </button>
                          </>
                        ) : (
                          <span className="text-[9px] text-slate-400">Logo</span>
                        )}
                      </div>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={e => handleSponsorLogoUpload(e, setInstSponsor2Logo)}
                        className="text-[10px] text-slate-500 w-full file:mr-2 file:py-1 file:px-2.5 file:rounded-lg file:border-0 file:text-[10px] file:bg-slate-100 file:text-slate-700 hover:file:bg-slate-200 cursor-pointer"
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Sponsor 3 */}
              <div className="p-4 border border-slate-100 rounded-2xl bg-slate-50/30 space-y-3">
                <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">Patrocinador 3</span>
                <div className="space-y-2">
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-500 uppercase">Nome / Razão Social</label>
                    <input
                      type="text"
                      value={instSponsor3Name}
                      onChange={e => setInstSponsor3Name(e.target.value)}
                      placeholder="Ex: Apoiador de Tecnologia"
                      className="w-full px-3 py-1.5 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-blue-500 font-medium bg-white"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-500 uppercase block">Logo</label>
                    <div className="flex items-center gap-2">
                      <div className="w-12 h-12 border border-slate-200 bg-white rounded-xl flex items-center justify-center shrink-0 overflow-hidden relative group">
                        {instSponsor3Logo ? (
                          <>
                            <img src={instSponsor3Logo} alt="Sponsor 3" className="w-full h-full object-contain p-1" />
                            <button
                              type="button"
                              onClick={() => setInstSponsor3Logo("")}
                              className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 flex items-center justify-center text-[10px] text-white font-bold"
                              title="Remover"
                            >
                              X
                            </button>
                          </>
                        ) : (
                          <span className="text-[9px] text-slate-400">Logo</span>
                        )}
                      </div>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={e => handleSponsorLogoUpload(e, setInstSponsor3Logo)}
                        className="text-[10px] text-slate-500 w-full file:mr-2 file:py-1 file:px-2.5 file:rounded-lg file:border-0 file:text-[10px] file:bg-slate-100 file:text-slate-700 hover:file:bg-slate-200 cursor-pointer"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="flex justify-between items-center pt-4 border-t border-slate-100">
            <div>
              {saveSuccess && (
                <span className="text-xs text-blue-600 font-bold flex items-center gap-1.5 animate-pulse">
                  <Check className="w-4 h-4" /> Dados da instituição salvos com sucesso!
                </span>
              )}
            </div>
            <button
              type="submit"
              className="flex items-center gap-2 px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl shadow-xs text-sm font-semibold transition-colors duration-150"
            >
              <Check className="w-4 h-4" /> Salvar Informações
            </button>
          </div>
        </form>
      </div>

      {/* Operadores do Sistema & Segurança Section */}
      <div className="border-t border-slate-100 pt-8 mt-4 no-print">
        <div className="flex items-center gap-2 mb-6">
          <div className="p-2 bg-slate-100 rounded-xl text-slate-700">
            <Shield className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-xl font-bold font-display text-slate-800">Operadores do Sistema & Segurança</h2>
            <p className="text-xs text-slate-500 mt-0.5">Gerencie os usuários operadores do sistema e a senha administrativa de exclusão de cadastros.</p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          
          {/* System Operators Table Card */}
          <div className="bg-white border border-slate-100 rounded-2xl p-6 shadow-xs lg:col-span-2 space-y-4">
            <div className="flex justify-between items-center">
              <div>
                <h3 className="text-sm font-bold text-slate-900 font-display">Operadores Registrados</h3>
                <p className="text-xs text-slate-400">Usuários com permissão de uso do sistema acadêmico</p>
              </div>
              <button
                type="button"
                onClick={handleOpenAddOp}
                className="flex items-center gap-1 px-3 py-1.5 bg-slate-950 hover:bg-slate-800 text-white rounded-xl text-xs font-semibold transition-all duration-150"
              >
                <UserPlus className="w-3.5 h-3.5" /> Adicionar Operador
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-100 text-[10px] text-slate-400 font-bold uppercase tracking-wider">
                    <th className="pb-3">Operador</th>
                    <th className="pb-3">Usuário</th>
                    <th className="pb-3">Nível de Acesso</th>
                    <th className="pb-3">Status</th>
                    <th className="pb-3 text-right font-medium">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50 text-xs">
                  {operators.map(op => {
                    const initials = op.name.split(" ").map(n => n[0]).join("").slice(0, 2).toUpperCase();
                    return (
                      <tr key={op.id} className="hover:bg-slate-50/30 transition-colors">
                        <td className="py-3">
                          <div className="flex items-center gap-2.5">
                            <div className="w-8 h-8 rounded-full bg-slate-100 text-slate-700 font-bold flex items-center justify-center text-[11px] border border-slate-200">
                              {initials}
                            </div>
                            <div>
                              <p className="font-semibold text-slate-800">{op.name}</p>
                              <p className="text-[10px] text-slate-400">{op.email}</p>
                            </div>
                          </div>
                        </td>
                        <td className="py-3 font-mono text-slate-500">
                          @{op.username}
                        </td>
                        <td className="py-3">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            op.role === "Administrador" 
                              ? "bg-rose-50 text-rose-700 border border-rose-100" 
                              : op.role === "Secretário"
                              ? "bg-blue-50 text-blue-700 border border-blue-100"
                              : op.role === "Coordenador"
                              ? "bg-purple-50 text-purple-700 border border-purple-100"
                              : "bg-blue-50 text-blue-700 border border-blue-100"
                          }`}>
                            {op.role}
                          </span>
                        </td>
                        <td className="py-3">
                          <span className="flex items-center gap-1.5 font-medium text-slate-600">
                            <span className={`w-1.5 h-1.5 rounded-full ${op.status === "Ativo" ? "bg-blue-500" : "bg-slate-300"}`} />
                            {op.status}
                          </span>
                        </td>
                        <td className="py-3 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleOpenEditOp(op)}
                              className="p-1 text-slate-400 hover:text-blue-600 rounded-lg hover:bg-blue-50 transition-colors"
                              title="Editar Operador"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                onDeleteOperator(op.id);
                              }}
                              className="p-1 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 transition-colors"
                              disabled={op.username === "vagner.schmidt" || (op.role === "Administrador" && operators.filter(o => o.role === "Administrador").length <= 1)}
                              title={op.username === "vagner.schmidt" ? "Administrador principal não pode ser removido" : "Excluir Operador"}
                            >
                              <Trash2 className="w-3.5 h-3.5 opacity-60 hover:opacity-100 disabled:opacity-30 disabled:cursor-not-allowed" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Deletion & Security Password Card */}
          <div className="bg-white border border-slate-100 rounded-2xl p-6 shadow-xs flex flex-col justify-between">
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <Lock className="w-4 h-4 text-slate-700" />
                <h3 className="text-sm font-bold text-slate-900 font-display">Senha de Exclusão</h3>
              </div>
              <p className="text-xs text-slate-500 leading-normal">
                Excluir qualquer cadastro (aluno, professor, curso ou matrícula) exige a digitação desta senha de segurança.
              </p>

              {/* Password Display Card */}
              <div className="bg-slate-50 border border-slate-200/60 p-4 rounded-xl flex items-center justify-between">
                <div>
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Senha de Exclusão Atual</p>
                  <p className="font-mono text-sm font-semibold text-slate-800 mt-0.5">
                    {showCurrentPassword ? adminPassword : "••••••••"}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                  className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-200/40 transition-colors"
                  title={showCurrentPassword ? "Ocultar senha" : "Exibir senha"}
                >
                  {showCurrentPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>

              {/* Change Password Form */}
              <form onSubmit={handlePasswordChangeSubmit} className="space-y-3 pt-2">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Nova Senha de Segurança</label>
                  <input
                    type="password"
                    value={newPasswordInput}
                    onChange={e => setNewPasswordInput(e.target.value)}
                    placeholder="Digite a nova senha"
                    className="w-full px-3 py-1.5 border border-slate-200 rounded-lg text-xs focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Confirmar Nova Senha</label>
                  <input
                    type="password"
                    value={confirmPasswordInput}
                    onChange={e => setConfirmPasswordInput(e.target.value)}
                    placeholder="Confirme a nova senha"
                    className="w-full px-3 py-1.5 border border-slate-200 rounded-lg text-xs focus:outline-none focus:border-blue-500"
                  />
                </div>

                {passwordError && (
                  <p className="text-[11px] text-rose-600 font-medium flex items-center gap-1">
                    <AlertTriangle className="w-3 h-3 shrink-0" /> {passwordError}
                  </p>
                )}

                {passwordSuccess && (
                  <p className="text-[11px] text-blue-600 font-semibold flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" /> {passwordSuccess}
                  </p>
                )}

                <button
                  type="submit"
                  className="w-full py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold transition-colors flex items-center justify-center gap-1.5 shadow-3xs"
                >
                  <Key className="w-3.5 h-3.5" /> Atualizar Senha
                </button>
              </form>
            </div>

            <div className="border-t border-slate-100 pt-3 mt-4 text-[10px] text-slate-400 leading-normal">
              💡 A senha padrão de fábrica é <strong className="font-mono text-slate-600">2020</strong>. Mude para garantir maior proteção aos dados acadêmicos.
            </div>
          </div>

        </div>

        {/* Log de Atividades do Sistema */}
        <div className="bg-white border border-slate-100 rounded-2xl p-6 shadow-xs mt-6">
          <div className="flex justify-between items-center mb-4">
            <div className="flex items-center gap-2">
              <div className="p-1.5 bg-slate-50 rounded-lg text-slate-600 border border-slate-100">
                <Clock className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900 font-display">Log de Atividades Recentes</h3>
                <p className="text-xs text-slate-400">Últimas 10 ações executadas por operadores do sistema (Auditoria)</p>
              </div>
            </div>
            <span className="px-2.5 py-0.5 bg-slate-100 text-slate-600 text-[10px] font-bold tracking-wider uppercase rounded-full">
              Tempo Real
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100 text-[10px] text-slate-400 font-bold uppercase tracking-wider">
                  <th className="pb-3 font-medium">Horário</th>
                  <th className="pb-3 font-medium">Operador</th>
                  <th className="pb-3 font-medium">Ação</th>
                  <th className="pb-3 font-medium">Detalhes da Atividade</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50 text-xs">
                {activityLogs.slice(0, 10).map((log) => {
                  const date = new Date(log.timestamp);
                  const timeStr = date.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
                  const dateStr = date.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" });
                  
                  // Color mapping for actions
                  let actionBadgeColor = "bg-slate-50 text-slate-600 border-slate-200/60";
                  if (log.action === "Exclusão") {
                    actionBadgeColor = "bg-rose-50 text-rose-700 border-rose-100/80";
                  } else if (log.action === "Cadastro") {
                    actionBadgeColor = "bg-blue-50 text-blue-700 border-blue-100/80";
                  } else if (log.action === "Edição") {
                    actionBadgeColor = "bg-blue-50 text-blue-700 border-blue-100/80";
                  } else if (log.action === "Segurança") {
                    actionBadgeColor = "bg-amber-50 text-amber-700 border-amber-100/80";
                  } else if (log.action === "Presença") {
                    actionBadgeColor = "bg-purple-50 text-purple-700 border-purple-100/80";
                  } else if (log.action === "Matrícula") {
                    actionBadgeColor = "bg-indigo-50 text-indigo-700 border-indigo-100/80";
                  } else if (log.action === "Backup") {
                    actionBadgeColor = "bg-teal-50 text-teal-700 border-teal-100/80";
                  } else if (log.action === "Restauração") {
                    actionBadgeColor = "bg-sky-50 text-sky-700 border-sky-100/80";
                  }

                  return (
                    <tr key={log.id} className="hover:bg-slate-50/30 transition-colors">
                      <td className="py-3 font-medium text-slate-500 whitespace-nowrap">
                        <span className="font-semibold text-slate-700">{dateStr}</span> {timeStr}
                      </td>
                      <td className="py-3">
                        <div className="font-semibold text-slate-800">
                          {log.operatorName}{" "}
                          <span className="text-[10px] text-slate-400 font-normal font-mono">
                            (@{log.operatorUsername})
                          </span>
                        </div>
                      </td>
                      <td className="py-3">
                        <span className={`px-2 py-0.5 rounded-full border text-[10px] font-bold ${actionBadgeColor}`}>
                          {log.action}
                        </span>
                      </td>
                      <td className="py-3 text-slate-600 font-medium">
                        {log.details}
                      </td>
                    </tr>
                  );
                })}

                {activityLogs.length === 0 && (
                  <tr>
                    <td colSpan={4} className="text-center py-8 text-slate-400">
                      Nenhuma atividade registrada no log ainda.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

      </div>

      {/* Operator Add/Edit Modal */}
      <AnimatePresence>
        {isOpModalOpen && (
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-2xl shadow-xl border border-slate-100 max-w-md w-full overflow-hidden text-left"
            >
              <div className="p-6 border-b border-slate-50 flex justify-between items-center bg-slate-50/50">
                <h3 className="text-base font-bold font-display text-slate-900">
                  {editingOp ? "Editar Operador do Sistema" : "Novo Operador do Sistema"}
                </h3>
                <button 
                  onClick={() => setIsOpModalOpen(false)}
                  className="p-1 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleOpSubmit} className="p-6 space-y-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Nome Completo *</label>
                  <input
                    type="text"
                    required
                    value={opName}
                    onChange={e => setOpName(e.target.value)}
                    placeholder="Ex: Amanda Schmidt"
                    className="w-full px-3.5 py-2 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-blue-500 font-medium"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">E-mail *</label>
                  <input
                    type="email"
                    required
                    value={opEmail}
                    onChange={e => setOpEmail(e.target.value)}
                    placeholder="Ex: amanda@escola.com"
                    className="w-full px-3.5 py-2 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-blue-500 font-medium"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Nome de Usuário (Login) *</label>
                    <div className="relative">
                      <span className="absolute left-3 top-2.5 text-xs text-slate-400">@</span>
                      <input
                        type="text"
                        required
                        value={opUsername}
                        onChange={e => setOpUsername(e.target.value)}
                        placeholder="amanda.s"
                        disabled={editingOp?.username === "vagner.schmidt"}
                        className="w-full pl-7 pr-3.5 py-2 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-blue-500 font-medium disabled:bg-slate-100 disabled:cursor-not-allowed"
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Nível de Acesso *</label>
                    <select
                      value={opRole}
                      onChange={e => setOpRole(e.target.value as any)}
                      required
                      disabled={editingOp?.username === "vagner.schmidt"}
                      className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs bg-white focus:outline-none focus:border-blue-500 font-medium disabled:bg-slate-100 disabled:cursor-not-allowed"
                    >
                      <option value="Administrador">Administrador</option>
                      <option value="Secretário">Secretário</option>
                      <option value="Coordenador">Coordenador</option>
                      <option value="Operador">Operador</option>
                    </select>
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Status do Operador</label>
                  <select
                    value={opStatus}
                    onChange={e => setOpStatus(e.target.value as any)}
                    required
                    disabled={editingOp?.username === "vagner.schmidt"}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs bg-white focus:outline-none focus:border-blue-500 font-medium disabled:bg-slate-100 disabled:cursor-not-allowed"
                  >
                    <option value="Ativo">Ativo (Permite Acesso)</option>
                    <option value="Inativo">Inativo (Bloqueado)</option>
                  </select>
                </div>

                <div className="pt-4 border-t border-slate-50 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setIsOpModalOpen(false)}
                    className="px-4 py-2 border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-xl text-xs font-semibold transition-colors"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold transition-all shadow-xs flex items-center gap-1.5"
                  >
                    <UserCheck className="w-4 h-4" /> {editingOp ? "Salvar Alterações" : "Criar Operador"}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
