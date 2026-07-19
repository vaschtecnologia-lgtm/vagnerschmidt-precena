import React, { useState, useEffect } from "react";
import { Course, Student, Session, AttendanceStatus, AttendanceRecord, Institution } from "../types";
import { CheckCircle2, ChevronRight, ChevronLeft, Calendar, BookOpen, FileText, Check, AlertCircle, RefreshCw, Sparkles, CalendarRange, Info, Download, Printer, Clock } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";

interface AttendanceTabProps {
  courses: Course[];
  students: Student[];
  sessions: Session[];
  institution?: Institution;
  onSaveSession: (session: Session) => void;
  onSaveMultipleSessions: (sessions: Session[]) => void;
  onNavigate: (tab: string) => void;
}

export default function AttendanceTab({ courses, students, sessions, institution, onSaveSession, onSaveMultipleSessions, onNavigate }: AttendanceTabProps) {
  // Wizard steps: 1 = Choose Course, 2 = Fill details & Roll call, 3 = Success Feedback
  const [step, setStep] = useState(1);
  
  // State variables for recording
  const [selectedCourse, setSelectedCourse] = useState<Course | null>(null);
  const [sessionDate, setSessionDate] = useState("");
  const [sessionTitle, setSessionTitle] = useState("");
  const [sessionStartTime, setSessionStartTime] = useState("");
  const [sessionEndTime, setSessionEndTime] = useState("");
  
  // Student list enrolled in the selected course
  const [enrolledStudents, setEnrolledStudents] = useState<Student[]>([]);
  
  // Map of studentId -> AttendanceRecord
  const [records, setRecords] = useState<Record<string, { status: AttendanceStatus; notes: string }>>({});

  // Period / Batch generation states
  const [attendanceMode, setAttendanceMode] = useState<"single" | "period" | "seedf">("single");
  const [periodStartDate, setPeriodStartDate] = useState("");
  const [periodEndDate, setPeriodEndDate] = useState("");
  const [selectedWeekdays, setSelectedWeekdays] = useState<number[]>([]);
  const [batchTopicPrefix, setBatchTopicPrefix] = useState("");
  const [generatedCount, setGeneratedCount] = useState(0);

  // SEEDF States
  const [seedfMonth, setSeedfMonth] = useState<number>(() => new Date().getMonth() + 1);
  const [seedfYear, setSeedfYear] = useState<number>(() => new Date().getFullYear());
  const [seedfCre, setSeedfCre] = useState("CRE Plano Piloto");
  const [seedfSchool, setSeedfSchool] = useState("Centro de Ensino Fundamental 01 de Brasília (CEF 01)");
  const [seedfShift, setSeedfShift] = useState("Matutino");
  const [seedfBimester, setSeedfBimester] = useState("1º Bimestre");
  const [diarioSessions, setDiarioSessions] = useState<Session[]>([]);
  const [diarioStudentSearch, setDiarioStudentSearch] = useState("");

  // Weekdays mapper for checkboxes
  const WEEKDAYS = [
    { value: 1, label: "Seg" },
    { value: 2, label: "Ter" },
    { value: 3, label: "Qua" },
    { value: 4, label: "Qui" },
    { value: 5, label: "Sex" },
    { value: 6, label: "Sáb" },
    { value: 0, label: "Dom" }
  ];

  // Initialize date to today on load
  useEffect(() => {
    const today = new Date().toISOString().split("T")[0];
    setSessionDate(today);
  }, []);

  // Update enrolled student list when course selection changes
  useEffect(() => {
    if (selectedCourse) {
      const filtered = students
        .filter(s => s.courseIds.includes(selectedCourse.id))
        .sort((a, b) => a.name.localeCompare(b.name, "pt-BR", { sensitivity: "base" }));
      setEnrolledStudents(filtered);
      
      // Pre-populate records with Present (P) as the default status (time-saving heuristic)
      const initialRecords: Record<string, { status: AttendanceStatus; notes: string }> = {};
      filtered.forEach(s => {
        initialRecords[s.id] = {
          status: AttendanceStatus.PRESENT,
          notes: ""
        };
      });
      setRecords(initialRecords);

      // Give a default topic suggestion
      setSessionTitle(`Aula de ${selectedCourse.name} - ${new Date().toLocaleDateString("pt-BR")}`);
      setSessionStartTime(selectedCourse.startTime || "");
      setSessionEndTime(selectedCourse.endTime || "");

      // Pre-populate period fields from course schedule & dates
      setPeriodStartDate(selectedCourse.startDate || "");
      setPeriodEndDate(selectedCourse.endDate || "");
      setBatchTopicPrefix(`Aula de ${selectedCourse.name}`);

      // Guess weekdays from schedule text
      const days: number[] = [];
      const sched = (selectedCourse.schedule || "").toLowerCase();
      if (sched.includes("segunda")) days.push(1);
      if (sched.includes("terça") || sched.includes("terca")) days.push(2);
      if (sched.includes("quarta")) days.push(3);
      if (sched.includes("quinta")) days.push(4);
      if (sched.includes("sexta")) days.push(5);
      if (sched.includes("sábado") || sched.includes("sabado")) days.push(6);
      if (sched.includes("domingo")) days.push(0);
      setSelectedWeekdays(days);
    } else {
      setEnrolledStudents([]);
      setRecords({});
    }
  }, [selectedCourse, students]);

  // Synchronize local diarioSessions when course, month, year or mode changes
  useEffect(() => {
    if (selectedCourse && attendanceMode === "seedf") {
      const monthStr = String(seedfMonth).padStart(2, '0');
      const prefix = `${seedfYear}-${monthStr}-`;
      const filtered = sessions.filter(s => s.courseId === selectedCourse.id && s.date.startsWith(prefix));
      setDiarioSessions(JSON.parse(JSON.stringify(filtered)));
    }
  }, [selectedCourse, seedfMonth, seedfYear, attendanceMode, sessions]);

  const MONTHS_PT = [
    { value: 1, label: "Janeiro" },
    { value: 2, label: "Fevereiro" },
    { value: 3, label: "Março" },
    { value: 4, label: "Abril" },
    { value: 5, label: "Maio" },
    { value: 6, label: "Junho" },
    { value: 7, label: "Julho" },
    { value: 8, label: "Agosto" },
    { value: 9, label: "Setembro" },
    { value: 10, label: "Outubro" },
    { value: 11, label: "Novembro" },
    { value: 12, label: "Dezembro" }
  ];

  const getDaysInMonth = (month: number, year: number) => {
    return new Date(year, month, 0).getDate();
  };

  const getDayOfWeekLabel = (dayNum: number) => {
    const d = new Date(seedfYear, seedfMonth - 1, dayNum);
    const days = ["D", "S", "T", "Q", "Q", "S", "S"];
    return days[d.getDay()];
  };

  const isWeekend = (dayNum: number) => {
    const d = new Date(seedfYear, seedfMonth - 1, dayNum);
    const dayOfWeek = d.getDay();
    return dayOfWeek === 0 || dayOfWeek === 6;
  };

  const handleToggleCell = (studentId: string, dayNum: number) => {
    if (!selectedCourse) return;
    const dayStr = String(dayNum).padStart(2, '0');
    const monthStr = String(seedfMonth).padStart(2, '0');
    const dateStr = `${seedfYear}-${monthStr}-${dayStr}`;

    setDiarioSessions(prev => {
      const sessionIdx = prev.findIndex(s => s.date === dateStr);
      
      if (sessionIdx >= 0) {
        const updatedSessions = [...prev];
        const session = { ...updatedSessions[sessionIdx] };
        const recordIdx = session.records.findIndex(r => r.studentId === studentId);
        const updatedRecords = [...session.records];

        if (recordIdx >= 0) {
          const currentStatus = updatedRecords[recordIdx].status;
          let nextStatus = AttendanceStatus.PRESENT;
          if (currentStatus === AttendanceStatus.PRESENT) {
            nextStatus = AttendanceStatus.ABSENT;
          } else if (currentStatus === AttendanceStatus.ABSENT) {
            nextStatus = AttendanceStatus.JUSTIFIED;
          } else {
            nextStatus = AttendanceStatus.PRESENT;
          }
          updatedRecords[recordIdx] = { ...updatedRecords[recordIdx], status: nextStatus };
        } else {
          updatedRecords.push({ studentId, status: AttendanceStatus.ABSENT });
        }

        session.records = updatedRecords;
        updatedSessions[sessionIdx] = session;
        return updatedSessions;
      } else {
        const newSess: Session = {
          id: `sess_${selectedCourse.id}_${dateStr}_${Date.now()}`,
          courseId: selectedCourse.id,
          date: dateStr,
          title: `Aula de ${selectedCourse.name} - ${dayStr}/${monthStr}`,
          records: enrolledStudents.map(student => ({
            studentId: student.id,
            status: student.id === studentId ? AttendanceStatus.ABSENT : AttendanceStatus.PRESENT
          }))
        };
        return [...prev, newSess];
      }
    });
  };

  const handleToggleDayActive = (dayNum: number) => {
    if (!selectedCourse) return;
    const dayStr = String(dayNum).padStart(2, '0');
    const monthStr = String(seedfMonth).padStart(2, '0');
    const dateStr = `${seedfYear}-${monthStr}-${dayStr}`;

    setDiarioSessions(prev => {
      const exists = prev.some(s => s.date === dateStr);
      if (exists) {
        return prev.filter(s => s.date !== dateStr);
      } else {
        const newSess: Session = {
          id: `sess_${selectedCourse.id}_${dateStr}_${Date.now()}`,
          courseId: selectedCourse.id,
          date: dateStr,
          title: `Aula de ${selectedCourse.name} - ${dayStr}/${monthStr}`,
          records: enrolledStudents.map(student => ({
            studentId: student.id,
            status: AttendanceStatus.PRESENT
          }))
        };
        return [...prev, newSess];
      }
    });
  };

  const handleUpdateTopic = (dateStr: string, newTitle: string) => {
    setDiarioSessions(prev => 
      prev.map(s => s.date === dateStr ? { ...s, title: newTitle.toUpperCase() } : s)
    );
  };

  const handleSaveSEEDFDiario = () => {
    if (!selectedCourse) return;
    onSaveMultipleSessions(diarioSessions);
    setGeneratedCount(diarioSessions.length);
    setStep(3);
  };

  const handleExportSEEDFDiarioPDF = () => {
    if (!selectedCourse) return;
    try {
      const doc = new jsPDF({
        orientation: "landscape",
        unit: "mm",
        format: "a4"
      });

      const monthName = MONTHS_PT.find(m => m.value === seedfMonth)?.label || "";

      // GDF/SEEDF Header
      doc.setFillColor(15, 23, 42); 
      doc.rect(0, 0, 297, 36, "F");

      doc.setTextColor(255, 255, 255);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(14);
      doc.text("GOVERNO DO DISTRITO FEDERAL", 15, 12);
      
      doc.setFontSize(11);
      doc.text("SECRETARIA DE ESTADO DE EDUCAÇÃO DO DISTRITO FEDERAL — SEEDF", 15, 18);
      
      doc.setFont("helvetica", "normal");
      doc.setFontSize(9);
      doc.text("SISTEMA DE DIÁRIO DE CLASSE ELETRÔNICO — REGISTRO DE FREQUÊNCIA MENSAL", 15, 24);
      doc.text(`Emitido eletronicamente em: ${new Date().toLocaleDateString("pt-BR")} às ${new Date().toLocaleTimeString("pt-BR")}`, 15, 30);

      // Add Course/Institution Logo in Header if exists
      const headerLogo = selectedCourse.logo || institution?.logo;
      if (headerLogo) {
        try {
          doc.setFillColor(255, 255, 255);
          doc.roundedRect(258, 4, 24, 24, 3, 3, "F");
          doc.addImage(headerLogo, "PNG", 260, 6, 20, 20);
        } catch (logoErr) {
          console.error("Failed to add logo to SEEDF Diário PDF header:", logoErr);
        }
      }

      // School & Class details card
      doc.setTextColor(15, 23, 42); 
      doc.setFont("helvetica", "bold");
      doc.setFontSize(10);
      doc.text("DADOS DE IDENTIFICAÇÃO DO DIÁRIO DE CLASSE", 15, 45);
      
      doc.setDrawColor(203, 213, 225); 
      doc.setLineWidth(0.5);
      doc.line(15, 48, 282, 48);

      let currentY = 54;

      // Detail row 1
      doc.setFontSize(8.5);
      doc.setFont("helvetica", "bold");
      doc.text("CRE:", 15, currentY);
      doc.setFont("helvetica", "normal");
      const creLines = doc.splitTextToSize(seedfCre, 70);
      doc.text(creLines, 32, currentY);

      doc.setFont("helvetica", "bold");
      doc.text("Unidade Escolar:", 110, currentY);
      doc.setFont("helvetica", "normal");
      const schoolLines = doc.splitTextToSize(seedfSchool, 120);
      doc.text(schoolLines, 138, currentY);

      doc.setFont("helvetica", "bold");
      doc.text("Ano Letivo:", 260, currentY);
      doc.setFont("helvetica", "normal");
      doc.text(String(seedfYear), 278, currentY);

      let row1Height = Math.max(creLines.length, schoolLines.length, 1) * 4.5;
      currentY += Math.max(6, row1Height);

      // Detail row 2
      doc.setFont("helvetica", "bold");
      doc.text("Componente:", 15, currentY);
      doc.setFont("helvetica", "normal");
      const compLines = doc.splitTextToSize(selectedCourse.name, 70);
      doc.text(compLines, 38, currentY);

      doc.setFont("helvetica", "bold");
      doc.text("Professor(a):", 110, currentY);
      doc.setFont("helvetica", "normal");
      const teachLines = doc.splitTextToSize(selectedCourse.teacher || "—", 120);
      doc.text(teachLines, 132, currentY);

      doc.setFont("helvetica", "bold");
      doc.text("Bimestre:", 260, currentY);
      doc.setFont("helvetica", "normal");
      doc.text(seedfBimester, 276, currentY);

      let row2Height = Math.max(compLines.length, teachLines.length, 1) * 4.5;
      currentY += Math.max(6, row2Height);

      // Detail row 3
      doc.setFont("helvetica", "bold");
      doc.text("Turno:", 15, currentY);
      doc.setFont("helvetica", "normal");
      const shiftLines = doc.splitTextToSize(seedfShift, 70);
      doc.text(shiftLines, 32, currentY);

      doc.setFont("helvetica", "bold");
      doc.text("Mês de Referência:", 110, currentY);
      doc.setFont("helvetica", "bold");
      doc.setTextColor(37, 99, 235); 
      doc.text(`${monthName.toUpperCase()} / ${seedfYear}`, 144, currentY);
      doc.setTextColor(15, 23, 42);

      doc.setFont("helvetica", "bold");
      doc.text("Aulas no Mês:", 240, currentY);
      doc.setFont("helvetica", "normal");
      doc.text(`${diarioSessions.length} encontros`, 265, currentY);

      currentY += 6;

      // Table building
      const daysInMonth = getDaysInMonth(seedfMonth, seedfYear);
      const tableHeaders = [
        "Nº",
        "Nome do Aluno",
        ...Array.from({ length: daysInMonth }, (_, i) => String(i + 1).padStart(2, "0")),
        "TF",
        "% F"
      ];

      const tableRows = enrolledStudents.map((student, idx) => {
        const studentAbsences = diarioSessions.filter(s => {
          const rec = s.records.find(r => r.studentId === student.id);
          return rec?.status === AttendanceStatus.ABSENT;
        }).length;
        
        const freq = diarioSessions.length > 0 
          ? Math.round(((diarioSessions.length - studentAbsences) / diarioSessions.length) * 100) 
          : 100;

        const dayCells = Array.from({ length: daysInMonth }, (_, i) => {
          const dayNum = i + 1;
          const dayStr = String(dayNum).padStart(2, '0');
          const monthStr = String(seedfMonth).padStart(2, '0');
          const dateStr = `${seedfYear}-${monthStr}-${dayStr}`;

          const session = diarioSessions.find(s => s.date === dateStr);
          if (!session) return "—"; 
          
          const record = session.records.find(r => r.studentId === student.id);
          if (!record) return "."; 
          
          if (record.status === AttendanceStatus.PRESENT) return ".";
          return record.status; 
        });

        return [
          String(idx + 1),
          student.name,
          ...dayCells,
          String(studentAbsences),
          `${freq}%`
        ];
      });

      const daysColStyles: Record<number, any> = {};
      for (let d = 2; d < 2 + daysInMonth; d++) {
        daysColStyles[d] = { cellWidth: 5.5, halign: "center", fontSize: 6.5 };
      }

      autoTable(doc, {
        startY: currentY + 4,
        head: [tableHeaders],
        body: tableRows,
        theme: "grid",
        headStyles: {
          fillColor: [15, 23, 42], // Match dark theme header
          textColor: [255, 255, 255],
          fontSize: 6.5,
          fontStyle: "bold",
          halign: "center",
          cellPadding: 1
        },
        styles: {
          fontSize: 6.5,
          cellPadding: 1,
          textColor: [30, 41, 59] 
        },
        columnStyles: {
          0: { cellWidth: 8, halign: "center", fontStyle: "bold" },
          1: { cellWidth: 50, fontStyle: "bold" },
          ...daysColStyles,
          [2 + daysInMonth]: { cellWidth: 10, halign: "center", fontStyle: "bold", textColor: [225, 29, 72] }, 
          [3 + daysInMonth]: { cellWidth: 12, halign: "center", fontStyle: "bold" }
        }
      });

      const finalY = (doc as any).lastAutoTable?.finalY || 130;
      const signatureStartY = Math.max(finalY + 12, 175);

      if (signatureStartY < 195) {
        doc.setDrawColor(148, 163, 184); 
        doc.setLineWidth(0.5);
        doc.line(20, signatureStartY, 100, signatureStartY);
        doc.line(120, signatureStartY, 200, signatureStartY);
        doc.line(215, signatureStartY, 275, signatureStartY);

        doc.setFont("helvetica", "normal");
        doc.setFontSize(7.5);
        doc.setTextColor(71, 85, 105);
        doc.text("Assinatura do Docente", 60, signatureStartY + 4, { align: "center" });
        doc.text("Visto da Coordenação Pedagógica", 160, signatureStartY + 4, { align: "center" });
        doc.text("Direção Escolar", 245, signatureStartY + 4, { align: "center" });

        doc.setFontSize(6.5);
        doc.text("Legenda: (.) Presença | (F) Falta | (J) Falta Justificada | (—) Sem Aula Registrada", 15, signatureStartY + 12);
        doc.text("Nota: Conforme regimento escolar da rede pública do DF, a frequência mínima exigida para aprovação é de 75%.", 15, signatureStartY + 15);
      }

      // Sponsors/Patrocinadores list
      let sponsorsList = [
        { name: selectedCourse.sponsor1Name, logo: selectedCourse.sponsor1Logo },
        { name: selectedCourse.sponsor2Name, logo: selectedCourse.sponsor2Logo },
        { name: selectedCourse.sponsor3Name, logo: selectedCourse.sponsor3Logo }
      ].filter(s => s.name || s.logo);

      if (sponsorsList.length === 0 && institution) {
        sponsorsList = [
          { name: institution.sponsor1Name, logo: institution.sponsor1Logo },
          { name: institution.sponsor2Name, logo: institution.sponsor2Logo },
          { name: institution.sponsor3Name, logo: institution.sponsor3Logo }
        ].filter(s => s.name || s.logo);
      }

      if (sponsorsList.length > 0) {
        let noteY = signatureStartY < 195 ? signatureStartY + 15 : finalY;
        let spY = noteY + 5;
        if (spY > 175) {
          doc.addPage();
          spY = 25;
        }

        doc.setDrawColor(226, 232, 240); // slate-200
        doc.setLineWidth(0.5);
        doc.line(15, spY, 282, spY);

        doc.setFont("helvetica", "bold");
        doc.setFontSize(8);
        doc.setTextColor(100, 116, 139); // slate-500
        doc.text("PATROCINADORES E APOIADORES DO CURSO:", 15, spY + 5);

        let currentX = 15;
        const colWidth = 65;
        sponsorsList.forEach((sp, i) => {
          const spX = currentX + (i * colWidth);
          doc.setFillColor(248, 250, 252); // slate-50
          doc.roundedRect(spX, spY + 8, 60, 16, 1.5, 1.5, "F");

          if (sp.logo) {
            try {
              doc.addImage(sp.logo, "PNG", spX + 2, spY + 9, 12, 12);
            } catch (imgErr) {
              console.error("Failed to add sponsor logo:", imgErr);
            }
          }

          doc.setFont("helvetica", sp.logo ? "normal" : "bold");
          doc.setFontSize(7);
          doc.setTextColor(51, 65, 85);
          
          const textX = sp.logo ? spX + 16 : spX + 4;
          const textY = spY + 17;
          const textMaxW = sp.logo ? 42 : 54;
          
          doc.text(sp.name || "Apoiador Oficial", textX, textY, { maxWidth: textMaxW });
        });
      }

      const filename = `diario_seedf_${selectedCourse.name.toLowerCase().replace(/\s+/g, "_")}_${monthName.toLowerCase()}_${seedfYear}.pdf`;
      doc.save(filename);
    } catch (e) {
      console.error("Erro ao gerar PDF do diário SEEDF:", e);
      alert("Houve um erro ao exportar o PDF do Diário SEEDF.");
    }
  };

  const handleSelectCourse = (course: Course) => {
    setSelectedCourse(course);
    setStep(2);
  };

  const handleStatusChange = (studentId: string, status: AttendanceStatus) => {
    setRecords(prev => ({
      ...prev,
      [studentId]: {
        ...prev[studentId],
        status
      }
    }));
  };

  const handleNotesChange = (studentId: string, notes: string) => {
    setRecords(prev => ({
      ...prev,
      [studentId]: {
        ...prev[studentId],
        notes
      }
    }));
  };

  // Quick Action Buttons
  const markAllAs = (status: AttendanceStatus) => {
    setRecords(prev => {
      const updated = { ...prev };
      Object.keys(updated).forEach(studentId => {
        updated[studentId] = {
          ...updated[studentId],
          status
        };
      });
      return updated;
    });
  };

  const handleSave = () => {
    if (!selectedCourse) return;
    if (!sessionDate) {
      alert("Por favor, selecione a data da aula.");
      return;
    }
    if (!sessionTitle.trim()) {
      alert("Por favor, informe o tema da aula.");
      return;
    }

    // Format final list of records
    const recordsList: AttendanceRecord[] = enrolledStudents.map(student => {
      const rec = records[student.id];
      return {
        studentId: student.id,
        status: rec?.status || AttendanceStatus.PRESENT,
        notes: rec?.notes || undefined
      };
    });

    const newSession: Session = {
      id: `sess_${selectedCourse.id}_${Date.now()}`,
      courseId: selectedCourse.id,
      date: sessionDate,
      title: sessionTitle.trim(),
      records: recordsList,
      startTime: sessionStartTime || undefined,
      endTime: sessionEndTime || undefined
    };

    onSaveSession(newSession);
    setGeneratedCount(0); // single session
    setStep(3); // Go to success feedback screen
  };

  const handleSaveBatchPeriod = () => {
    if (!selectedCourse) return;
    if (!periodStartDate || !periodEndDate) {
      alert("Por favor, preencha a Data de Início e Término do período.");
      return;
    }
    if (selectedWeekdays.length === 0) {
      alert("Por favor, selecione ao menos um dia da semana.");
      return;
    }
    if (!batchTopicPrefix.trim()) {
      alert("Por favor, informe o prefixo para os temas das chamadas.");
      return;
    }

    // Parse start & end dates
    const start = new Date(periodStartDate + "T00:00:00");
    const end = new Date(periodEndDate + "T00:00:00");
    
    if (end < start) {
      alert("A data de término não pode ser anterior à data de início.");
      return;
    }

    const dates: string[] = [];
    const current = new Date(start);
    
    while (current <= end) {
      const dayOfWeek = current.getDay(); // 0 = Sun, 1 = Mon...
      if (selectedWeekdays.includes(dayOfWeek)) {
        dates.push(current.toISOString().split("T")[0]);
      }
      current.setDate(current.getDate() + 1);
    }

    if (dates.length === 0) {
      alert("Nenhuma aula encontrada nos dias da semana escolhidos para o período de datas especificado.");
      return;
    }

    // Default status: PRESENT for all enrolled students
    const defaultRecords: AttendanceRecord[] = enrolledStudents.map(student => ({
      studentId: student.id,
      status: AttendanceStatus.PRESENT
    }));

    // Create a series of sessions in memory/state
    dates.forEach((dateStr, idx) => {
      const dateObj = new Date(dateStr + "T00:00:00");
      const formattedDate = dateObj.toLocaleDateString("pt-BR");
      
      const batchSession: Session = {
        id: `sess_${selectedCourse.id}_${Date.now()}_${idx}`,
        courseId: selectedCourse.id,
        date: dateStr,
        title: `${batchTopicPrefix.trim().toUpperCase()} (${formattedDate})`,
        records: defaultRecords,
        startTime: sessionStartTime || undefined,
        endTime: sessionEndTime || undefined
      };
      
      onSaveSession(batchSession);
    });

    setGeneratedCount(dates.length);
    setStep(3); // Go to success feedback screen
  };

  const handlePrintSessionReceipt = () => {
    if (!selectedCourse) return;
    try {
      const doc = new jsPDF();

      // Top header banner
      doc.setFillColor(37, 99, 235); // blue-500
      doc.rect(0, 0, 210, 35, "F");
      
      doc.setTextColor(255, 255, 255);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(16);
      doc.text("COMPROVANTE DE REGISTRO DE CHAMADA", 15, 15);
      
      doc.setFont("helvetica", "normal");
      doc.setFontSize(9);
      doc.text("SISTEMA DE GESTÃO ACADÊMICA — DIÁRIO DE CLASSE", 15, 22);
      doc.text(`Emitido em: ${new Date().toLocaleDateString("pt-BR")} às ${new Date().toLocaleTimeString("pt-BR")}`, 15, 28);

      // Add Course/Institution Logo in Header if exists
      const headerLogo = selectedCourse.logo || institution?.logo;
      if (headerLogo) {
        try {
          doc.setFillColor(255, 255, 255);
          doc.roundedRect(165, 3, 30, 29, 3, 3, "F");
          doc.addImage(headerLogo, "PNG", 167, 5, 26, 25);
        } catch (logoErr) {
          console.error("Failed to add logo to Daily Presence Receipt:", logoErr);
        }
      }

      // Section 1: Detalhes da Aula
      doc.setTextColor(15, 23, 42); // slate-900
      doc.setFont("helvetica", "bold");
      doc.setFontSize(11);
      doc.text("DETALHES DA AULA MINISTRADA", 15, 48);
      
      doc.setDrawColor(226, 232, 240); // slate-200
      doc.setLineWidth(0.5);
      doc.line(15, 51, 195, 51);

      // Roll call statistics
      const totalStudentsCount = enrolledStudents.length;
      const recordsValues = Object.values(records) as Array<{ status: AttendanceStatus; notes: string }>;
      const presentCount = recordsValues.filter(r => r.status === AttendanceStatus.PRESENT).length;
      const justifiedCount = recordsValues.filter(r => r.status === AttendanceStatus.JUSTIFIED).length;
      const absentCount = recordsValues.filter(r => r.status === AttendanceStatus.ABSENT).length;
      const rate = totalStudentsCount > 0 ? Math.round(((presentCount + justifiedCount) / totalStudentsCount) * 100) : 100;

      let infoY = 58;

      doc.setFont("helvetica", "bold");
      doc.setFontSize(9.5);
      doc.text("Curso / Turma:", 15, infoY);
      doc.setFont("helvetica", "normal");
      const courseLines = doc.splitTextToSize(selectedCourse.name, 60);
      doc.text(courseLines, 45, infoY);

      doc.setFont("helvetica", "bold");
      doc.text("Matriculados:", 115, infoY);
      doc.setFont("helvetica", "normal");
      doc.text(`${totalStudentsCount} alunos`, 145, infoY);

      infoY += Math.max(6, courseLines.length * 5);

      doc.setFont("helvetica", "bold");
      doc.text("Tema da Aula:", 15, infoY);
      doc.setFont("helvetica", "normal");
      const titleLines = doc.splitTextToSize(sessionTitle || "Aula Regular", 60);
      doc.text(titleLines, 45, infoY);

      doc.setFont("helvetica", "bold");
      doc.text("Presentes (P):", 115, infoY);
      doc.setFont("helvetica", "normal");
      doc.text(`${presentCount} alunos`, 145, infoY);

      infoY += Math.max(6, titleLines.length * 5);

      doc.setFont("helvetica", "bold");
      doc.text("Professor:", 15, infoY);
      doc.setFont("helvetica", "normal");
      const teacherLines = doc.splitTextToSize(selectedCourse.teacher || "—", 60);
      doc.text(teacherLines, 45, infoY);

      doc.setFont("helvetica", "bold");
      doc.text("Justificados (J):", 115, infoY);
      doc.setFont("helvetica", "normal");
      doc.text(`${justifiedCount} alunos`, 145, infoY);

      infoY += Math.max(6, teacherLines.length * 5);

      doc.setFont("helvetica", "bold");
      doc.text("Data Realização:", 15, infoY);
      doc.setFont("helvetica", "normal");
      const dateStr = sessionDate ? new Date(sessionDate + "T00:00:00").toLocaleDateString("pt-BR") : new Date().toLocaleDateString("pt-BR");
      const timeStr = sessionStartTime && sessionEndTime ? ` (${sessionStartTime} - ${sessionEndTime})` : "";
      doc.text(dateStr + timeStr, 45, infoY);

      doc.setFont("helvetica", "bold");
      doc.text("Faltas (F):", 115, infoY);
      doc.setFont("helvetica", "normal");
      doc.text(`${absentCount} alunos`, 145, infoY);

      infoY += 7;

      doc.setFont("helvetica", "bold");
      doc.text("Aproveitamento:", 15, infoY);
      doc.setFont("helvetica", "bold");
      doc.setTextColor(rate >= 85 ? 37 : 225, rate >= 85 ? 99 : 100, rate >= 85 ? 235 : 50);
      doc.text(`${rate}% de Presença Global`, 45, infoY);
      doc.setTextColor(15, 23, 42);

      infoY += 11;

      // Section 2: Tabela de Alunos e Chamada
      doc.setFont("helvetica", "bold");
      doc.setFontSize(11);
      doc.text("LISTA DE PRESENÇA DA SALA", 15, infoY);
      doc.line(15, infoY + 3, 195, infoY + 3);

      const tableHeaders = ["Matrícula", "Nome do Aluno", "Status", "Justificativa / Anotação"];
      const tableRows = enrolledStudents.map(student => {
        const rec = records[student.id];
        const statusLabel = rec?.status === "P" ? "P (Presente)" : rec?.status === "J" ? "J (Justificado)" : "F (Falta)";
        return [
          student.registrationNumber,
          student.name,
          statusLabel,
          rec?.notes || "—"
        ];
      });

      autoTable(doc, {
        startY: infoY + 6,
        head: [tableHeaders],
        body: tableRows,
        theme: "striped",
        headStyles: {
          fillColor: [37, 99, 235],
          textColor: [255, 255, 255],
          fontSize: 8.5,
          fontStyle: "bold"
        },
        styles: {
          fontSize: 8.5,
          cellPadding: 2.5,
          textColor: [51, 65, 85]
        },
        columnStyles: {
          0: { fontStyle: "bold", font: "courier", cellWidth: 25 },
          1: { fontStyle: "bold", cellWidth: 65 },
          2: { fontStyle: "bold", cellWidth: 30 },
          3: { cellWidth: "auto" }
        }
      });

      // Signature Block
      const finalY = (doc as any).lastAutoTable?.finalY || 130;
      const signatureStartY = finalY + 22;
      
      if (signatureStartY < 270) {
        doc.setDrawColor(203, 213, 225); // slate-300
        doc.line(20, signatureStartY, 95, signatureStartY);
        doc.line(115, signatureStartY, 190, signatureStartY);

        doc.setFont("helvetica", "normal");
        doc.setFontSize(8.5);
        doc.text("Assinatura do Docente", 38, signatureStartY + 5);
        doc.text("Coordenação Pedagógica", 133, signatureStartY + 5);
      }

      // Sponsors/Patrocinadores section
      let sponsorsList = [
        { name: selectedCourse.sponsor1Name, logo: selectedCourse.sponsor1Logo },
        { name: selectedCourse.sponsor2Name, logo: selectedCourse.sponsor2Logo },
        { name: selectedCourse.sponsor3Name, logo: selectedCourse.sponsor3Logo }
      ].filter(s => s.name || s.logo);

      if (sponsorsList.length === 0 && institution) {
        sponsorsList = [
          { name: institution.sponsor1Name, logo: institution.sponsor1Logo },
          { name: institution.sponsor2Name, logo: institution.sponsor2Logo },
          { name: institution.sponsor3Name, logo: institution.sponsor3Logo }
        ].filter(s => s.name || s.logo);
      }

      if (sponsorsList.length > 0) {
        const finalSigY = signatureStartY < 270 ? signatureStartY + 5 : finalY;
        let spY = finalSigY + 12;
        if (spY > 255) {
          doc.addPage();
          spY = 25;
        }

        doc.setDrawColor(226, 232, 240); // slate-200
        doc.setLineWidth(0.5);
        doc.line(15, spY, 195, spY);

        doc.setFont("helvetica", "bold");
        doc.setFontSize(8);
        doc.setTextColor(100, 116, 139); // slate-500
        doc.text("PATROCINADORES E APOIADORES:", 15, spY + 5);

        let currentX = 15;
        const colWidth = 60;
        sponsorsList.forEach((sp, i) => {
          const spX = currentX + (i * colWidth);
          doc.setFillColor(248, 250, 252); // slate-50
          doc.roundedRect(spX, spY + 8, 55, 16, 1.5, 1.5, "F");

          if (sp.logo) {
            try {
              doc.addImage(sp.logo, "PNG", spX + 2, spY + 9, 12, 12);
            } catch (imgErr) {
              console.error("Failed to add sponsor logo:", imgErr);
            }
          }

          doc.setFont("helvetica", sp.logo ? "normal" : "bold");
          doc.setFontSize(7);
          doc.setTextColor(51, 65, 85);
          
          const textX = sp.logo ? spX + 16 : spX + 4;
          const textY = spY + 17;
          const textMaxW = sp.logo ? 36 : 47;
          
          doc.text(sp.name || "Apoiador Oficial", textX, textY, { maxWidth: textMaxW });
        });
      }

      doc.save(`chamada_${selectedCourse.id}_${sessionDate}.pdf`);
    } catch (e) {
      console.error("Erro ao gerar PDF da chamada:", e);
      alert("Houve um erro ao exportar o PDF do comprovante de chamada.");
    }
  };

  const handleReset = () => {
    setSelectedCourse(null);
    setSessionTitle("");
    setStep(1);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      
      {/* Step Progress Visualizer */}
      <div className="flex items-center justify-center gap-2 mb-4 bg-white border border-slate-100 p-4 rounded-2xl shadow-2xs no-print">
        <div className="flex items-center gap-2">
          <span className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${
            step >= 1 ? "bg-blue-600 text-white" : "bg-slate-100 text-slate-400"
          }`}>1</span>
          <span className="text-xs font-bold text-slate-700">Escolher Curso</span>
        </div>
        <ChevronRight className="w-4 h-4 text-slate-300" />
        <div className="flex items-center gap-2">
          <span className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${
            step >= 2 ? "bg-blue-600 text-white" : "bg-slate-100 text-slate-400"
          }`}>2</span>
          <span className="text-xs font-bold text-slate-700">Chamada & Presenças</span>
        </div>
        <ChevronRight className="w-4 h-4 text-slate-300" />
        <div className="flex items-center gap-2">
          <span className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${
            step >= 3 ? "bg-blue-600 text-white" : "bg-slate-100 text-slate-400"
          }`}>3</span>
          <span className="text-xs font-bold text-slate-700">Sucesso</span>
        </div>
      </div>

      <AnimatePresence mode="wait">
        {/* STEP 1: CHOOSE COURSE */}
        {step === 1 && (
          <motion.div
            key="step1"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="space-y-6"
          >
            <div>
              <h2 className="text-2xl font-bold font-display text-slate-900">Iniciar Nova Chamada</h2>
              <p className="text-slate-500 text-xs mt-1">Selecione para qual turma deseja registrar as presenças da aula de hoje.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {courses.map(course => {
                const enrolledCount = students.filter(s => s.courseIds.includes(course.id)).length;
                return (
                  <div
                    key={course.id}
                    onClick={() => handleSelectCourse(course)}
                    className="bg-white border border-slate-100 hover:border-blue-300 rounded-2xl p-6 shadow-2xs hover:shadow-xs cursor-pointer transition-all duration-150 flex flex-col justify-between group text-left"
                  >
                    <div className="space-y-2">
                      <span className="px-2 py-0.5 bg-slate-50 border border-slate-100 text-slate-500 text-[10px] font-bold uppercase rounded-md">
                        {course.category || "Geral"}
                      </span>
                      <h3 className="text-base font-bold text-slate-800 group-hover:text-blue-700 transition-colors">
                        {course.name}
                      </h3>
                      <p className="text-xs text-slate-400 font-medium">{course.teacher}</p>
                    </div>

                    <div className="mt-6 pt-4 border-t border-slate-50 flex items-center justify-between text-xs text-slate-500 font-semibold">
                      <span>{enrolledCount} {enrolledCount === 1 ? 'aluno matriculado' : 'alunos matriculados'}</span>
                      <span className="text-blue-600 group-hover:translate-x-1 transition-transform duration-150 flex items-center gap-1">
                        Selecionar <ChevronRight className="w-4 h-4" />
                      </span>
                    </div>
                  </div>
                );
              })}

              {courses.length === 0 && (
                <div className="col-span-full bg-white border border-slate-100 rounded-2xl py-12 text-center text-slate-400">
                  <BookOpen className="w-10 h-10 mx-auto text-slate-300 mb-2" />
                  <p className="font-bold text-slate-600 text-sm">Nenhum curso cadastrado ainda</p>
                  <p className="text-xs text-slate-400 mt-1">Crie um curso na aba 'Cursos' antes de lançar chamadas.</p>
                </div>
              )}
            </div>
          </motion.div>
        )}

        {/* STEP 2: DETAILS & ROLL CALL */}
        {step === 2 && selectedCourse && (
          <motion.div
            key="step2"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="space-y-6"
          >
            {/* Mode Selector Tab Bar */}
            <div className="flex flex-col sm:flex-row bg-slate-200/60 p-1 rounded-2xl w-full max-w-xl mx-auto no-print gap-1">
              <button
                type="button"
                onClick={() => setAttendanceMode("single")}
                className={`flex-1 py-2 px-3 text-center text-xs font-bold rounded-xl transition-all duration-150 ${
                  attendanceMode === "single"
                    ? "bg-white text-blue-800 shadow-sm"
                    : "text-slate-500 hover:text-slate-700 hover:bg-slate-300/25"
                }`}
              >
                Lançar Aula Única
              </button>
              <button
                type="button"
                onClick={() => setAttendanceMode("period")}
                className={`flex-1 py-2 px-3 text-center text-xs font-bold rounded-xl transition-all duration-150 ${
                  attendanceMode === "period"
                    ? "bg-white text-blue-800 shadow-sm"
                    : "text-slate-500 hover:text-slate-700 hover:bg-slate-300/25"
                }`}
              >
                Gerar Período Letivo
              </button>
              <button
                type="button"
                onClick={() => setAttendanceMode("seedf")}
                className={`flex-1 py-2 px-3 text-center text-xs font-bold rounded-xl transition-all duration-150 ${
                  attendanceMode === "seedf"
                    ? "bg-white text-blue-800 shadow-sm"
                    : "text-slate-500 hover:text-slate-700 hover:bg-slate-300/25"
                }`}
              >
                🇧🇷 Diário SEEDF (Grade)
              </button>
            </div>

            {/* IF SINGLE MODE: Render normal form and student checklist */}
            {attendanceMode === "single" && (
              <>
                {/* Session Header Details Form */}
                <div className="bg-white border border-slate-100 rounded-2xl p-6 shadow-2xs space-y-4">
                  <div className="flex justify-between items-start">
                    <div>
                      <button
                        onClick={() => setStep(1)}
                        className="flex items-center gap-1 text-xs text-slate-400 hover:text-slate-600 font-semibold mb-2 transition-colors"
                      >
                        <ChevronLeft className="w-4 h-4" /> Voltar à seleção de cursos
                      </button>
                      <h3 className="text-lg font-bold text-slate-900 font-display">Registrando Presença em: <span className="text-blue-700">{selectedCourse.name}</span></h3>
                      <p className="text-xs text-slate-400 font-medium">Preencha o conteúdo da aula e marque a presença de cada estudante.</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-4 gap-4 pt-2">
                    <div className="space-y-1 md:col-span-1">
                      <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1"><Calendar className="w-3.5 h-3.5" /> Data da Aula</label>
                      <input
                        type="date"
                        required
                        value={sessionDate}
                        onChange={e => setSessionDate(e.target.value)}
                        className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-blue-500"
                      />
                    </div>
                    <div className="space-y-1 md:col-span-3">
                      <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1"><FileText className="w-3.5 h-3.5" /> Tema / Conteúdo da Aula *</label>
                      <input
                        type="text"
                        required
                        value={sessionTitle}
                        onChange={e => setSessionTitle(e.target.value)}
                        placeholder="Ex: Aula 08 - Integração com Banco de Dados e Migrações"
                        className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-blue-500"
                      />
                    </div>
                    <div className="space-y-1 md:col-span-1">
                      <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1"><Clock className="w-3.5 h-3.5" /> Início da Aula</label>
                      <input
                        type="time"
                        value={sessionStartTime}
                        onChange={e => setSessionStartTime(e.target.value)}
                        className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-blue-500 font-semibold text-slate-700"
                      />
                    </div>
                    <div className="space-y-1 md:col-span-1">
                      <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1"><Clock className="w-3.5 h-3.5" /> Término da Aula</label>
                      <input
                        type="time"
                        value={sessionEndTime}
                        onChange={e => setSessionEndTime(e.target.value)}
                        className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-blue-500 font-semibold text-slate-700"
                      />
                    </div>
                    <div className="md:col-span-2 flex items-center pt-4">
                      {selectedCourse.startTime && selectedCourse.endTime ? (
                        <div className="text-[10px] text-emerald-700 bg-emerald-50 border border-emerald-100/60 px-3 py-1.5 rounded-xl flex items-center gap-1.5 w-full font-medium">
                          <Sparkles className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                          <span>Preenchido com o horário padrão ({selectedCourse.startTime} às {selectedCourse.endTime}).</span>
                        </div>
                      ) : (
                        <div className="text-[10px] text-amber-700 bg-amber-50 border border-amber-100/60 px-3 py-1.5 rounded-xl flex items-center gap-1.5 w-full font-medium">
                          <Info className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                          <span>Sem horário padrão definido para esta disciplina.</span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Roll Call Panel */}
                <div className="bg-white border border-slate-100 rounded-2xl p-6 shadow-2xs space-y-6">
                  <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4 border-b border-slate-50 pb-4">
                    <div>
                      <h4 className="font-bold text-slate-900 font-display">Lista de Alunos ({enrolledStudents.length})</h4>
                      <p className="text-xs text-slate-400">Clique para alternar o status de presença de cada um.</p>
                    </div>
                    
                    {/* Bulk Actions Bar */}
                    <div className="flex flex-wrap gap-2 text-xs font-semibold w-full sm:w-auto">
                      <button
                        type="button"
                        onClick={() => markAllAs(AttendanceStatus.PRESENT)}
                        className="flex-1 sm:flex-initial px-3 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 rounded-lg transition-colors text-center"
                      >
                        Todos Presentes
                      </button>
                      <button
                        type="button"
                        onClick={() => markAllAs(AttendanceStatus.ABSENT)}
                        className="flex-1 sm:flex-initial px-3 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 rounded-lg transition-colors text-center"
                      >
                        Todos Faltosos
                      </button>
                    </div>
                  </div>

                  {/* Grid of students to mark attendance */}
                  <div className="space-y-3.5">
                    {enrolledStudents.map((student, index) => {
                      const r = records[student.id] || { status: AttendanceStatus.PRESENT, notes: "" };
                      
                      return (
                        <div
                          key={student.id}
                          className="flex flex-col sm:flex-row sm:items-center justify-between p-4 border border-slate-100 hover:border-slate-200 rounded-2xl bg-slate-50/20 gap-4 transition-all duration-150"
                        >
                          <div className="space-y-1">
                            <div className="flex items-center gap-2">
                              <span className="text-xs font-bold font-mono text-slate-400 bg-slate-50 border border-slate-100 px-1.5 py-0.5 rounded">
                                {index + 1}
                              </span>
                              <span className="font-semibold text-slate-800 text-sm">{student.name}</span>
                            </div>
                            <p className="text-[11px] text-slate-400 font-mono pl-6">Matrícula: {student.registrationNumber}</p>
                          </div>

                          <div className="flex flex-col sm:items-end gap-2">
                            {/* Selector Segment */}
                            <div className="inline-flex p-1 bg-slate-100 rounded-xl max-w-xs shrink-0 self-start sm:self-auto">
                              <button
                                type="button"
                                onClick={() => handleStatusChange(student.id, AttendanceStatus.PRESENT)}
                                className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all duration-150 ${
                                  r.status === AttendanceStatus.PRESENT
                                    ? "bg-blue-600 text-white shadow-sm"
                                    : "text-slate-500 hover:bg-slate-200"
                                }`}
                              >
                                Presente (P)
                              </button>
                              <button
                                type="button"
                                onClick={() => handleStatusChange(student.id, AttendanceStatus.ABSENT)}
                                className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all duration-150 ${
                                  r.status === AttendanceStatus.ABSENT
                                    ? "bg-rose-600 text-white shadow-sm"
                                    : "text-slate-500 hover:bg-slate-200"
                                }`}
                              >
                                Falta (F)
                              </button>
                              <button
                                type="button"
                                onClick={() => handleStatusChange(student.id, AttendanceStatus.JUSTIFIED)}
                                className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all duration-150 ${
                                  r.status === AttendanceStatus.JUSTIFIED
                                    ? "bg-amber-500 text-white shadow-sm"
                                    : "text-slate-500 hover:bg-slate-200"
                                }`}
                              >
                                Justificado (J)
                              </button>
                            </div>

                            {/* Notes input for Justified or absent students */}
                            {r.status !== AttendanceStatus.PRESENT && (
                              <motion.div
                                initial={{ opacity: 0, height: 0 }}
                                animate={{ opacity: 1, height: "auto" }}
                                className="w-full sm:w-64"
                              >
                                <input
                                  type="text"
                                  value={r.notes}
                                  onChange={e => handleNotesChange(student.id, e.target.value)}
                                  placeholder={r.status === AttendanceStatus.JUSTIFIED ? "Motivo: Atestado, Trabalho, etc." : "Observações (opcional)"}
                                  className="w-full px-3 py-1.5 border border-amber-200 focus:border-amber-500 rounded-lg text-[11px] focus:outline-none bg-amber-50/10 placeholder-slate-400"
                                />
                              </motion.div>
                            )}
                          </div>
                        </div>
                      );
                    })}

                    {enrolledStudents.length === 0 && (
                      <div className="text-center py-12 text-slate-400">
                        <AlertCircle className="w-10 h-10 mx-auto text-slate-300 mb-2" />
                        <p className="font-semibold text-slate-600 text-sm">Sem alunos matriculados neste curso</p>
                        <p className="text-xs text-slate-400 mt-1">Por favor, acesse a aba 'Cursos', abra este curso e matricule alunos.</p>
                      </div>
                    )}
                  </div>

                  {/* Save Trigger Actions */}
                  {enrolledStudents.length > 0 && (
                    <div className="pt-6 border-t border-slate-100 flex flex-col-reverse sm:flex-row justify-between items-stretch sm:items-center gap-3">
                      <button
                        type="button"
                        onClick={() => setStep(1)}
                        className="px-4 py-2 border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-xl text-xs font-semibold transition-colors flex items-center justify-center gap-1.5 w-full sm:w-auto"
                      >
                        <ChevronLeft className="w-4 h-4" /> Cancelar
                      </button>
                      <button
                        type="button"
                        onClick={handleSave}
                        className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold shadow-sm hover:shadow-xs transition-all flex items-center justify-center gap-1.5 w-full sm:w-auto"
                      >
                        <Check className="w-4 h-4" /> Salvar Lista de Presença
                      </button>
                    </div>
                  )}
                </div>
              </>
            )}

            {/* IF PERIOD LETIVO MODE: Render period configuration scheduler */}
            {attendanceMode === "period" && (
              <div className="bg-white border border-slate-100 rounded-2xl p-6 shadow-2xs space-y-6">
                <div>
                  <button
                    onClick={() => setStep(1)}
                    className="flex items-center gap-1 text-xs text-slate-400 hover:text-slate-600 font-semibold mb-2 transition-colors"
                  >
                    <ChevronLeft className="w-4 h-4" /> Voltar à seleção de cursos
                  </button>
                  <h3 className="text-lg font-bold text-slate-900 font-display">
                    Planejar Período Letivo em: <span className="text-blue-700">{selectedCourse.name}</span>
                  </h3>
                  <p className="text-xs text-slate-400 font-medium">
                    Gere automaticamente diários de presença em lote para todas as datas de aula deste período.
                  </p>
                </div>

                {/* Info Helper Banner */}
                <div className="p-4 bg-blue-50/50 border border-blue-100 rounded-xl flex items-start gap-3">
                  <Info className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                  <p className="text-[11px] leading-relaxed text-blue-800 font-medium">
                    Ao confirmar, o sistema criará folhas de presença individuais pré-preenchidas para todos os alunos em cada dia selecionado do intervalo de datas. Você poderá registrar presenças e faltas abrindo cada aula no histórico posteriormente.
                  </p>
                </div>

                <div className="space-y-4 pt-2">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5" /> Data de Início do Período *
                      </label>
                      <input
                        type="date"
                        required
                        value={periodStartDate}
                        onChange={e => setPeriodStartDate(e.target.value)}
                        className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-blue-500 bg-white"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5" /> Data de Término do Período *
                      </label>
                      <input
                        type="date"
                        required
                        value={periodEndDate}
                        onChange={e => setPeriodEndDate(e.target.value)}
                        className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-blue-500 bg-white"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">
                      Dias da Semana com Aulas *
                    </label>
                    <div className="flex flex-wrap gap-2">
                      {WEEKDAYS.map(day => {
                        const isSelected = selectedWeekdays.includes(day.value);
                        return (
                          <button
                            type="button"
                            key={day.value}
                            onClick={() => {
                              setSelectedWeekdays(prev => 
                                prev.includes(day.value)
                                  ? prev.filter(v => v !== day.value)
                                  : [...prev, day.value]
                              );
                            }}
                            className={`px-3 py-2 text-xs font-semibold rounded-xl border transition-all duration-150 ${
                              isSelected 
                                ? "bg-blue-600 text-white border-blue-600 shadow-3xs" 
                                : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100"
                            }`}
                          >
                            {day.label}
                          </button>
                        );
                      })}
                    </div>
                    <p className="text-[10px] text-slate-400 italic">Dica: Selecione os dias em que ocorrem as aulas deste curso.</p>
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1">
                      <FileText className="w-3.5 h-3.5" /> Prefixo / Tema Padrão das Chamadas *
                    </label>
                    <input
                      type="text"
                      required
                      value={batchTopicPrefix}
                      onChange={e => setBatchTopicPrefix(e.target.value)}
                      placeholder="Ex: Aula de Física III, Aula Regular, Módulo 1"
                      className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-blue-500"
                    />
                  </div>
                </div>

                <div className="pt-6 border-t border-slate-100 flex flex-col-reverse sm:flex-row justify-between items-stretch sm:items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="px-4 py-2 border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-xl text-xs font-semibold transition-colors flex items-center justify-center gap-1.5 w-full sm:w-auto"
                  >
                    <ChevronLeft className="w-4 h-4" /> Cancelar
                  </button>
                  <button
                    type="button"
                    onClick={handleSaveBatchPeriod}
                    className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold shadow-sm hover:shadow-xs transition-all flex items-center justify-center gap-1.5 w-full sm:w-auto"
                  >
                    <CalendarRange className="w-4 h-4" /> Gerar Cronograma de Chamadas
                  </button>
                </div>
              </div>
            )}

            {/* IF SEEDF MODE: Render monthly grid attendance */}
            {attendanceMode === "seedf" && (
              <div className="space-y-6">
                {/* Header Information (Identificação do Diário) */}
                <div className="bg-white border border-slate-100 rounded-2xl p-6 shadow-2xs space-y-4 text-left">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-3 border-b border-slate-50">
                    <div>
                      <button
                        onClick={() => setStep(1)}
                        className="flex items-center gap-1 text-xs text-slate-400 hover:text-slate-600 font-semibold mb-1 transition-colors"
                      >
                        <ChevronLeft className="w-4 h-4" /> Voltar à seleção de cursos
                      </button>
                      <h3 className="text-lg font-bold text-slate-900 font-display flex items-center gap-2">
                        <span>Diário de Classe Eletrônico (SEEDF)</span>
                        <span className="px-2 py-0.5 bg-blue-50 border border-blue-200 text-blue-700 text-[10px] font-bold rounded-md uppercase font-sans">DF</span>
                      </h3>
                      <p className="text-xs text-slate-400">Dados oficiais da unidade escolar e parametrização do registro de frequência bimonual/mensal.</p>
                    </div>
                    <button
                      type="button"
                      onClick={handleExportSEEDFDiarioPDF}
                      className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-semibold shadow-xs flex items-center justify-center gap-1.5 self-start sm:self-auto transition-colors"
                    >
                      <Printer className="w-4 h-4 text-blue-400" /> Exportar Diário (PDF)
                    </button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Mês de Referência</label>
                      <select
                        value={seedfMonth}
                        onChange={e => setSeedfMonth(Number(e.target.value))}
                        className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-blue-500 bg-white"
                      >
                        {MONTHS_PT.map(m => (
                          <option key={m.value} value={m.value}>{m.label}</option>
                        ))}
                      </select>
                    </div>
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Ano Letivo</label>
                      <select
                        value={seedfYear}
                        onChange={e => setSeedfYear(Number(e.target.value))}
                        className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-blue-500 bg-white"
                      >
                        <option value={2026}>2026</option>
                        <option value={2025}>2025</option>
                        <option value={2024}>2024</option>
                      </select>
                    </div>
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Coordenação Regional de Ensino (CRE)</label>
                      <select
                        value={seedfCre}
                        onChange={e => setSeedfCre(e.target.value)}
                        className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-blue-500 bg-white"
                      >
                        <option value="CRE Plano Piloto">CRE Plano Piloto</option>
                        <option value="CRE Ceilândia">CRE Ceilândia</option>
                        <option value="CRE Taguatinga">CRE Taguatinga</option>
                        <option value="CRE Samambaia">CRE Samambaia</option>
                        <option value="CRE Sobradinho">CRE Sobradinho</option>
                        <option value="CRE Planaltina">CRE Planaltina</option>
                        <option value="CRE Gama">CRE Gama</option>
                        <option value="CRE Santa Maria">CRE Santa Maria</option>
                        <option value="CRE Recanto das Emas">CRE Recanto das Emas</option>
                        <option value="CRE Guará">CRE Guará</option>
                        <option value="CRE São Sebastião">CRE São Sebastião</option>
                        <option value="CRE Brazlândia">CRE Brazlândia</option>
                        <option value="CRE Paranoá">CRE Paranoá</option>
                        <option value="CRE Núcleo Bandeirante">CRE Núcleo Bandeirante</option>
                      </select>
                    </div>
                    <div className="space-y-1 md:col-span-2">
                      <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Unidade Escolar / Escola Pública</label>
                      <input
                        type="text"
                        value={seedfSchool}
                        onChange={e => setSeedfSchool(e.target.value)}
                        placeholder="Ex: CEF 01 de Brasília"
                        className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-blue-500 bg-white"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Turno</label>
                      <select
                        value={seedfShift}
                        onChange={e => setSeedfShift(e.target.value)}
                        className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-blue-500 bg-white"
                      >
                        <option value="Matutino">Matutino</option>
                        <option value="Vespertino">Vespertino</option>
                        <option value="Noturno">Noturno</option>
                        <option value="Integral">Integral</option>
                      </select>
                    </div>
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Bimestre de Referência</label>
                      <select
                        value={seedfBimester}
                        onChange={e => setSeedfBimester(e.target.value)}
                        className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-blue-500 bg-white"
                      >
                        <option value="1º Bimestre">1º Bimestre</option>
                        <option value="2º Bimestre">2º Bimestre</option>
                        <option value="3º Bimestre">3º Bimestre</option>
                        <option value="4º Bimestre">4º Bimestre</option>
                      </select>
                    </div>
                    <div className="space-y-1 md:col-span-2">
                      <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Pesquisar Aluno</label>
                      <input
                        type="text"
                        value={diarioStudentSearch}
                        onChange={e => setDiarioStudentSearch(e.target.value)}
                        placeholder="Filtrar alunos por nome..."
                        className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-blue-500 bg-white"
                      />
                    </div>
                  </div>
                </div>

                {/* THE GRID PANEL */}
                <div className="bg-white border border-slate-100 rounded-2xl shadow-2xs overflow-hidden text-left">
                  <div className="p-4 bg-slate-50 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <h4 className="font-bold text-slate-800 text-sm">Grade de Presenças Mensal</h4>
                      <p className="text-[11px] text-slate-400">Selecione o dia no topo para Ativar/Desativar aula. Clique nas células dos alunos para alternar: <strong>(.) Presente</strong>, <strong>(F) Falta</strong>, <strong>(J) Justificada</strong>.</p>
                    </div>
                    <div className="flex gap-4 text-xs font-semibold text-slate-600 self-start sm:self-auto">
                      <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-blue-500 inline-block"></span> Presente (.)</span>
                      <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-rose-500 inline-block"></span> Falta (F)</span>
                      <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-amber-500 inline-block"></span> Justificado (J)</span>
                    </div>
                  </div>

                  {/* SCROLLABLE GRID TABLE CONTAINER */}
                  <div className="overflow-x-auto">
                    <table className="w-full border-collapse text-[11px]">
                      <thead>
                        <tr className="bg-slate-50 border-b border-slate-100">
                          <th className="p-3 text-left font-bold text-slate-600 border-r border-slate-100 min-w-[200px] sticky left-0 bg-slate-50 z-10">Aluno</th>
                          {Array.from({ length: getDaysInMonth(seedfMonth, seedfYear) }, (_, i) => {
                            const dayNum = i + 1;
                            const dayStr = String(dayNum).padStart(2, '0');
                            const monthStr = String(seedfMonth).padStart(2, '0');
                            const dateStr = `${seedfYear}-${monthStr}-${dayStr}`;
                            
                            const daySess = diarioSessions.find(s => s.date === dateStr);
                            const isActive = !!daySess;
                            const dayWLabel = getDayOfWeekLabel(dayNum);
                            const weekend = isWeekend(dayNum);

                            return (
                              <th 
                                key={dayNum} 
                                className={`text-center py-1 border-r border-slate-100 select-none min-w-[32px] cursor-pointer hover:bg-blue-50 transition-colors ${
                                  isActive ? "bg-blue-50/40" : weekend ? "bg-slate-100/50" : ""
                                }`}
                                onClick={() => handleToggleDayActive(dayNum)}
                                title={isActive ? "Dia com Aula Registrada. Clique para remover." : "Sem aula neste dia. Clique para cadastrar aula."}
                              >
                                <div className={`text-[9px] font-bold ${weekend ? "text-slate-400" : "text-slate-600"}`}>{dayWLabel}</div>
                                <div className={`text-xs font-black ${isActive ? "text-blue-700" : "text-slate-500"}`}>{dayNum}</div>
                                <div className="mt-1 flex justify-center">
                                  <span className={`w-1.5 h-1.5 rounded-full ${isActive ? "bg-blue-500" : "bg-transparent border border-slate-300"}`}></span>
                                </div>
                              </th>
                            );
                          })}
                          <th className="p-2 text-center font-bold text-rose-600 bg-rose-50 border-r border-slate-100">TF</th>
                          <th className="p-2 text-center font-bold text-slate-700 bg-slate-50">% Freq</th>
                        </tr>
                      </thead>
                      <tbody>
                        {enrolledStudents
                          .filter(s => s.name.toLowerCase().includes(diarioStudentSearch.toLowerCase()))
                          .map((student, idx) => {
                            const studentAbsences = diarioSessions.filter(s => {
                              const rec = s.records.find(r => r.studentId === student.id);
                              return rec?.status === AttendanceStatus.ABSENT;
                            }).length;

                            const freqRate = diarioSessions.length > 0
                              ? Math.round(((diarioSessions.length - studentAbsences) / diarioSessions.length) * 100)
                              : 100;

                            const isLowFreq = freqRate < 75;

                            return (
                              <tr key={student.id} className="border-b border-slate-100 hover:bg-slate-50/50">
                                {/* Student Profile Cell */}
                                <td className="p-3 font-semibold text-slate-800 border-r border-slate-100 sticky left-0 bg-white shadow-[2px_0_5px_-2px_rgba(0,0,0,0.05)] z-10">
                                  <div className="flex flex-col">
                                    <span className="truncate max-w-[190px]">{idx + 1}. {student.name}</span>
                                    <span className="text-[9px] text-slate-400 font-mono">Matrícula: {student.registrationNumber}</span>
                                  </div>
                                </td>

                                {/* Attendance Days Cells */}
                                {Array.from({ length: getDaysInMonth(seedfMonth, seedfYear) }, (_, i) => {
                                  const dayNum = i + 1;
                                  const dayStr = String(dayNum).padStart(2, '0');
                                  const monthStr = String(seedfMonth).padStart(2, '0');
                                  const dateStr = `${seedfYear}-${monthStr}-${dayStr}`;

                                  const session = diarioSessions.find(s => s.date === dateStr);
                                  const weekend = isWeekend(dayNum);

                                  let cellVal = "—";
                                  let cellStyle = "text-slate-300";

                                  if (session) {
                                    const record = session.records.find(r => r.studentId === student.id);
                                    const status = record?.status || AttendanceStatus.PRESENT;

                                    if (status === AttendanceStatus.PRESENT) {
                                      cellVal = ".";
                                      cellStyle = "text-blue-600 font-black text-sm bg-blue-50/20";
                                    } else if (status === AttendanceStatus.ABSENT) {
                                      cellVal = "F";
                                      cellStyle = "text-rose-600 font-bold bg-rose-50/60";
                                    } else if (status === AttendanceStatus.JUSTIFIED) {
                                      cellVal = "J";
                                      cellStyle = "text-amber-600 font-bold bg-amber-50/60";
                                    }
                                  } else if (weekend) {
                                    cellStyle = "bg-slate-50/30 text-slate-300";
                                  }

                                  return (
                                    <td
                                      key={dayNum}
                                      onClick={() => handleToggleCell(student.id, dayNum)}
                                      className={`text-center border-r border-slate-100 cursor-pointer select-none py-2 transition-colors hover:bg-slate-100 font-mono ${cellStyle}`}
                                    >
                                      {cellVal}
                                    </td>
                                  );
                                })}

                                {/* Absences Summary */}
                                <td className="p-2 text-center font-bold text-rose-600 bg-rose-50/30 border-r border-slate-100 font-mono font-black">
                                  {studentAbsences}
                                </td>

                                {/* Frequency Summary */}
                                <td className={`p-2 text-center font-bold font-mono ${
                                  isLowFreq ? "text-rose-600 bg-rose-50" : "text-blue-700 bg-blue-50/20"
                                }`}>
                                  {freqRate}%
                                  {isLowFreq && (
                                    <span className="block text-[8px] font-semibold text-rose-500 tracking-tight leading-none uppercase">Reprovado</span>
                                  )}
                                </td>
                              </tr>
                            );
                          })}
                      </tbody>
                    </table>
                  </div>

                  {enrolledStudents.length === 0 && (
                    <div className="text-center py-12 text-slate-400">
                      <AlertCircle className="w-10 h-10 mx-auto text-slate-300 mb-2" />
                      <p className="font-semibold text-slate-600 text-sm">Sem alunos matriculados neste curso</p>
                      <p className="text-xs text-slate-400 mt-1">Por favor, acesse a aba 'Cursos', abra este curso e matricule alunos.</p>
                    </div>
                  )}
                </div>

                {/* TEMAS DAS AULAS (REGISTRO DE CONTEÚDO) */}
                {diarioSessions.length > 0 && (
                  <div className="bg-white border border-slate-100 rounded-2xl p-6 shadow-2xs text-left space-y-4">
                    <div>
                      <h4 className="font-bold text-slate-900 font-display">Registro de Conteúdo Ministrado</h4>
                      <p className="text-xs text-slate-400">Preencha o tema/conteúdo de cada dia letivo do mês. Essas informações serão integradas no relatório do Diário Eletrônico.</p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-h-72 overflow-y-auto pr-2 animate-in fade-in duration-200">
                      {diarioSessions
                        .sort((a, b) => a.date.localeCompare(b.date))
                        .map(session => {
                          const dateObj = new Date(session.date + "T00:00:00");
                          const formattedDate = dateObj.toLocaleDateString("pt-BR");
                          const weekday = dateObj.toLocaleDateString("pt-BR", { weekday: "long" });

                          return (
                            <div key={session.id} className="p-3 border border-slate-100 rounded-xl bg-slate-50/30 flex items-start gap-3">
                              <div className="bg-blue-50 text-blue-800 text-[10px] font-bold px-2 py-1 rounded-lg shrink-0 text-center">
                                <span className="block font-black text-xs">{formattedDate.split("/")[0]}</span>
                                <span>{formattedDate.split("/")[1]}</span>
                              </div>
                              <div className="flex-1 space-y-1">
                                <span className="text-[10px] text-slate-400 font-semibold uppercase">{weekday}</span>
                                <input
                                  type="text"
                                  value={session.title}
                                  onChange={e => handleUpdateTopic(session.date, e.target.value)}
                                  placeholder="Digite o conteúdo curricular ministrado..."
                                  className="w-full px-2.5 py-1 border border-slate-100 hover:border-slate-200 focus:border-blue-500 rounded-lg text-xs focus:outline-none"
                                />
                              </div>
                            </div>
                          );
                        })}
                    </div>
                  </div>
                )}

                {/* CONTROL BUTTONS */}
                <div className="flex justify-between items-center bg-white border border-slate-100 rounded-2xl p-4 shadow-2xs">
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="px-4 py-2 border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-xl text-xs font-semibold transition-colors flex items-center gap-1.5"
                  >
                    <ChevronLeft className="w-4 h-4" /> Voltar
                  </button>

                  <button
                    type="button"
                    onClick={handleSaveSEEDFDiario}
                    className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold shadow-sm hover:shadow-xs transition-all flex items-center gap-1.5 animate-pulse-slow"
                  >
                    <Check className="w-4 h-4" /> Salvar Diário Completo
                  </button>
                </div>
              </div>
            )}
          </motion.div>
        )}

        {/* STEP 3: SUCCESS FEEDBACK SCREEN */}
        {step === 3 && (
          <motion.div
            key="step3"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="bg-white border border-slate-100 rounded-2xl p-10 shadow-xs text-center space-y-6 max-w-lg mx-auto py-16"
          >
            <div className="w-16 h-16 bg-blue-50 text-blue-600 rounded-full flex items-center justify-center mx-auto mb-4 border border-blue-100 shadow-sm">
              <Check className="w-8 h-8" />
            </div>

            <div className="space-y-2">
              <h2 className="text-2xl font-bold font-display text-slate-900">
                {generatedCount > 0 ? "Cronograma Gerado!" : "Chamada Registrada!"}
              </h2>
              <p className="text-sm text-slate-500 max-w-sm mx-auto">
                {generatedCount > 0 
                  ? `Foram criados ${generatedCount} diários de presença para o período letivo selecionado com sucesso.`
                  : "As presenças da aula foram salvas e computadas nas estatísticas gerais de frequência dos alunos com sucesso."
                }
              </p>
            </div>

            {selectedCourse && (
              <div className="p-4 bg-slate-50 rounded-xl border border-slate-100 text-xs font-semibold max-w-xs mx-auto text-left space-y-1.5 text-slate-700">
                <p>Curso: <strong className="text-slate-900">{selectedCourse.name}</strong></p>
                {generatedCount > 0 ? (
                  <>
                    <p>Período: <strong className="text-slate-900">{new Date(periodStartDate + "T00:00:00").toLocaleDateString("pt-BR")} até {new Date(periodEndDate + "T00:00:00").toLocaleDateString("pt-BR")}</strong></p>
                    <p>Total de Diários Criados: <strong className="text-blue-700">{generatedCount} aulas</strong></p>
                  </>
                ) : (
                  <>
                    <p>Tema da Aula: <strong className="text-slate-900">{sessionTitle}</strong></p>
                    <p>Data: <strong className="text-slate-900">{new Date(sessionDate + "T00:00:00").toLocaleDateString("pt-BR")}</strong></p>
                    <p>Alunos Avaliados: <strong className="text-slate-900">{enrolledStudents.length}</strong></p>
                  </>
                )}
              </div>
            )}

            <div className="flex flex-col sm:flex-row gap-2 justify-center pt-4">
              <button
                onClick={handleReset}
                className="px-4 py-2 border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-xl text-xs font-semibold transition-colors flex items-center justify-center gap-1.5"
              >
                <RefreshCw className="w-4 h-4" /> Voltar ao Início
              </button>
              {generatedCount === 0 && (
                <button
                  onClick={handlePrintSessionReceipt}
                  className="px-4 py-2 bg-amber-500 hover:bg-amber-600 text-white rounded-xl text-xs font-semibold transition-colors flex items-center justify-center gap-1.5 shadow-3xs"
                  title="Exportar Comprovante de Registro de Chamada em PDF"
                >
                  <Printer className="w-4 h-4" /> Imprimir Comprovante
                </button>
              )}
              <button
                onClick={() => onNavigate("relatorios")}
                className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold transition-colors flex items-center justify-center gap-1.5"
              >
                Ver Histórico de Aulas <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

    </div>
  );
}
