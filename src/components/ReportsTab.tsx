import React, { useState, useEffect } from "react";
import { Course, Student, Session, AttendanceStatus, AttendanceRecord, Institution } from "../types";
import { Search, Filter, BookOpen, Calendar, Edit3, Trash2, Check, X, FileSpreadsheet, Printer, Download, ArrowLeft, ChevronDown, ChevronUp, FileText, Clock } from "lucide-react";
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";

export const MONTHS_PT = [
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

interface ReportsTabProps {
  courses: Course[];
  students: Student[];
  sessions: Session[];
  institution?: Institution;
  onUpdateSession: (updatedSession: Session) => void;
  onDeleteSession: (sessionId: string) => void;
}

export default function ReportsTab({ courses, students, sessions, institution, onUpdateSession, onDeleteSession }: ReportsTabProps) {
  // Filtering states
  const [selectedCourseId, setSelectedCourseId] = useState<string>("Todos");
  const [searchTerm, setSearchTerm] = useState("");

  // Função específica para aplicar o estilo CSS necessário para forçar a renderização correta de tabelas e gráficos em documentos impressos, garantindo a exibição otimizada para papel A4.
  const applyA4PrintStyles = () => {
    let styleElement = document.getElementById("a4-print-optimization-styles");
    if (!styleElement) {
      styleElement = document.createElement("style");
      styleElement.id = "a4-print-optimization-styles";
      styleElement.innerHTML = `
        @media print {
          /* Configuração do tamanho de página A4 e margens compactas */
          @page {
            size: A4 portrait;
            margin: 12mm 10mm 12mm 10mm;
          }

          /* Forçar cores de fundo, bordas e imagens de fundo a serem impressas */
          * {
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
            color-adjust: exact !important;
          }

          /* Reset de estilo básico da página e containers */
          body, main, #root {
            background-color: #ffffff !important;
            color: #000000 !important;
            width: 100% !important;
            margin: 0 !important;
            padding: 0 !important;
            font-size: 11px !important;
          }

          /* Otimizar tabelas para caberem exatamente no papel A4 sem cortar dados */
          table {
            width: 100% !important;
            max-width: 100% !important;
            border-collapse: collapse !important;
            margin-bottom: 15px !important;
            table-layout: auto !important;
          }

          thead {
            display: table-header-group !important; /* Mantém o cabeçalho no topo de cada página na impressão */
          }

          tfoot {
            display: table-footer-group !important;
          }

          tr {
            page-break-inside: avoid !important;
            break-inside: avoid !important;
          }

          th {
            background-color: #f1f5f9 !important;
            color: #0f172a !important;
            font-weight: 700 !important;
            font-size: 9px !important;
            padding: 6px 4px !important;
            border: 1px solid #cbd5e1 !important;
            text-align: center !important;
            vertical-align: middle !important;
          }

          td {
            font-size: 8.5px !important;
            padding: 5px 4px !important;
            border: 1px solid #cbd5e1 !important;
            vertical-align: middle !important;
            word-wrap: break-word !important;
            overflow-wrap: break-word !important;
          }

          /* Garantir que quebras de página ocorram perfeitamente onde designado */
          .page-break-after, .break-after-page {
            page-break-after: always !important;
            break-after: page !important;
          }

          /* Configurações para forçar renderização correta de gráficos e SVGs */
          svg, .recharts-responsive-container, .chart-container, img {
            max-width: 100% !important;
            height: auto !important;
            display: block !important;
            margin: 10px auto !important;
            page-break-inside: avoid !important;
            break-inside: avoid !important;
          }

          /* Otimizar títulos para evitar quebras órfãs */
          h1, h2, h3, h4, h5, h6 {
            color: #000000 !important;
            font-weight: bold !important;
            page-break-after: avoid !important;
            break-after: avoid !important;
          }

          /* Exibe exclusivamente o layout do diário estruturado para impressão */
          .print-only {
            display: block !important;
          }

          /* Oculta elementos irrelevantes na impressão (menus, filtros, botões) */
          .no-print, nav, aside, sidebar, button, input, select, .no-print-element {
            display: none !important;
          }
        }
      `;
      document.head.appendChild(styleElement);
    }
  };

  useEffect(() => {
    applyA4PrintStyles();
    return () => {
      const styleElement = document.getElementById("a4-print-optimization-styles");
      if (styleElement) {
        styleElement.remove();
      }
    };
  }, []);
  
  // Custom Class Diary Customization States
  const [seedfMonth, setSeedfMonth] = useState<number>(() => new Date().getMonth() + 1);
  const [seedfYear, setSeedfYear] = useState<number>(() => new Date().getFullYear());
  const [seedfCre, setSeedfCre] = useState("Sede Principal");
  const [seedfSchool, setSeedfSchool] = useState("Centro de Ensino e Formação Profissional");
  const [seedfShift, setSeedfShift] = useState("Matutino");
  const [seedfBimester, setSeedfBimester] = useState("1º Bimestre");
  const [showSeedfPanel, setShowSeedfPanel] = useState(false);
  
  // Expanded Session details id (for inline editing or viewing)
  const [expandedSessionId, setExpandedSessionId] = useState<string | null>(null);
  
  // Edit session states
  const [editingSession, setEditingSession] = useState<Session | null>(null);
  const [editedRecords, setEditedRecords] = useState<Record<string, { status: AttendanceStatus; notes: string }>>({});
  const [editedTitle, setEditedTitle] = useState("");
  const [editedDate, setEditedDate] = useState("");
  const [editedStartTime, setEditedStartTime] = useState("");
  const [editedEndTime, setEditedEndTime] = useState("");

  // Filters Past Sessions List
  const filteredSessions = sessions.filter(session => {
    const matchesCourse = selectedCourseId === "Todos" || session.courseId === selectedCourseId;
    const course = courses.find(c => c.id === session.courseId);
    const matchesSearch = session.title.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          (course?.name || "").toLowerCase().includes(searchTerm.toLowerCase());
    return matchesCourse && matchesSearch;
  });

  const handleToggleExpand = (sessionId: string) => {
    if (expandedSessionId === sessionId) {
      setExpandedSessionId(null);
      setEditingSession(null);
    } else {
      setExpandedSessionId(sessionId);
      setEditingSession(null);
    }
  };

  const handleStartEdit = (session: Session) => {
    setEditingSession(session);
    setEditedTitle(session.title);
    setEditedDate(session.date);
    setEditedStartTime(session.startTime || "");
    setEditedEndTime(session.endTime || "");
    
    // Map current records
    const recordsMap: Record<string, { status: AttendanceStatus; notes: string }> = {};
    session.records.forEach(r => {
      recordsMap[r.studentId] = {
        status: r.status,
        notes: r.notes || ""
      };
    });
    setEditedRecords(recordsMap);
  };

  const handleStatusChange = (studentId: string, status: AttendanceStatus) => {
    setEditedRecords(prev => ({
      ...prev,
      [studentId]: {
        ...prev[studentId],
        status
      }
    }));
  };

  const handleNotesChange = (studentId: string, notes: string) => {
    setEditedRecords(prev => ({
      ...prev,
      [studentId]: {
        ...prev[studentId],
        notes
      }
    }));
  };

  const handleSaveEdit = () => {
    if (!editingSession) return;
    if (!editedTitle.trim()) {
      alert("Por favor, preencha o tema da aula.");
      return;
    }

    const updatedRecords: AttendanceRecord[] = editingSession.records.map(r => {
      const edited = editedRecords[r.studentId];
      return {
        studentId: r.studentId,
        status: edited?.status || r.status,
        notes: edited?.notes || undefined
      };
    });

    const updatedSession: Session = {
      ...editingSession,
      title: editedTitle.toUpperCase().trim(),
      date: editedDate,
      records: updatedRecords,
      startTime: editedStartTime || undefined,
      endTime: editedEndTime || undefined
    };

    onUpdateSession(updatedSession);
    setEditingSession(null);
  };

  const handleDelete = (sessionId: string) => {
    onDeleteSession(sessionId);
    setExpandedSessionId(null);
  };

  // CSV Generator Utility
  const handleExportCSV = () => {
    if (sessions.length === 0) {
      alert("Nenhuma aula registrada para exportar.");
      return;
    }

    // Build headers: Matricula, Nome do Aluno, Curso, Data da Aula, Tema, Presença, Observação
    const csvRows = [
      ["Matrícula", "Aluno", "Curso", "Data", "Tema da Aula", "Status Presença", "Observações / Justificativas"]
    ];

    sessions.forEach(session => {
      const course = courses.find(c => c.id === session.courseId);
      session.records.forEach(record => {
        const student = students.find(s => s.id === record.studentId);
        const statusMap = {
          [AttendanceStatus.PRESENT]: "Presente",
          [AttendanceStatus.ABSENT]: "Falta",
          [AttendanceStatus.JUSTIFIED]: "Justificado"
        };
        csvRows.push([
          student?.registrationNumber || "—",
          student?.name || "Aluno Removido",
          course?.name || "Curso Removido",
          new Date(session.date + "T00:00:00").toLocaleDateString("pt-BR"),
          `"${session.title.replace(/"/g, '""')}"`,
          statusMap[record.status] || "P",
          `"${(record.notes || "").replace(/"/g, '""')}"`
        ]);
      });
    });

    // Excel friendly Portuguese CSV format uses semicolon (;) delimiter and UTF-8 BOM
    const csvContent = "\uFEFF" + csvRows.map(e => e.join(";")).join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `diario_presenca_${new Date().toISOString().split("T")[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handlePrint = () => {
    applyA4PrintStyles();
    window.print();
  };

  const handleExportSessionPDF = (session: Session) => {
    const course = courses.find(c => c.id === session.courseId);
    const doc = new jsPDF();
    
    // Header styling
    doc.setFillColor(37, 99, 235); // blue-500
    doc.rect(0, 0, 210, 40, "F");
    
    doc.setTextColor(255, 255, 255);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(20);
    doc.text("DIÁRIO DE CLASSE - ATA DE PRESENÇA", 15, 18);
    
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    doc.text(`SISTEMA DE CONTROLE DE PRESENÇA DE ALUNOS`, 15, 26);
    doc.text(`Documento gerado em ${new Date().toLocaleDateString("pt-BR")} às ${new Date().toLocaleTimeString("pt-BR")}`, 15, 32);

    // Add Course/Institution Logo in Header if exists
    const headerLogo = course?.logo || institution?.logo;
    if (headerLogo) {
      try {
        doc.setFillColor(255, 255, 255);
        doc.roundedRect(165, 3, 30, 34, 3, 3, "F");
        doc.addImage(headerLogo, "PNG", 167, 5, 26, 30);
      } catch (logoErr) {
        console.error("Failed to add logo to Session PDF header:", logoErr);
      }
    }

    // Meta-info block
    doc.setTextColor(51, 65, 85); // slate-700
    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    doc.text("DADOS DA AULA", 15, 52);
    
    // Draw a divider line
    doc.setDrawColor(226, 232, 240); // slate-200
    doc.setLineWidth(0.5);
    doc.line(15, 55, 195, 55);

    // Summary statistics
    const presents = session.records.filter(r => r.status === AttendanceStatus.PRESENT).length;
    const justified = session.records.filter(r => r.status === AttendanceStatus.JUSTIFIED).length;
    const absents = session.records.filter(r => r.status === AttendanceStatus.ABSENT).length;
    const total = session.records.length;
    const percentage = total > 0 ? Math.round(((presents + justified) / total) * 100) : 0;

    doc.setFont("helvetica", "bold");
    doc.text("RESUMO DE FREQUÊNCIA", 125, 52);

    let infoY = 62;

    doc.setFont("helvetica", "bold");
    doc.setFontSize(10);
    doc.text("Curso:", 15, infoY);
    doc.setFont("helvetica", "normal");
    const courseLines = doc.splitTextToSize(course?.name || "N/A", 70);
    doc.text(courseLines, 45, infoY);

    doc.setFont("helvetica", "bold");
    doc.text("Total de Alunos:", 125, infoY);
    doc.setFont("helvetica", "normal");
    doc.text(`${total}`, 165, infoY);

    infoY += Math.max(6, courseLines.length * 5);

    doc.setFont("helvetica", "bold");
    doc.text("Professor:", 15, infoY);
    doc.setFont("helvetica", "normal");
    const teacherLines = doc.splitTextToSize(course?.teacher || "Não cadastrado", 70);
    doc.text(teacherLines, 45, infoY);

    doc.setFont("helvetica", "bold");
    doc.text("Presentes:", 125, infoY);
    doc.setFont("helvetica", "normal");
    doc.text(`${presents} (${total > 0 ? Math.round(presents/total*100) : 0}%)`, 165, infoY);

    infoY += Math.max(6, teacherLines.length * 5);

    doc.setFont("helvetica", "bold");
    doc.text("Data da Aula:", 15, infoY);
    doc.setFont("helvetica", "normal");
    const dateFormatted = new Date(session.date + "T00:00:00").toLocaleDateString("pt-BR");
    doc.text(dateFormatted, 45, infoY);

    doc.setFont("helvetica", "bold");
    doc.text("Faltas / Justificados:", 125, infoY);
    doc.setFont("helvetica", "normal");
    doc.text(`${absents} F / ${justified} J`, 165, infoY);

    infoY += 6;

    doc.setFont("helvetica", "bold");
    doc.text("Conteúdo / Tema:", 15, infoY);
    doc.setFont("helvetica", "normal");
    const titleLines = doc.splitTextToSize(session.title || "N/A", 70);
    doc.text(titleLines, 45, infoY);

    doc.setFont("helvetica", "bold");
    doc.text("Taxa Frequência:", 125, infoY);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(37, 99, 235); // blue-500
    doc.text(`${percentage}%`, 165, infoY);

    // Reset standard font color
    doc.setTextColor(51, 65, 85);

    infoY += Math.max(8, titleLines.length * 5) + 6;

    // Prepare table columns & data
    const tableColumns = ["Nº", "Matrícula", "Nome do Aluno", "Status Presença", "Observações / Justificativa"];
    const tableRows = session.records.map((record, index) => {
      const student = students.find(s => s.id === record.studentId);
      const statusMap = {
        [AttendanceStatus.PRESENT]: "P (Presente)",
        [AttendanceStatus.ABSENT]: "F (Falta)",
        [AttendanceStatus.JUSTIFIED]: "J (Justificado)"
      };
      return [
        index + 1,
        student?.registrationNumber || "—",
        student?.name || "Aluno Removido",
        statusMap[record.status] || "P",
        record.notes || ""
      ];
    });

    // Generate table using autotable
    autoTable(doc, {
      startY: infoY,
      head: [tableColumns],
      body: tableRows,
      theme: "striped",
      headStyles: {
        fillColor: [37, 99, 235], // blue-500
        textColor: [255, 255, 255],
        fontSize: 9,
        fontStyle: "bold"
      },
      columnStyles: {
        0: { cellWidth: 12 },
        1: { cellWidth: 28, fontStyle: "bold" },
        2: { cellWidth: 60, fontStyle: "bold" },
        3: { cellWidth: 32 },
        4: { cellWidth: "auto" }
      },
      styles: {
        fontSize: 9,
        cellPadding: 3,
        textColor: [51, 65, 85]
      }
    });

    // Draw signatures safely using lastAutoTable.finalY
    const finalY = (doc as any).lastAutoTable?.finalY || 100;
    const signatureStartY = finalY + 25;

    if (signatureStartY > 265) {
      doc.addPage();
      doc.setDrawColor(148, 163, 184); // slate-400
      doc.setLineWidth(0.5);
      doc.line(60, 40, 150, 40);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(9);
      doc.text("Assinatura do Professor Responsável", 105, 45, { align: "center" });
    } else {
      doc.setDrawColor(148, 163, 184); // slate-400
      doc.setLineWidth(0.5);
      doc.line(60, signatureStartY, 150, signatureStartY);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(9);
      doc.text("Assinatura do Professor Responsável", 105, signatureStartY + 5, { align: "center" });
    }

    // Sponsors/Patrocinadores section
    let sponsorsList = [
      { name: course?.sponsor1Name, logo: course?.sponsor1Logo },
      { name: course?.sponsor2Name, logo: course?.sponsor2Logo },
      { name: course?.sponsor3Name, logo: course?.sponsor3Logo }
    ].filter(s => s.name || s.logo);

    if (sponsorsList.length === 0 && institution) {
      sponsorsList = [
        { name: institution.sponsor1Name, logo: institution.sponsor1Logo },
        { name: institution.sponsor2Name, logo: institution.sponsor2Logo },
        { name: institution.sponsor3Name, logo: institution.sponsor3Logo }
      ].filter(s => s.name || s.logo);
    }

    if (sponsorsList.length > 0) {
      const finalSigY = signatureStartY > 265 ? 45 : signatureStartY + 5;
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

    doc.save(`ata_chamada_${course?.name.toLowerCase().replace(/\s+/g, "_")}_${session.date}.pdf`);
  };

  const handleExportGlobalPDF = () => {
    if (sessions.length === 0) {
      alert("Nenhuma aula registrada para exportar.");
      return;
    }

    const doc = new jsPDF({
      orientation: "landscape",
      unit: "mm",
      format: "a4"
    });

    const coursesToExport = selectedCourseId === "Todos" 
      ? courses.filter(c => sessions.some(s => s.courseId === c.id))
      : courses.filter(c => c.id === selectedCourseId);

    if (coursesToExport.length === 0) {
      alert("Nenhum dado encontrado para os filtros selecionados.");
      return;
    }

    coursesToExport.forEach((course, courseIndex) => {
      if (courseIndex > 0) {
        doc.addPage();
      }

      const courseSessions = sessions
        .filter(s => s.courseId === course.id)
        .sort((a, b) => a.date.localeCompare(b.date));
        
      const courseStudents = students
        .filter(s => s.courseIds.includes(course.id))
        .sort((a, b) => a.name.localeCompare(b.name, "pt-BR", { sensitivity: "base" }));

      // Header block
      doc.setFillColor(37, 99, 235); // blue-500
      doc.rect(0, 0, 297, 30, "F");
      
      doc.setTextColor(255, 255, 255);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(15);
      doc.text("DIÁRIO DE CLASSE - RELATÓRIO DE FREQUÊNCIA", 15, 11);
      
      doc.setFont("helvetica", "normal");
      doc.setFontSize(8.5);
      
      const headerText1 = `Curso: ${course.name}  |  Professor: ${course.teacher || "Não cadastrado"}`;
      const headerText2 = `Horário: ${course.schedule || "—"}  |  Gerado em: ${new Date().toLocaleDateString("pt-BR")}  |  Total de Aulas: ${courseSessions.length}`;
      
      doc.text(headerText1.substring(0, 150) + (headerText1.length > 150 ? "..." : ""), 15, 18);
      doc.text(headerText2.substring(0, 150) + (headerText2.length > 150 ? "..." : ""), 15, 24);

      // Add Course/Institution Logo in Header if exists
      const headerLogo = course.logo || institution?.logo;
      if (headerLogo) {
        try {
          doc.setFillColor(255, 255, 255);
          doc.roundedRect(258, 3, 24, 24, 3, 3, "F");
          doc.addImage(headerLogo, "PNG", 260, 5, 20, 20);
        } catch (logoErr) {
          console.error("Failed to add logo to Global Report header:", logoErr);
        }
      }

      if (courseStudents.length === 0) {
        doc.setTextColor(51, 65, 85);
        doc.setFont("helvetica", "bold");
        doc.setFontSize(12);
        doc.text("Nenhum aluno matriculado neste curso.", 15, 50);
        return;
      }

      const renderDetailedMatrix = courseSessions.length <= 12;

      let tableHeaders: string[] = [];
      let tableRows: any[][] = [];

      if (renderDetailedMatrix) {
        tableHeaders = ["Matrícula", "Nome do Aluno"];
        courseSessions.forEach(s => {
          const dateParts = s.date.split("-");
          tableHeaders.push(`${dateParts[2]}/${dateParts[1]}`);
        });
        tableHeaders.push("% Freq.");

        tableRows = courseStudents.map(student => {
          let present = 0;
          let justified = 0;
          let total = 0;

          const row = [
            student.registrationNumber || "—",
            student.name
          ];

          courseSessions.forEach(s => {
            const r = s.records.find(rec => rec.studentId === student.id);
            if (r) {
              total++;
              if (r.status === AttendanceStatus.PRESENT) {
                present++;
                row.push("P");
              } else if (r.status === AttendanceStatus.JUSTIFIED) {
                justified++;
                row.push("J");
              } else {
                row.push("F");
              }
            } else {
              row.push("—");
            }
          });

          const freqPct = total > 0 ? `${Math.round(((present + justified) / total) * 100)}%` : "100%";
          row.push(freqPct);
          return row;
        });
      } else {
        tableHeaders = ["Matrícula", "Nome do Aluno", "Presenças (P)", "Justificados (J)", "Faltas (F)", "Aulas Realizadas", "% Frequência"];
        
        tableRows = courseStudents.map(student => {
          let present = 0;
          let justified = 0;
          let absent = 0;
          let total = 0;

          courseSessions.forEach(s => {
            const r = s.records.find(rec => rec.studentId === student.id);
            if (r) {
              total++;
              if (r.status === AttendanceStatus.PRESENT) present++;
              else if (r.status === AttendanceStatus.JUSTIFIED) justified++;
              else if (r.status === AttendanceStatus.ABSENT) absent++;
            }
          });

          const freqPct = total > 0 ? `${Math.round(((present + justified) / total) * 100)}%` : "100%";

          return [
            student.registrationNumber || "—",
            student.name,
            present,
            justified,
            absent,
            total,
            freqPct
          ];
        });
      }

      autoTable(doc, {
        startY: 38,
        head: [tableHeaders],
        body: tableRows,
        theme: "grid",
        headStyles: {
          fillColor: [37, 99, 235],
          textColor: [255, 255, 255],
          fontSize: 8,
          fontStyle: "bold"
        },
        styles: {
          fontSize: 8,
          cellPadding: 2,
          textColor: [51, 65, 85]
        },
        columnStyles: renderDetailedMatrix ? {
          0: { cellWidth: 25, fontStyle: "bold" },
          1: { cellWidth: 55, fontStyle: "bold" },
        } : {
          0: { cellWidth: 30, fontStyle: "bold" },
          1: { cellWidth: 80, fontStyle: "bold" },
          2: { cellWidth: 25, halign: "center" },
          3: { cellWidth: 25, halign: "center" },
          4: { cellWidth: 25, halign: "center" },
          5: { cellWidth: 30, halign: "center" },
          6: { cellWidth: 30, halign: "center", fontStyle: "bold" }
        }
      });

      if (!renderDetailedMatrix && courseSessions.length > 0) {
        const finalY = (doc as any).lastAutoTable.finalY || 100;
        
        doc.setTextColor(51, 65, 85);
        doc.setFont("helvetica", "bold");
        doc.setFontSize(10);
        doc.text("CRONOGRAMA E TEMAS DE AULAS REGISTRADAS", 15, finalY + 10);

        const timelineHeaders = ["Seq", "Data", "Tema / Conteúdo de Aula", "Público Alvo", "Aproveitamento"];
        const timelineRows = courseSessions.map((s, index) => {
          const p = s.records.filter(r => r.status === AttendanceStatus.PRESENT).length;
          const j = s.records.filter(r => r.status === AttendanceStatus.JUSTIFIED).length;
          const t = s.records.length;
          const rate = t > 0 ? `${Math.round(((p + j) / t) * 100)}%` : "100%";
          return [
            index + 1,
            new Date(s.date + "T00:00:00").toLocaleDateString("pt-BR"),
            s.title,
            `${t} alunos matriculados`,
            `${rate} de presença`
          ];
        });

        autoTable(doc, {
          startY: finalY + 14,
          head: [timelineHeaders],
          body: timelineRows,
          theme: "striped",
          headStyles: {
            fillColor: [71, 85, 105],
            textColor: [255, 255, 255],
            fontSize: 8,
            fontStyle: "bold"
          },
          styles: {
            fontSize: 8,
            cellPadding: 2,
            textColor: [51, 65, 85]
          },
          columnStyles: {
            0: { cellWidth: 10 },
            1: { cellWidth: 25 },
            2: { cellWidth: 140, fontStyle: "bold" },
            3: { cellWidth: 40 },
            4: { cellWidth: 40 }
          }
        });
      }

      // Add Sponsors/Patrocinadores section for this course at bottom
      let sponsorsList = [
        { name: course.sponsor1Name, logo: course.sponsor1Logo },
        { name: course.sponsor2Name, logo: course.sponsor2Logo },
        { name: course.sponsor3Name, logo: course.sponsor3Logo }
      ].filter(s => s.name || s.logo);

      if (sponsorsList.length === 0 && institution) {
        sponsorsList = [
          { name: institution.sponsor1Name, logo: institution.sponsor1Logo },
          { name: institution.sponsor2Name, logo: institution.sponsor2Logo },
          { name: institution.sponsor3Name, institutionLogo: institution.sponsor3Logo }
        ].filter(s => s.name || s.logo || s.institutionLogo).map(s => ({ name: s.name, logo: s.logo || s.institutionLogo }));
      }

      if (sponsorsList.length > 0) {
        const lastTableY = (doc as any).lastAutoTable?.finalY || 100;
        let spY = lastTableY + 10;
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
        doc.text("PATROCINADORES E APOIADORES INSTITUCIONAIS:", 15, spY + 5);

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
    });

    const filename = selectedCourseId === "Todos" 
      ? `relatorio_frequencia_geral.pdf`
      : `relatorio_frequencia_${courses.find(c => c.id === selectedCourseId)?.name.toLowerCase().replace(/\s+/g, "_")}.pdf`;

    doc.save(filename);
  };

  const handleExportAttendanceSheetPDF = () => {
    const coursesToExport = selectedCourseId === "Todos"
      ? courses.filter(c => students.some(s => s.courseIds.includes(c.id)))
      : courses.filter(c => c.id === selectedCourseId);

    if (coursesToExport.length === 0) {
      alert("Nenhum curso cadastrado ou com alunos matriculados para gerar a lista de presença.");
      return;
    }

    const getMonthsInRange = (startStr: string, endStr: string) => {
      try {
        const sClean = (startStr || "").split("T")[0];
        const eClean = (endStr || "").split("T")[0];
        const start = new Date(sClean + "T00:00:00");
        const end = new Date(eClean + "T00:00:00");
        if (isNaN(start.getTime()) || isNaN(end.getTime())) {
          const now = new Date();
          return [{ year: now.getFullYear(), month: now.getMonth() + 1 }];
        }
        const monthsList: { year: number; month: number }[] = [];
        let current = new Date(start.getFullYear(), start.getMonth(), 1);
        const last = new Date(end.getFullYear(), end.getMonth(), 1);
        
        let maxIterations = 36; // Maximum 3 years to prevent infinite loop or performance issues
        while (current <= last && maxIterations > 0) {
          monthsList.push({
            year: current.getFullYear(),
            month: current.getMonth() + 1
          });
          current.setMonth(current.getMonth() + 1);
          maxIterations--;
        }
        return monthsList.length > 0 ? monthsList : [{ year: start.getFullYear(), month: start.getMonth() + 1 }];
      } catch (err) {
        const now = new Date();
        return [{ year: now.getFullYear(), month: now.getMonth() + 1 }];
      }
    };

    const getWeekdaysFromSchedule = (schedule: string): number[] => {
      const weekdays: number[] = [];
      const lower = schedule.toLowerCase();
      if (lower.includes("segunda")) weekdays.push(1);
      if (lower.includes("terça") || lower.includes("terca")) weekdays.push(2);
      if (lower.includes("quarta")) weekdays.push(3);
      if (lower.includes("quinta")) weekdays.push(4);
      if (lower.includes("sexta")) weekdays.push(5);
      if (lower.includes("sábado") || lower.includes("sabado")) weekdays.push(6);
      if (lower.includes("domingo")) weekdays.push(0);
      return weekdays;
    };

    const getClassDatesInMonth = (
      course: Course,
      year: number,
      month: number
    ): string[] => {
      const datesSet = new Set<string>();
      
      // 1. Add actual recorded session dates for this course in this month
      const monthStr = String(month).padStart(2, "0");
      const prefix = `${year}-${monthStr}-`;
      sessions
        .filter(s => s.courseId === course.id && s.date.startsWith(prefix))
        .forEach(s => datesSet.add(s.date));
        
      // 2. Calculate scheduled class dates within course start/end date
      const weekdays = getWeekdaysFromSchedule(course.schedule);
      const startDate = new Date((course.startDate || "2026-01-01") + "T00:00:00");
      const endDate = new Date((course.endDate || "2026-12-31") + "T00:00:00");
      
      const daysInMonth = new Date(year, month, 0).getDate();
      for (let day = 1; day <= daysInMonth; day++) {
        const dayStr = String(day).padStart(2, "0");
        const dateStr = `${year}-${monthStr}-${dayStr}`;
        const dateObj = new Date(dateStr + "T00:00:00");
        
        if (!isNaN(dateObj.getTime()) && dateObj >= startDate && dateObj <= endDate) {
          if (weekdays.includes(dateObj.getDay())) {
            datesSet.add(dateStr);
          }
        }
      }
      
      return Array.from(datesSet).sort();
    };

    try {
      const doc = new jsPDF({
        orientation: "landscape",
        unit: "mm",
        format: "a4"
      });

      let pageCount = 0;

      coursesToExport.forEach((course) => {
        const courseStudents = students
          .filter(s => s.courseIds.includes(course.id))
          .sort((a, b) => a.name.localeCompare(b.name, "pt-BR", { sensitivity: "base" }));

        const months = getMonthsInRange(course.startDate, course.endDate);

        months.forEach(({ year, month }) => {
          if (pageCount > 0) {
            doc.addPage();
          }
          pageCount++;

          const monthName = MONTHS_PT.find(m => m.value === month)?.label || "";

          // Draw Header banner in blue blue
          doc.setFillColor(37, 99, 235); // blue-500
          doc.rect(0, 0, 297, 30, "F");

          doc.setTextColor(255, 255, 255);
          doc.setFont("helvetica", "bold");
          doc.setFontSize(16);
          doc.text("ATA DE CHAMADA / DIÁRIO DE CLASSE MENSAL", 15, 12);

          doc.setFont("helvetica", "normal");
          doc.setFontSize(8.5);
          doc.text("SISTEMA DE GESTÃO ACADÊMICA — CONTROLE DE FREQUÊNCIA", 15, 19);
          doc.text(`Gerado em: ${new Date().toLocaleDateString("pt-BR")} às ${new Date().toLocaleTimeString("pt-BR")}`, 15, 25);

          // Add Course/Institution Logo in Header if exists
          const headerLogo = course.logo || institution?.logo;
          if (headerLogo) {
            try {
              doc.setFillColor(255, 255, 255);
              doc.roundedRect(258, 3, 24, 24, 3, 3, "F");
              doc.addImage(headerLogo, "PNG", 260, 5, 20, 20);
            } catch (logoErr) {
              console.error("Failed to add logo to Monthly Attendance Sheet header:", logoErr);
            }
          }

          // Course and Month Details Section
          doc.setTextColor(15, 23, 42); // slate-900
          doc.setFont("helvetica", "bold");
          doc.setFontSize(10);
          doc.text("INFORMAÇÕES DE IDENTIFICAÇÃO", 15, 38);
          doc.setDrawColor(226, 232, 240); // slate-200
          doc.setLineWidth(0.5);
          doc.line(15, 41, 282, 41);

          let currentY = 47;

          // Row 1 of details
          doc.setFontSize(8.5);
          doc.setFont("helvetica", "bold");
          doc.text("Curso / Turma:", 15, currentY);
          doc.setFont("helvetica", "normal");
          const nameLines = doc.splitTextToSize(course.name, 70);
          doc.text(nameLines, 40, currentY);

          doc.setFont("helvetica", "bold");
          doc.text("Professor(a):", 120, currentY);
          doc.setFont("helvetica", "normal");
          const profLines = doc.splitTextToSize(course.teacher || "—", 70);
          doc.text(profLines, 142, currentY);

          doc.setFont("helvetica", "bold");
          doc.text("Mês de Referência:", 230, currentY);
          doc.setFont("helvetica", "bold");
          doc.setTextColor(37, 99, 235); // blue-500
          doc.text(`${monthName.toUpperCase()} / ${year}`, 260, currentY);
          doc.setTextColor(15, 23, 42);

          let row1H = Math.max(nameLines.length, profLines.length, 1) * 4.5;
          currentY += Math.max(6, row1H);

          // Row 2 of details
          doc.setFont("helvetica", "bold");
          doc.text("Horário / Dias:", 15, currentY);
          doc.setFont("helvetica", "normal");
          const schedLines = doc.splitTextToSize(course.schedule || "—", 70);
          doc.text(schedLines, 40, currentY);

          doc.setFont("helvetica", "bold");
          doc.text("Período do Curso:", 120, currentY);
          doc.setFont("helvetica", "normal");
          const startFormatted = course.startDate ? new Date(course.startDate + "T00:00:00").toLocaleDateString("pt-BR") : "—";
          const endFormatted = course.endDate ? new Date(course.endDate + "T00:00:00").toLocaleDateString("pt-BR") : "—";
          doc.text(`${startFormatted} a ${endFormatted}`, 150, currentY);

          doc.setFont("helvetica", "bold");
          doc.text("Total de Alunos:", 230, currentY);
          doc.setFont("helvetica", "normal");
          doc.text(`${courseStudents.length} matriculados`, 260, currentY);

          let row2H = Math.max(schedLines.length, 1) * 4.5;
          currentY += Math.max(6, row2H);

          // Divider
          doc.line(15, currentY + 1, 282, currentY + 1);

          currentY += 5;

          if (courseStudents.length === 0) {
            doc.setFont("helvetica", "italic");
            doc.setFontSize(10);
            doc.text("Nenhum estudante matriculado nesta turma atualmente.", 15, currentY + 6);
            return;
          }

          // Build class dates for this specific month
          const classDates = getClassDatesInMonth(course, year, month);

          // If no dates, let's create 10 empty columns for manual registration
          const hasDates = classDates.length > 0;
          const displayColumns = hasDates 
            ? classDates.map(d => {
                const parts = d.split("-");
                return `${parts[2]}/${parts[1]}`;
              })
            : Array.from({ length: 10 }, (_, i) => `Aula ${i + 1}`);

          // Headers
          const tableHeaders = ["Nº", "Matrícula", "Nome Completo do Aluno", ...displayColumns, "Faltas", "% Freq."];

          // Rows
          const tableRows = courseStudents.map((student, idx) => {
            let totalAbsences = 0;
            let totalRecordedInMonth = 0;

            const dateCells = displayColumns.map((colName, colIdx) => {
              if (hasDates) {
                const fullDateStr = classDates[colIdx];
                const session = sessions.find(s => s.courseId === course.id && s.date === fullDateStr);
                
                if (session) {
                  const record = session.records.find(r => r.studentId === student.id);
                  if (record) {
                    if (record.status === AttendanceStatus.ABSENT) {
                      totalAbsences++;
                      totalRecordedInMonth++;
                      return "F";
                    } else if (record.status === AttendanceStatus.JUSTIFIED) {
                      totalRecordedInMonth++;
                      return "J";
                    } else if (record.status === AttendanceStatus.PRESENT) {
                      totalRecordedInMonth++;
                      return ".";
                    }
                  }
                }
                return ""; // leave cell empty for scheduled but unrecorded future classes
              } else {
                return ""; // completely empty columns
              }
            });

            // Calculate frequency:
            const freqVal = totalRecordedInMonth > 0 
              ? `${Math.round(((totalRecordedInMonth - totalAbsences) / totalRecordedInMonth) * 100)}%`
              : "100%";

            return [
              String(idx + 1),
              student.registrationNumber || "—",
              student.name,
              ...dateCells,
              hasDates && totalRecordedInMonth > 0 ? String(totalAbsences) : "—",
              hasDates && totalRecordedInMonth > 0 ? freqVal : "—"
            ];
          });

          // Style columns dynamically based on how many columns we have
          const dateColsCount = displayColumns.length;

          // Calculate cell widths
          // Total width available is 267 mm (with margins)
          // Fixed cols:
          // Nº: 10 mm
          // Matrícula: 22 mm
          // Nome Completo: 60 mm
          // Faltas: 12 mm
          // % Freq: 16 mm
          // Total fixed: 120 mm
          // Remaining width for date columns: 267 - 120 = 147 mm
          const dateColWidth = Math.max(5.5, 147 / dateColsCount);

          const daysColStyles: Record<number, any> = {};
          for (let d = 3; d < 3 + dateColsCount; d++) {
            daysColStyles[d] = { cellWidth: dateColWidth, halign: "center", fontSize: 7 };
          }

          autoTable(doc, {
            startY: currentY,
            head: [tableHeaders],
            body: tableRows,
            theme: "grid",
            headStyles: {
              fillColor: [37, 99, 235], // blue-500
              textColor: [255, 255, 255],
              fontSize: 7.5,
              fontStyle: "bold",
              halign: "center",
              cellPadding: 1.5
            },
            styles: {
              fontSize: 7.5,
              cellPadding: 2,
              textColor: [51, 65, 85]
            },
            columnStyles: {
              0: { cellWidth: 10, halign: "center", fontStyle: "bold" },
              1: { cellWidth: 22, halign: "center" },
              2: { cellWidth: 60, fontStyle: "bold" },
              ...daysColStyles,
              [3 + dateColsCount]: { cellWidth: 12, halign: "center", fontStyle: "bold", textColor: [225, 29, 72] },
              [4 + dateColsCount]: { cellWidth: 16, halign: "center", fontStyle: "bold" }
            }
          });

          // Footer Signatures (drawn safely depending on remaining vertical space)
          const finalY = (doc as any).lastAutoTable?.finalY || 130;
          const needNewPage = (finalY + 25) > 195;

          if (needNewPage) {
            doc.addPage();
            // Header banner on new page
            doc.setFillColor(37, 99, 235); // blue-500
            doc.rect(0, 0, 297, 15, "F");
            doc.setTextColor(255, 255, 255);
            doc.setFont("helvetica", "bold");
            doc.setFontSize(10);
            doc.text(`ATA DE CHAMADA / DIÁRIO DE CLASSE MENSAL - ASSINATURAS (${monthName} / ${year})`, 15, 10);
            
            const startY = 35;
            doc.setDrawColor(148, 163, 184); // slate-400
            doc.setLineWidth(0.5);
            doc.line(30, startY, 110, startY);
            doc.line(160, startY, 240, startY);

            doc.setFont("helvetica", "normal");
            doc.setFontSize(8);
            doc.setTextColor(71, 85, 105);
            doc.text("Assinatura do Professor(a)", 70, startY + 4, { align: "center" });
            doc.text("Visto da Coordenação", 200, startY + 4, { align: "center" });

            doc.setFontSize(7);
            doc.text("Legenda: (.) Presença | (F) Falta | (J) Falta Justificada | (Vazio) Sem registro de aula para preenchimento manual", 15, startY + 11);
          } else {
            const startY = finalY + 12;
            doc.setDrawColor(148, 163, 184); // slate-400
            doc.setLineWidth(0.5);
            doc.line(30, startY, 110, startY);
            doc.line(160, startY, 240, startY);

            doc.setFont("helvetica", "normal");
            doc.setFontSize(8);
            doc.setTextColor(71, 85, 105);
            doc.text("Assinatura do Professor(a)", 70, startY + 4, { align: "center" });
            doc.text("Visto da Coordenação", 200, startY + 4, { align: "center" });

            doc.setFontSize(7);
            doc.text("Legenda: (.) Presença | (F) Falta | (J) Falta Justificada | (Vazio) Sem registro de aula para preenchimento manual", 15, startY + 12);
          }

          // Sponsors/Patrocinadores list
          let sponsorsList = [
            { name: course.sponsor1Name, logo: course.sponsor1Logo },
            { name: course.sponsor2Name, logo: course.sponsor2Logo },
            { name: course.sponsor3Name, logo: course.sponsor3Logo }
          ].filter(s => s.name || s.logo);

          if (sponsorsList.length === 0 && institution) {
            sponsorsList = [
              { name: institution.sponsor1Name, logo: institution.sponsor1Logo },
              { name: institution.sponsor2Name, logo: institution.sponsor2Logo },
              { name: institution.sponsor3Name, logo: institution.sponsor3Logo }
            ].filter(s => s.name || s.logo);
          }

          if (sponsorsList.length > 0) {
            const startY = needNewPage ? 35 : (finalY + 12);
            let spY = startY + 20;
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
        });
      });

      const filename = selectedCourseId === "Todos"
        ? `folha_presenca_geral_${new Date().toISOString().split("T")[0]}.pdf`
        : `folha_presenca_${courses.find(c => c.id === selectedCourseId)?.name.toLowerCase().replace(/\s+/g, "_")}.pdf`;

      doc.save(filename);
    } catch (e) {
      console.error("Erro ao gerar PDF da folha de presença:", e);
      alert("Houve um erro ao exportar a lista de presença formatada.");
    }
  };

  const getDaysInMonth = (month: number, year: number) => {
    return new Date(year, month, 0).getDate();
  };

  const isWeekend = (dayNum: number) => {
    const d = new Date(seedfYear, seedfMonth - 1, dayNum);
    const dayOfWeek = d.getDay();
    return dayOfWeek === 0 || dayOfWeek === 6;
  };

  const handleExportSEEDFDiarioPDF = (targetCourseId: string) => {
    const course = courses.find(c => c.id === targetCourseId);
    if (!course) {
      alert("Por favor, selecione uma turma válida para gerar o Diário de Classe.");
      return;
    }

    const monthStr = String(seedfMonth).padStart(2, '0');
    const prefix = `${seedfYear}-${monthStr}-`;
    const courseSessions = sessions.filter(s => s.courseId === course.id && s.date.startsWith(prefix));
    const courseStudents = students
      .filter(s => s.courseIds.includes(course.id))
      .sort((a, b) => a.name.localeCompare(b.name, "pt-BR", { sensitivity: "base" }));

    if (courseStudents.length === 0) {
      alert("Nenhum estudante matriculado nesta turma para gerar o Diário de Classe.");
      return;
    }

    try {
      const doc = new jsPDF({
        orientation: "landscape",
        unit: "mm",
        format: "a4"
      });

      const monthName = MONTHS_PT.find(m => m.value === seedfMonth)?.label || "";

      // Institutional Header
      doc.setFillColor(15, 23, 42); 
      doc.rect(0, 0, 297, 36, "F");

      doc.setTextColor(255, 255, 255);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(14);
      doc.text((seedfSchool || "DIÁRIO DE CLASSE").toUpperCase(), 15, 12);
      
      doc.setFontSize(11);
      doc.text("ATA DE CHAMADA E DIÁRIO DE CLASSE MENSAL", 15, 18);
      
      doc.setFont("helvetica", "normal");
      doc.setFontSize(9);
      doc.text("SISTEMA DE GESTÃO ACADÊMICA — CONTROLE DE FREQUÊNCIA", 15, 24);
      doc.text(`Emitido eletronicamente em: ${new Date().toLocaleDateString("pt-BR")} às ${new Date().toLocaleTimeString("pt-BR")}`, 15, 30);

      // School & Class details card
      doc.setTextColor(15, 23, 42); 
      doc.setFont("helvetica", "bold");
      doc.setFontSize(10);
      doc.text("DADOS DE IDENTIFICAÇÃO DO DIÁRIO DE CLASSE", 15, 45);
      
      doc.setDrawColor(203, 213, 225); 
      doc.setLineWidth(0.5);
      doc.line(15, 48, 282, 48);

      // Detail row 1
      doc.setFontSize(8.5);
      doc.setFont("helvetica", "bold");
      doc.text("Regional:", 15, 54);
      doc.setFont("helvetica", "normal");
      doc.text(seedfCre, 32, 54);

      doc.setFont("helvetica", "bold");
      doc.text("Unidade / Instituição:", 110, 54);
      doc.setFont("helvetica", "normal");
      doc.text(seedfSchool, 142, 54);

      doc.setFont("helvetica", "bold");
      doc.text("Ano Letivo:", 240, 54);
      doc.setFont("helvetica", "normal");
      doc.text(String(seedfYear), 260, 54);

      // Detail row 2
      doc.setFont("helvetica", "bold");
      doc.text("Componente:", 15, 60);
      doc.setFont("helvetica", "normal");
      doc.text(course.name, 38, 60);

      doc.setFont("helvetica", "bold");
      doc.text("Professor(a):", 110, 60);
      doc.setFont("helvetica", "normal");
      doc.text(course.teacher || "—", 132, 60);

      doc.setFont("helvetica", "bold");
      doc.text("Bimestre:", 240, 60);
      doc.setFont("helvetica", "normal");
      doc.text(seedfBimester, 260, 60);

      // Detail row 3
      doc.setFont("helvetica", "bold");
      doc.text("Turno:", 15, 66);
      doc.setFont("helvetica", "normal");
      doc.text(seedfShift, 32, 66);

      doc.setFont("helvetica", "bold");
      doc.text("Mês de Referência:", 110, 66);
      doc.setFont("helvetica", "bold");
      doc.setTextColor(37, 99, 235); 
      doc.text(`${monthName.toUpperCase()} / ${seedfYear}`, 144, 66);
      doc.setTextColor(15, 23, 42);

      doc.setFont("helvetica", "bold");
      doc.text("Aulas no Mês:", 240, 66);
      doc.setFont("helvetica", "normal");
      doc.text(`${courseSessions.length} encontros`, 265, 66);

      // Table building
      const daysInMonth = getDaysInMonth(seedfMonth, seedfYear);
      const tableHeaders = [
        "Nº",
        "Nome do Aluno",
        ...Array.from({ length: daysInMonth }, (_, i) => String(i + 1).padStart(2, "0")),
        "TF",
        "% F"
      ];

      const tableRows = courseStudents.map((student, idx) => {
        const studentAbsences = courseSessions.filter(s => {
          const rec = s.records.find(r => r.studentId === student.id);
          return rec?.status === AttendanceStatus.ABSENT;
        }).length;
        
        const freq = courseSessions.length > 0 
          ? Math.round(((courseSessions.length - studentAbsences) / courseSessions.length) * 100) 
          : 100;

        const dayCells = Array.from({ length: daysInMonth }, (_, i) => {
          const dayNum = i + 1;
          const dayStr = String(dayNum).padStart(2, '0');
          const dateStr = `${seedfYear}-${monthStr}-${dayStr}`;

          const session = courseSessions.find(s => s.date === dateStr);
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
        startY: 72,
        head: [tableHeaders],
        body: tableRows,
        theme: "grid",
        headStyles: {
          fillColor: [37, 99, 235], 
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
      const needNewPage = (finalY + 25) > 195;

      if (needNewPage) {
        doc.addPage();
        // Header banner on new page
        doc.setFillColor(15, 23, 42); 
        doc.rect(0, 0, 297, 15, "F");
        doc.setTextColor(255, 255, 255);
        doc.setFont("helvetica", "bold");
        doc.setFontSize(10);
        doc.text(`DIÁRIO DE CLASSE - CONTROLE DE FREQUÊNCIA - ASSINATURAS (${monthName} / ${seedfYear})`, 15, 10);

        const startY = 35;
        doc.setDrawColor(148, 163, 184); 
        doc.setLineWidth(0.5);
        doc.line(20, startY, 100, startY);
        doc.line(120, startY, 200, startY);
        doc.line(215, startY, 275, startY);

        doc.setFont("helvetica", "normal");
        doc.setFontSize(7.5);
        doc.setTextColor(71, 85, 105);
        doc.text("Assinatura do Docente", 60, startY + 4, { align: "center" });
        doc.text("Visto da Coordenação Pedagógica", 160, startY + 4, { align: "center" });
        doc.text("Direção Escolar", 245, startY + 4, { align: "center" });

        doc.setFontSize(6.5);
        doc.text("Legenda: (.) Presença | (F) Falta | (J) Falta Justificada | (—) Sem Aula Registrada", 15, startY + 12);
        doc.text("Nota: Conforme regimento escolar, a frequência mínima exigida para aprovação é de 75%.", 15, startY + 15);
      } else {
        const startY = finalY + 12;
        doc.setDrawColor(148, 163, 184); 
        doc.setLineWidth(0.5);
        doc.line(20, startY, 100, startY);
        doc.line(120, startY, 200, startY);
        doc.line(215, startY, 275, startY);

        doc.setFont("helvetica", "normal");
        doc.setFontSize(7.5);
        doc.setTextColor(71, 85, 105);
        doc.text("Assinatura do Docente", 60, startY + 4, { align: "center" });
        doc.text("Visto da Coordenação Pedagógica", 160, startY + 4, { align: "center" });
        doc.text("Direção Escolar", 245, startY + 4, { align: "center" });

        doc.setFontSize(6.5);
        doc.text("Legenda: (.) Presença | (F) Falta | (J) Falta Justificada | (—) Sem Aula Registrada", 15, startY + 12);
        doc.text("Nota: Conforme regimento escolar, a frequência mínima exigida para aprovação é de 75%.", 15, startY + 15);
      }

      const filename = `diario_classe_${course.name.toLowerCase().replace(/\s+/g, "_")}_${monthName.toLowerCase()}_${seedfYear}.pdf`;
      doc.save(filename);
    } catch (e) {
      console.error("Erro ao gerar PDF do diário de classe:", e);
      alert("Houve um erro ao exportar o PDF do Diário de Classe.");
    }
  };

  return (
    <div className="space-y-6">
      
      {/* Header Utilities */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 no-print">
        <div>
          <h2 className="text-2xl font-bold font-display tracking-tight text-slate-900">
            Diário de Classe e Relatórios
          </h2>
          <p className="text-slate-500 text-xs mt-0.5">
            Visualize o histórico de frequências por turma, edite aulas lançadas ou faça a exportação de planilhas.
          </p>
        </div>

        {/* Action utility buttons */}
        <div className="flex flex-wrap gap-2 w-full sm:w-auto">
          <button
            onClick={handleExportAttendanceSheetPDF}
            className="flex items-center justify-center gap-1.5 px-3.5 py-2 bg-white hover:bg-slate-50 text-slate-700 rounded-xl text-xs font-semibold transition-colors border border-slate-200 shadow-3xs w-full sm:w-auto"
            title="Exportar Folha de Presença Formatada em PDF"
          >
            <Printer className="w-4 h-4 text-blue-600" />
            <span>Lista de Presença (PDF)</span>
          </button>
          <button
            onClick={handleExportGlobalPDF}
            className="flex items-center justify-center gap-1.5 px-3.5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold transition-colors shadow-3xs w-full sm:w-auto"
          >
            <Download className="w-4 h-4" /> Exportar PDF Geral
          </button>
          <button
            onClick={handleExportCSV}
            className="flex items-center justify-center gap-1.5 px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold transition-colors border border-slate-200 shadow-3xs w-full sm:w-auto"
          >
            <FileSpreadsheet className="w-4 h-4 text-blue-600" />
            <span>Exportar CSV</span>
          </button>
          <button
            onClick={handlePrint}
            className="flex items-center justify-center gap-1.5 px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold transition-colors border border-slate-200 shadow-3xs w-full sm:w-auto"
          >
            <Printer className="w-4 h-4" /> Imprimir Diário
          </button>
          <button
            onClick={() => setShowSeedfPanel(!showSeedfPanel)}
            className={`flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all duration-150 border shadow-3xs w-full sm:w-auto ${
              showSeedfPanel
                ? "bg-slate-900 text-white border-slate-900"
                : "bg-white hover:bg-slate-50 text-slate-700 border-slate-200"
            }`}
          >
            <Printer className={`w-4 h-4 ${showSeedfPanel ? "text-blue-400" : "text-blue-600"}`} />
            <span>🇧🇷 Diário de Classe</span>
          </button>
        </div>
      </div>

      {/* Class Diary Configurator Panel */}
      {showSeedfPanel && (
        <div className="bg-gradient-to-br from-slate-900 to-slate-800 text-white border border-slate-800 rounded-2xl p-6 shadow-md text-left space-y-4 no-print animate-in slide-in-from-top-4 duration-200">
          <div className="flex justify-between items-start border-b border-slate-700/50 pb-3">
            <div>
              <h3 className="text-sm font-bold flex items-center gap-2">
                <span>Diário de Classe - Frequência Mensal</span>
                <span className="px-1.5 py-0.5 bg-blue-500/20 border border-blue-500/30 text-blue-400 text-[9px] font-bold rounded">DOC</span>
              </h3>
              <p className="text-[11px] text-slate-300 mt-0.5">Preencha as informações da sua instituição de ensino e selecione o curso para baixar a ata de frequência formatada em PDF.</p>
            </div>
            <button
              onClick={() => setShowSeedfPanel(false)}
              className="text-slate-400 hover:text-white text-xs font-bold font-sans"
            >
              Fechar ×
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 pt-1 text-slate-800">
            <div className="space-y-1">
              <label className="text-[10px] font-bold text-slate-300 uppercase tracking-wider">Mês de Referência</label>
              <select
                value={seedfMonth}
                onChange={e => setSeedfMonth(Number(e.target.value))}
                className="w-full px-3 py-2 border border-slate-700 bg-white rounded-xl text-xs focus:outline-none focus:border-blue-500 font-medium"
              >
                {MONTHS_PT.map(m => (
                  <option key={m.value} value={m.value}>{m.label}</option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-[10px] font-bold text-slate-300 uppercase tracking-wider">Ano Letivo</label>
              <select
                value={seedfYear}
                onChange={e => setSeedfYear(Number(e.target.value))}
                className="w-full px-3 py-2 border border-slate-700 bg-white rounded-xl text-xs focus:outline-none focus:border-blue-500 font-medium"
              >
                <option value={2026}>2026</option>
                <option value={2025}>2025</option>
                <option value={2024}>2024</option>
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-[10px] font-bold text-slate-300 uppercase tracking-wider">Bimestre / Período</label>
              <select
                value={seedfBimester}
                onChange={e => setSeedfBimester(e.target.value)}
                className="w-full px-3 py-2 border border-slate-700 bg-white rounded-xl text-xs focus:outline-none focus:border-blue-500 font-medium"
              >
                <option value="1º Bimestre">1º Bimestre</option>
                <option value="2º Bimestre">2º Bimestre</option>
                <option value="3º Bimestre">3º Bimestre</option>
                <option value="4º Bimestre">4º Bimestre</option>
                <option value="Semestral">Semestral</option>
                <option value="Anual">Anual</option>
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-[10px] font-bold text-slate-300 uppercase tracking-wider">Turno</label>
              <select
                value={seedfShift}
                onChange={e => setSeedfShift(e.target.value)}
                className="w-full px-3 py-2 border border-slate-700 bg-white rounded-xl text-xs focus:outline-none focus:border-blue-500 font-medium"
              >
                <option value="Matutino">Matutino</option>
                <option value="Vespertino">Vespertino</option>
                <option value="Noturno">Noturno</option>
                <option value="Integral">Integral</option>
              </select>
            </div>
            <div className="space-y-1 md:col-span-2">
              <label className="text-[10px] font-bold text-slate-300 uppercase tracking-wider">Regional / Setor</label>
              <input
                type="text"
                value={seedfCre}
                onChange={e => setSeedfCre(e.target.value.toUpperCase())}
                placeholder="Ex: Sede Principal ou Setor de Cursos"
                className="w-full px-3 py-2 border border-slate-700 bg-white rounded-xl text-xs focus:outline-none focus:border-blue-500 font-medium"
              />
            </div>
            <div className="space-y-1 md:col-span-2">
              <label className="text-[10px] font-bold text-slate-300 uppercase tracking-wider">Unidade Escolar / Instituição</label>
              <input
                type="text"
                value={seedfSchool}
                onChange={e => setSeedfSchool(e.target.value.toUpperCase())}
                placeholder="Ex: Centro de Ensino e Formação Profissional"
                className="w-full px-3 py-2 border border-slate-700 bg-white rounded-xl text-xs focus:outline-none focus:border-blue-500 font-medium"
              />
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-3 border-t border-slate-700/50">
            <span className="text-[11px] text-slate-400">Selecione uma turma abaixo para gerar o relatório em formato paisagem (PDF):</span>
            <div className="flex gap-2 w-full sm:w-auto overflow-x-auto pb-1">
              {courses.map(course => (
                <button
                  key={course.id}
                  onClick={() => handleExportSEEDFDiarioPDF(course.id)}
                  className="px-3 py-1.5 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-lg text-[10px] whitespace-nowrap transition-colors flex items-center gap-1 shrink-0"
                >
                  <Printer className="w-3 h-3 text-blue-300" /> {course.name}
                </button>
              ))}
              {courses.length === 0 && (
                <span className="text-[10px] text-slate-500 italic">Cadastre turmas para visualizar.</span>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Filter and search bars */}
      <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between bg-white border border-slate-100 rounded-2xl p-4 shadow-2xs no-print">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder="Buscar por tema da aula ou nome de curso..."
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-4 py-2 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
          />
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs text-slate-400 font-bold uppercase shrink-0">Filtrar Curso:</span>
          <select
            value={selectedCourseId}
            onChange={e => setSelectedCourseId(e.target.value)}
            className="px-3 py-1.5 border border-slate-200 bg-white hover:bg-slate-50 rounded-xl text-xs focus:outline-none focus:border-blue-500 text-slate-700 font-medium"
          >
            <option value="Todos">Todos os Cursos</option>
            {courses.map(c => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Main Historical List */}
      <div className="space-y-4">
        {filteredSessions.sort((a, b) => b.date.localeCompare(a.date)).map(session => {
          const course = courses.find(c => c.id === session.courseId);
          const presents = session.records.filter(r => r.status === AttendanceStatus.PRESENT).length;
          const justified = session.records.filter(r => r.status === AttendanceStatus.JUSTIFIED).length;
          const absents = session.records.filter(r => r.status === AttendanceStatus.ABSENT).length;
          const total = session.records.length;
          const percentage = total > 0 ? Math.round(((presents + justified) / total) * 100) : 0;
          const isExpanded = expandedSessionId === session.id;

          return (
            <div
              key={session.id}
              className={`bg-white border rounded-2xl overflow-hidden transition-all duration-200 shadow-2xs print-card ${
                isExpanded ? "border-blue-500 ring-1 ring-blue-500/20" : "border-slate-100 hover:border-slate-200"
              }`}
            >
              {/* Card Summary Line */}
              <div
                onClick={() => handleToggleExpand(session.id)}
                className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 cursor-pointer hover:bg-slate-50/20"
              >
                <div className="space-y-1.5 flex-1 min-w-0">
                  <div className="flex flex-wrap gap-2 items-center">
                    <span className="text-xs font-semibold text-slate-500 flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5" />
                      {new Date(session.date + "T00:00:00").toLocaleDateString("pt-BR")}
                    </span>
                    <span className="text-slate-300">•</span>
                    <span className="text-xs font-bold text-blue-600 bg-blue-50 px-2 py-0.5 rounded">
                      {course?.name || "Curso Removido"}
                    </span>
                    {session.startTime && session.endTime && (
                      <>
                        <span className="text-slate-300">•</span>
                        <span className="text-xs font-semibold text-slate-500 flex items-center gap-1 bg-slate-50 px-2 py-0.5 rounded border border-slate-100">
                          <Clock className="w-3.5 h-3.5 text-slate-400" />
                          {session.startTime} - {session.endTime}
                        </span>
                      </>
                    )}
                  </div>
                  <h3 className="text-base font-bold text-slate-800 font-display truncate">
                    {session.title}
                  </h3>
                </div>

                <div className="flex items-center gap-4 shrink-0 justify-between sm:justify-end">
                  <div className="inline-flex items-center gap-1.5 px-2 py-1 bg-slate-50 rounded-lg border border-slate-100 text-xs font-medium text-slate-700">
                    <span className="font-mono text-slate-900 font-bold">{percentage}%</span>
                    <span className="text-slate-300">|</span>
                    <span className="text-blue-600 font-semibold">{presents}P</span>
                    <span className="text-slate-300">·</span>
                    <span className="text-amber-500 font-semibold">{justified}J</span>
                    <span className="text-slate-300">·</span>
                    <span className="text-rose-500 font-semibold">{absents}F</span>
                  </div>
                  
                  <div className="text-slate-400 no-print">
                    {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                  </div>
                </div>
              </div>

              {/* Expanded details container */}
              {isExpanded && (
                <div className="border-t border-slate-100 bg-slate-50/10 p-6 space-y-6">
                  
                  {/* Mode 1: Edit Lecture Details */}
                  {editingSession ? (
                    <div className="space-y-4 bg-slate-50 p-4 rounded-xl border border-slate-100">
                      <div className="flex justify-between items-center pb-2 border-b border-slate-200">
                        <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider">Editando Informações da Aula</h4>
                        <div className="flex gap-1.5">
                          <button
                            onClick={() => setEditingSession(null)}
                            className="p-1 hover:bg-slate-200 text-slate-500 rounded-lg text-xs"
                          >
                            Cancelar
                          </button>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-5 gap-4">
                        <div className="space-y-1 sm:col-span-1">
                          <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Data da Aula</label>
                          <input
                            type="date"
                            value={editedDate}
                            onChange={e => setEditedDate(e.target.value)}
                            className="w-full px-3 py-1.5 border border-slate-200 rounded-lg text-xs focus:outline-none focus:border-blue-500 bg-white"
                          />
                        </div>
                        <div className="space-y-1 sm:col-span-2">
                          <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Tema / Tópico da Aula</label>
                          <input
                            type="text"
                            value={editedTitle}
                            onChange={e => setEditedTitle(e.target.value)}
                            className="w-full px-3 py-1.5 border border-slate-200 rounded-lg text-xs focus:outline-none focus:border-blue-500 bg-white"
                          />
                        </div>
                        <div className="space-y-1 sm:col-span-1">
                          <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Início</label>
                          <input
                            type="time"
                            value={editedStartTime}
                            onChange={e => setEditedStartTime(e.target.value)}
                            className="w-full px-3 py-1.5 border border-slate-200 rounded-lg text-xs focus:outline-none focus:border-blue-500 bg-white font-semibold text-slate-700"
                          />
                        </div>
                        <div className="space-y-1 sm:col-span-1">
                          <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Término</label>
                          <input
                            type="time"
                            value={editedEndTime}
                            onChange={e => setEditedEndTime(e.target.value)}
                            className="w-full px-3 py-1.5 border border-slate-200 rounded-lg text-xs focus:outline-none focus:border-blue-500 bg-white font-semibold text-slate-700"
                          />
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4 text-xs no-print">
                      <div className="space-y-0.5">
                        <p className="text-slate-500 font-semibold">Professor: <span className="text-slate-800">{course?.teacher}</span></p>
                        <p className="text-slate-400 font-medium">Lançado de forma digital em conformidade com as diretrizes acadêmicas.</p>
                      </div>

                      <div className="flex gap-2">
                        <button
                          onClick={() => handleExportSessionPDF(session)}
                          className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 rounded-lg font-semibold transition-colors"
                        >
                          <FileText className="w-3.5 h-3.5" /> Exportar Ata (PDF)
                        </button>
                        <button
                          onClick={() => handleStartEdit(session)}
                          className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg font-semibold transition-colors"
                        >
                          <Edit3 className="w-3.5 h-3.5" /> Corrigir Chamada
                        </button>
                        <button
                          onClick={() => handleDelete(session.id)}
                          className="flex items-center gap-1.5 px-3 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-600 rounded-lg font-semibold transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" /> Excluir Registro
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Active List of Roll Student Statuses */}
                  <div className="border border-slate-100 rounded-xl overflow-hidden bg-white shadow-3xs">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b border-slate-100 bg-slate-50/50 text-xs text-slate-400 font-bold uppercase tracking-wider">
                          <th className="px-5 py-3 font-medium">Matrícula</th>
                          <th className="px-5 py-3 font-medium">Nome do Aluno</th>
                          <th className="px-5 py-3 text-center font-medium">Presença</th>
                          <th className="px-5 py-3 font-medium">Justificativa / Comentários</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-50 text-sm">
                        {session.records.map(record => {
                          const student = students.find(s => s.id === record.studentId);
                          const editRec = editedRecords[record.studentId];

                          return (
                            <tr key={record.studentId} className="hover:bg-slate-50/30">
                              <td className="px-5 py-3 font-mono text-slate-500 text-xs">
                                {student?.registrationNumber || "—"}
                              </td>
                              <td className="px-5 py-3 font-semibold text-slate-800">
                                {student?.name || "Aluno Removido"}
                              </td>
                              <td className="px-5 py-3 text-center">
                                {editingSession ? (
                                  /* Edit roll dropdown selector segment inside row */
                                  <div className="inline-flex p-0.5 bg-slate-100 rounded-lg text-[10px] font-bold">
                                    <button
                                      onClick={() => handleStatusChange(record.studentId, AttendanceStatus.PRESENT)}
                                      className={`px-2.5 py-1 rounded-md transition-colors ${
                                        editRec?.status === AttendanceStatus.PRESENT ? "bg-blue-600 text-white" : "text-slate-500"
                                      }`}
                                    >
                                      P
                                    </button>
                                    <button
                                      onClick={() => handleStatusChange(record.studentId, AttendanceStatus.ABSENT)}
                                      className={`px-2.5 py-1 rounded-md transition-colors ${
                                        editRec?.status === AttendanceStatus.ABSENT ? "bg-rose-600 text-white" : "text-slate-500"
                                      }`}
                                    >
                                      F
                                    </button>
                                    <button
                                      onClick={() => handleStatusChange(record.studentId, AttendanceStatus.JUSTIFIED)}
                                      className={`px-2.5 py-1 rounded-md transition-colors ${
                                        editRec?.status === AttendanceStatus.JUSTIFIED ? "bg-amber-500 text-white" : "text-slate-500"
                                      }`}
                                    >
                                      J
                                    </button>
                                  </div>
                                ) : (
                                  /* Display standard badge */
                                  <span className={`inline-block px-2 py-0.5 text-xs font-bold font-mono rounded ${
                                    record.status === AttendanceStatus.PRESENT 
                                      ? "bg-blue-50 text-blue-700" 
                                      : record.status === AttendanceStatus.JUSTIFIED
                                      ? "bg-amber-50 text-amber-700"
                                      : "bg-rose-50 text-rose-700"
                                  }`}>
                                    {record.status === AttendanceStatus.PRESENT ? "P (Presente)" : record.status === AttendanceStatus.JUSTIFIED ? "J (Justificado)" : "F (Falta)"}
                                  </span>
                                )}
                              </td>
                              <td className="px-5 py-3 text-slate-500">
                                {editingSession ? (
                                  <input
                                    type="text"
                                    value={editRec?.notes || ""}
                                    onChange={e => handleNotesChange(record.studentId, e.target.value)}
                                    placeholder="Escrever justificativa..."
                                    className="w-full px-3 py-1 border border-slate-200 focus:border-blue-500 rounded-md text-xs focus:outline-none"
                                  />
                                ) : (
                                  <span className="italic text-xs text-slate-400">
                                    {record.notes || "—"}
                                  </span>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>

                  {/* Mode edit actions bar */}
                  {editingSession && (
                    <div className="flex justify-end gap-2 no-print">
                      <button
                        onClick={() => setEditingSession(null)}
                        className="px-3.5 py-1.5 border border-slate-200 hover:bg-slate-100 text-slate-600 rounded-xl text-xs font-semibold transition-colors"
                      >
                        Cancelar Correções
                      </button>
                      <button
                        onClick={handleSaveEdit}
                        className="px-4 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold transition-colors flex items-center gap-1"
                      >
                        <Check className="w-3.5 h-3.5" /> Confirmar Alterações
                      </button>
                    </div>
                  )}

                </div>
              )}
            </div>
          );
        })}

        {filteredSessions.length === 0 && (
          <div className="bg-white border border-slate-100 rounded-2xl py-16 text-center text-slate-400">
            <FileText className="w-12 h-12 mx-auto text-slate-300 mb-3" />
            <p className="font-bold text-slate-600 text-sm">Nenhuma aula registrada encontrada</p>
            <p className="text-xs text-slate-400 mt-1">
              Comece cadastrando aulas e fazendo chamadas para que as informações apareçam nos relatórios.
            </p>
          </div>
        )}
      </div>

      {/* Hidden Print Only Template (Rendered as physical invoice grid for teachers to download/print) */}
      <div className="hidden print-only print:block space-y-8 p-6">
        <div className="text-center space-y-2 border-b-2 border-slate-900 pb-4">
          <h1 className="text-2xl font-bold font-display uppercase tracking-wider text-slate-900">Diário de Presença Unificado</h1>
          <p className="text-xs font-semibold text-slate-600">SISTEMA INTEGRADO DE FREQUÊNCIA DE ALUNOS</p>
          <p className="text-[10px] text-slate-400">Data de Geração: {new Date().toLocaleString("pt-BR")}</p>
        </div>

        {courses.map(course => {
          const courseSessions = sessions.filter(s => s.courseId === course.id);
          const courseStudents = students.filter(s => s.courseIds.includes(course.id));

          if (courseStudents.length === 0) return null;

          return (
            <div key={course.id} className="space-y-4 break-after-page page-break-after">
              <div className="bg-slate-50 p-4 border border-slate-200 rounded-xl space-y-1">
                <h2 className="text-lg font-bold text-slate-950 font-display uppercase">{course.name}</h2>
                <p className="text-xs text-slate-700 font-semibold">Professor Responsável: {course.teacher}</p>
                <p className="text-xs text-slate-600">Horário: {course.schedule} | Total de Aulas: {courseSessions.length}</p>
              </div>

              <table className="w-full text-left border-2 border-slate-200 border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-100 border-b-2 border-slate-200 text-[10px] font-bold uppercase text-slate-700">
                    <th className="p-2 border-r border-slate-200">Matrícula</th>
                    <th className="p-2 border-r border-slate-200">Nome do Aluno</th>
                    {courseSessions.sort((a, b) => a.date.localeCompare(b.date)).map(s => (
                      <th key={s.id} className="p-2 border-r border-slate-200 text-center font-mono text-[9px]">
                        {s.date.split("-")[2]}/{s.date.split("-")[1]}
                      </th>
                    ))}
                    <th className="p-2 text-center">% Freq.</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 font-medium">
                  {courseStudents.map(student => {
                    let present = 0;
                    let justified = 0;
                    let total = 0;

                    return (
                      <tr key={student.id} className="hover:bg-slate-50/10">
                        <td className="p-2 border-r border-slate-200 font-mono text-slate-600 font-bold">{student.registrationNumber}</td>
                        <td className="p-2 border-r border-slate-200 font-bold text-slate-900">{student.name}</td>
                        {courseSessions.sort((a, b) => a.date.localeCompare(b.date)).map(s => {
                          const r = s.records.find(rec => rec.studentId === student.id);
                          if (r) {
                            total++;
                            if (r.status === AttendanceStatus.PRESENT) present++;
                            else if (r.status === AttendanceStatus.JUSTIFIED) justified++;
                          }
                          return (
                            <td key={s.id} className="p-2 border-r border-slate-200 text-center font-mono font-bold">
                              {r?.status || "—"}
                            </td>
                          );
                        })}
                        <td className="p-2 text-center font-mono font-bold text-slate-900">
                          {total > 0 ? `${Math.round(((present + justified) / total) * 100)}%` : "100%"}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          );
        })}
      </div>

    </div>
  );
}
