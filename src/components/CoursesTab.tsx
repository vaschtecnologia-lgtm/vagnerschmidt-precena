import React, { useState } from "react";
import { Course, Student, Session, Teacher, Institution } from "../types";
import { Plus, Search, Trash2, Edit2, BookOpen, Clock, Calendar, User, ArrowLeft, Check, AlertCircle, X, Users, Award, Download, Printer } from "lucide-react";
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";

interface CoursesTabProps {
  courses: Course[];
  students: Student[];
  sessions: Session[];
  teachers: Teacher[];
  institution?: Institution;
  onAddCourse: (course: Omit<Course, "id">) => void;
  onEditCourse: (course: Course) => void;
  onDeleteCourse: (courseId: string) => void;
  onUpdateEnrollment: (courseId: string, studentIds: string[]) => void;
  selectedCourseIdParam: string | null;
  onClearParam: () => void;
}

export default function CoursesTab({
  courses,
  students,
  sessions,
  teachers,
  institution,
  onAddCourse,
  onEditCourse,
  onDeleteCourse,
  onUpdateEnrollment,
  selectedCourseIdParam,
  onClearParam
}: CoursesTabProps) {
  // Navigation states
  const [selectedCourseId, setSelectedCourseId] = useState<string | null>(selectedCourseIdParam);
  const [isAddingCourse, setIsAddingCourse] = useState(false);
  const [editingCourse, setEditingCourse] = useState<Course | null>(null);
  const [isEnrollingStudents, setIsEnrollingStudents] = useState(false);

  // Signable attendance list export modal state
  const [isSignableModalOpen, setIsSignableModalOpen] = useState(false);
  const [signableType, setSignableType] = useState<"daily" | "grid">("daily");
  const [dailyDate, setDailyDate] = useState<string>(new Date().toISOString().split("T")[0]);
  const [dailyTopic, setDailyTopic] = useState<string>("");
  const [gridColCount, setGridColCount] = useState<number>(5);
  const [gridOrientation, setGridOrientation] = useState<"portrait" | "landscape">("portrait");

  // Form states
  const [searchTerm, setSearchTerm] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("Todos");
  
  // Course form inputs
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [teacher, setTeacher] = useState("");
  const [schedule, setSchedule] = useState("");
  const [category, setCategory] = useState("Tecnologia");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [logo, setLogo] = useState("");
  const [sponsor1Name, setSponsor1Name] = useState("");
  const [sponsor1Logo, setSponsor1Logo] = useState("");
  const [sponsor2Name, setSponsor2Name] = useState("");
  const [sponsor2Logo, setSponsor2Logo] = useState("");
  const [sponsor3Name, setSponsor3Name] = useState("");
  const [sponsor3Logo, setSponsor3Logo] = useState("");

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>, setter: (val: string) => void) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 2 * 1024 * 1024) {
        alert("A imagem selecionada é muito grande. O tamanho máximo permitido é de 2MB.");
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        setter(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  // Search filter courses
  const filteredCourses = courses.filter(c => {
    const matchesSearch = c.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          c.teacher.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = categoryFilter === "Todos" || c.category === categoryFilter;
    return matchesSearch && matchesCategory;
  });

  // Unique categories for filter dropdown
  const categories = ["Todos", ...Array.from(new Set(courses.map(c => c.category || "Geral")))];

  // Active course if detail view is selected
  const activeCourseId = selectedCourseIdParam || selectedCourseId;
  const activeCourse = courses.find(c => c.id === activeCourseId);

  // Stats for the active course
  const courseStudents = activeCourse ? students.filter(s => s.courseIds.includes(activeCourse.id)) : [];
  const courseSessions = activeCourse ? sessions.filter(s => s.courseId === activeCourse.id) : [];
  const courseTeacher = activeCourse ? teachers.find(t => t.name.toLowerCase() === activeCourse.teacher.toLowerCase()) : null;

  // Enrollment selection state (inside modal)
  const [enrolledStudentIds, setEnrolledStudentIds] = useState<string[]>([]);

  const handleOpenEnrollmentModal = () => {
    if (!activeCourse) return;
    // Pre-populate currently enrolled student IDs
    setEnrolledStudentIds(courseStudents.map(s => s.id));
    setIsEnrollingStudents(true);
  };

  const handleSaveEnrollment = () => {
    if (!activeCourse) return;
    onUpdateEnrollment(activeCourse.id, enrolledStudentIds);
    setIsEnrollingStudents(false);
  };

  const toggleStudentSelection = (studentId: string) => {
    setEnrolledStudentIds(prev => 
      prev.includes(studentId)
        ? prev.filter(id => id !== studentId)
        : [...prev, studentId]
    );
  };

  const handleOpenAdd = () => {
    setName("");
    setDescription("");
    setTeacher("");
    setSchedule("");
    setCategory("Tecnologia");
    setStartDate("");
    setEndDate("");
    setLogo("");
    setSponsor1Name("");
    setSponsor1Logo("");
    setSponsor2Name("");
    setSponsor2Logo("");
    setSponsor3Name("");
    setSponsor3Logo("");
    setIsAddingCourse(true);
  };

  const handleOpenEdit = (course: Course) => {
    setName(course.name);
    setDescription(course.description);
    setTeacher(course.teacher);
    setSchedule(course.schedule);
    setCategory(course.category || "Tecnologia");
    setStartDate(course.startDate);
    setEndDate(course.endDate);
    setLogo(course.logo || "");
    setSponsor1Name(course.sponsor1Name || "");
    setSponsor1Logo(course.sponsor1Logo || "");
    setSponsor2Name(course.sponsor2Name || "");
    setSponsor2Logo(course.sponsor2Logo || "");
    setSponsor3Name(course.sponsor3Name || "");
    setSponsor3Logo(course.sponsor3Logo || "");
    setEditingCourse(course);
  };

  const handleSubmitCourse = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !teacher) return;

    const payload = {
      name: name.toUpperCase().trim(),
      description: description ? description.toUpperCase().trim() : "",
      teacher: teacher.toUpperCase().trim(),
      schedule: schedule ? schedule.toUpperCase().trim() : "",
      category: category ? category.toUpperCase().trim() : "",
      startDate,
      endDate,
      logo: logo || undefined,
      sponsor1Name: sponsor1Name.toUpperCase().trim() || undefined,
      sponsor1Logo: sponsor1Logo || undefined,
      sponsor2Name: sponsor2Name.toUpperCase().trim() || undefined,
      sponsor2Logo: sponsor2Logo || undefined,
      sponsor3Name: sponsor3Name.toUpperCase().trim() || undefined,
      sponsor3Logo: sponsor3Logo || undefined
    };

    if (editingCourse) {
      onEditCourse({
        ...editingCourse,
        ...payload
      });
      setEditingCourse(null);
    } else {
      onAddCourse(payload);
      setIsAddingCourse(false);
    }
  };

  const handleDelete = (courseId: string) => {
    onDeleteCourse(courseId);
    if (selectedCourseId === courseId) {
      setSelectedCourseId(null);
    }
    onClearParam();
  };

  const handleExportCoursesPDF = () => {
    try {
      const doc = new jsPDF({
        orientation: "portrait",
        unit: "mm",
        format: "a4"
      });

      // Header banner
      doc.setFillColor(37, 99, 235); // blue-500
      doc.rect(0, 0, 210, 30, "F");

      doc.setTextColor(255, 255, 255);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(16);
      doc.text("RELATÓRIO GERAL DE CURSOS E TURMAS", 15, 12);

      doc.setFont("helvetica", "normal");
      doc.setFontSize(9);
      doc.text("DIÁRIO DE CLASSE — SISTEMA DE CONTROLE DE PRESENÇA E CURSOS", 15, 19);
      doc.text(`Data de Emissão: ${new Date().toLocaleDateString("pt-BR")}  |  Total de Cursos: ${courses.length}`, 15, 24);

      const tableHeaders = ["Nome do Curso", "Professor", "Categoria", "Horário", "Alunos", "Aulas", "% Freq."];
      const tableRows = courses.map(course => {
        const courseStudents = students.filter(s => s.courseIds.includes(course.id));
        const courseSessions = sessions.filter(s => s.courseId === course.id);
        
        let totalRecords = 0;
        let presents = 0;
        let justified = 0;

        courseSessions.forEach(s => {
          s.records.forEach(r => {
            totalRecords++;
            if (r.status === "P") presents++;
            else if (r.status === "J") justified++;
          });
        });

        const rate = totalRecords > 0 ? `${Math.round(((presents + justified) / totalRecords) * 100)}%` : "100%";

        return [
          course.name,
          course.teacher,
          course.category || "Geral",
          course.schedule || "—",
          courseStudents.length,
          courseSessions.length,
          rate
        ];
      });

      autoTable(doc, {
        startY: 36,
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
          cellPadding: 3,
          textColor: [51, 65, 85]
        },
        columnStyles: {
          0: { fontStyle: "bold" },
          1: { fontStyle: "bold" },
          4: { halign: "center" },
          5: { halign: "center" },
          6: { fontStyle: "bold", halign: "center" }
        }
      });

      doc.save(`relatorio_cursos_${new Date().toISOString().split("T")[0]}.pdf`);
    } catch (e) {
      console.error("Erro ao exportar PDF:", e);
      alert("Houve um erro ao exportar o PDF de cursos.");
    }
  };

  const handleExportCourseDetailPDF = (course: Course) => {
    try {
      const courseStudents = students.filter(s => s.courseIds.includes(course.id));
      const courseSessions = sessions.filter(s => s.courseId === course.id);

      let totalRecords = 0;
      let presents = 0;
      let justified = 0;

      courseSessions.forEach(s => {
        s.records.forEach(r => {
          totalRecords++;
          if (r.status === "P") presents++;
          else if (r.status === "J") justified++;
        });
      });

      const attendanceRate = totalRecords > 0 
        ? Math.round(((presents + justified) / totalRecords) * 100) 
        : 100;

      const doc = new jsPDF();

      // Top header banner
      doc.setFillColor(37, 99, 235); // blue-500
      doc.rect(0, 0, 210, 35, "F");
      
      doc.setTextColor(255, 255, 255);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(18);
      doc.text("FICHA DESCRITIVA E DIÁRIO DE CLASSE DO CURSO", 15, 15);
      
      doc.setFont("helvetica", "normal");
      doc.setFontSize(9);
      doc.text("SISTEMA DE GESTÃO ACADÊMICA — DIÁRIO DE CLASSE", 15, 22);
      doc.text(`Emitido em: ${new Date().toLocaleDateString("pt-BR")} às ${new Date().toLocaleTimeString("pt-BR")}`, 15, 28);

      // Add Course Logo if exists
      const courseLogo = course.logo || institution?.logo;
      if (courseLogo) {
        try {
          doc.setFillColor(255, 255, 255);
          doc.roundedRect(165, 5, 25, 25, 3, 3, "F");
          doc.addImage(courseLogo, "PNG", 167, 7, 21, 21);
        } catch (logoErr) {
          console.error("Failed to add course logo to PDF:", logoErr);
        }
      }

      // Section 1: Dados do Curso
      doc.setTextColor(15, 23, 42); // slate-900
      doc.setFont("helvetica", "bold");
      doc.setFontSize(11);
      doc.text("INFORMAÇÕES GERAIS DO CURSO / DISCIPLINA", 15, 48);
      
      doc.setDrawColor(226, 232, 240); // slate-200
      doc.setLineWidth(0.5);
      doc.line(15, 51, 195, 51);

      let currentY = 58;

      doc.setFont("helvetica", "bold");
      doc.setFontSize(9.5);
      doc.text("Nome do Curso:", 15, currentY);
      doc.setFont("helvetica", "normal");
      const courseNameLines = doc.splitTextToSize(course.name, 145);
      doc.text(courseNameLines, 52, currentY);

      currentY += Math.max(6, courseNameLines.length * 5);

      doc.setFont("helvetica", "bold");
      doc.text("Categoria:", 15, currentY);
      doc.setFont("helvetica", "normal");
      const categoryLines = doc.splitTextToSize(course.category || "Geral", 145);
      doc.text(categoryLines, 52, currentY);

      currentY += Math.max(6, categoryLines.length * 5);

      doc.setFont("helvetica", "bold");
      doc.text("Professor Responsável:", 15, currentY);
      doc.setFont("helvetica", "normal");
      const teacherNameLines = doc.splitTextToSize(course.teacher, 145);
      doc.text(teacherNameLines, 52, currentY);

      currentY += Math.max(6, teacherNameLines.length * 5);

      doc.setFont("helvetica", "bold");
      doc.text("Horário / Cronograma:", 15, currentY);
      doc.setFont("helvetica", "normal");
      const scheduleLines = doc.splitTextToSize(course.schedule || "Não definido", 145);
      doc.text(scheduleLines, 52, currentY);

      currentY += Math.max(6, scheduleLines.length * 5);

      doc.setFont("helvetica", "bold");
      doc.text("Descrição / Programa:", 15, currentY);
      doc.setFont("helvetica", "normal");
      const descriptionLines = doc.splitTextToSize(course.description || "Nenhuma descrição informada.", 145);
      doc.text(descriptionLines, 52, currentY);

      currentY += Math.max(8, descriptionLines.length * 5);

      // Core Indicators
      const metricsStartY = currentY + 6;
      doc.setFont("helvetica", "bold");
      doc.setFontSize(11);
      doc.text("MÉTRICAS E INDICADORES DA TURMA", 15, metricsStartY);
      doc.line(15, metricsStartY + 3, 195, metricsStartY + 3);

      doc.setFont("helvetica", "bold");
      doc.setFontSize(9.5);
      doc.text("Alunos Matriculados:", 15, metricsStartY + 10);
      doc.setFont("helvetica", "normal");
      doc.text(`${courseStudents.length} discentes ativos`, 55, metricsStartY + 10);

      doc.setFont("helvetica", "bold");
      doc.text("Aulas Lançadas:", 15, metricsStartY + 16);
      doc.setFont("helvetica", "normal");
      doc.text(`${courseSessions.length} aulas registradas`, 55, metricsStartY + 16);

      doc.setFont("helvetica", "bold");
      doc.text("Frequência Média:", 15, metricsStartY + 22);
      doc.setFont("helvetica", "bold");
      doc.setTextColor(attendanceRate >= 85 ? 37 : 225, attendanceRate >= 85 ? 99 : 100, attendanceRate >= 85 ? 235 : 50);
      doc.text(`${attendanceRate}% de assiduidade`, 55, metricsStartY + 22);
      doc.setTextColor(15, 23, 42);

      // Section 2: Alunos Matriculados
      const studentsTableStartY = metricsStartY + 32;
      doc.setFont("helvetica", "bold");
      doc.setFontSize(11);
      doc.text("RELAÇÃO DE ALUNOS MATRICULADOS", 15, studentsTableStartY);
      doc.line(15, studentsTableStartY + 3, 195, studentsTableStartY + 3);

      if (courseStudents.length === 0) {
        doc.setFont("helvetica", "italic");
        doc.setFontSize(9);
        doc.text("Nenhum aluno matriculado nesta turma atualmente.", 15, studentsTableStartY + 10);
      } else {
        const studentHeaders = ["Matrícula", "Nome do Aluno", "E-mail de Contato", "Frequência Individual"];
        const studentRows = courseStudents.map(student => {
          let present = 0;
          let total = 0;
          let justified = 0;

          courseSessions.forEach(s => {
            const r = s.records.find(rec => rec.studentId === student.id);
            if (r) {
              total++;
              if (r.status === "P") present++;
              else if (r.status === "J") justified++;
            }
          });

          const rate = total > 0 ? `${Math.round(((present + justified) / total) * 100)}%` : "100%";

          return [
            student.registrationNumber,
            student.name,
            student.email,
            rate
          ];
        });

        autoTable(doc, {
          startY: studentsTableStartY + 6,
          head: [studentHeaders],
          body: studentRows,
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
            0: { fontStyle: "bold", font: "courier" },
            1: { fontStyle: "bold" },
            3: { fontStyle: "bold", halign: "center" }
          }
        });
      }

      // Section 3: Cronograma de Aulas
      const sessionsStartY = (doc as any).lastAutoTable?.finalY ? (doc as any).lastAutoTable.finalY + 12 : studentsTableStartY + 30;
      
      // Prevent overlapping footer if page ends
      if (sessionsStartY > 220) {
        doc.addPage();
        doc.setFont("helvetica", "bold");
        doc.setFontSize(11);
        doc.text("CRONOGRAMA DE AULAS MINISTRADAS", 15, 25);
        doc.line(15, 28, 195, 28);
      } else {
        doc.setFont("helvetica", "bold");
        doc.setFontSize(11);
        doc.text("CRONOGRAMA DE AULAS MINISTRADAS", 15, sessionsStartY);
        doc.line(15, sessionsStartY + 3, 195, sessionsStartY + 3);
      }

      const sessionsTableStartY = sessionsStartY > 220 ? 32 : sessionsStartY + 6;

      if (courseSessions.length === 0) {
        doc.setFont("helvetica", "italic");
        doc.setFontSize(9);
        doc.text("Nenhuma aula foi lançada para este curso até o momento.", 15, sessionsTableStartY + 4);
      } else {
        const sessionHeaders = ["Data da Aula", "Tema / Conteúdo Letivo", "Presentes", "Faltas", "% Presença"];
        const sessionRows = courseSessions
          .sort((a, b) => b.date.localeCompare(a.date))
          .map(s => {
            const pres = s.records.filter(r => r.status === "P").length;
            const just = s.records.filter(r => r.status === "J").length;
            const abs = s.records.filter(r => r.status === "F").length;
            const tot = s.records.length;
            const pct = tot > 0 ? `${Math.round(((pres + just) / tot) * 100)}%` : "100%";

            return [
              new Date(s.date + "T00:00:00").toLocaleDateString("pt-BR"),
              s.title,
              pres,
              abs,
              pct
            ];
          });

        autoTable(doc, {
          startY: sessionsTableStartY,
          head: [sessionHeaders],
          body: sessionRows,
          theme: "grid",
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
            0: { fontStyle: "bold", cellWidth: 25 },
            1: { cellWidth: 100 },
            2: { halign: "center", cellWidth: 20 },
            3: { halign: "center", cellWidth: 20 },
            4: { fontStyle: "bold", halign: "center" }
          }
        });
      }

      // Sponsors/Patrocinadores section
      let sponsors = [
        { name: course.sponsor1Name, logo: course.sponsor1Logo },
        { name: course.sponsor2Name, logo: course.sponsor2Logo },
        { name: course.sponsor3Name, logo: course.sponsor3Logo }
      ].filter(s => s.name || s.logo);

      if (sponsors.length === 0 && institution) {
        sponsors = [
          { name: institution.sponsor1Name, logo: institution.sponsor1Logo },
          { name: institution.sponsor2Name, logo: institution.sponsor2Logo },
          { name: institution.sponsor3Name, logo: institution.sponsor3Logo }
        ].filter(s => s.name || s.logo);
      }

      if (sponsors.length > 0) {
        const lastY = (doc as any).lastAutoTable?.finalY || sessionsTableStartY + 20;
        let startY = lastY + 12;
        
        if (startY > 240) {
          doc.addPage();
          startY = 25;
        }

        doc.setDrawColor(226, 232, 240); // slate-200
        doc.setLineWidth(0.5);
        doc.line(15, startY, 195, startY);

        doc.setFont("helvetica", "bold");
        doc.setFontSize(8.5);
        doc.setTextColor(100, 116, 139); // slate-500
        doc.text("PATROCINADORES E APOIADORES DO CURSO:", 15, startY + 6);

        let currentX = 15;
        const colWidth = 60;
        sponsors.forEach((sp, i) => {
          const spX = currentX + (i * colWidth);
          doc.setFillColor(248, 250, 252); // slate-50
          doc.roundedRect(spX, startY + 10, 55, 20, 2, 2, "F");

          if (sp.logo) {
            try {
              doc.addImage(sp.logo, "PNG", spX + 2, startY + 12, 16, 16);
            } catch (imgErr) {
              console.error("Failed to add sponsor logo:", imgErr);
            }
          }

          doc.setFont("helvetica", sp.logo ? "normal" : "bold");
          doc.setFontSize(7.5);
          doc.setTextColor(51, 65, 85);
          
          const textX = sp.logo ? spX + 20 : spX + 4;
          const textY = startY + 21;
          const textMaxW = sp.logo ? 32 : 47;
          
          doc.text(sp.name || "Apoiador Oficial", textX, textY, { maxWidth: textMaxW });
        });
      }

      // Save PDF
      doc.save(`ficha_curso_${course.name.toLowerCase().replace(/\s+/g, "_")}.pdf`);
    } catch (e) {
      console.error("Erro ao gerar PDF do curso:", e);
      alert("Houve um erro ao gerar o PDF da ficha descritiva do curso.");
    }
  };

  const handleExportDailySignablePDF = (course: Course, dateString: string, classTopic: string) => {
    try {
      const courseStudents = students
        .filter(s => s.courseIds.includes(course.id))
        .sort((a, b) => a.name.localeCompare(b.name, "pt-BR", { sensitivity: "base" }));

      if (courseStudents.length === 0) {
        alert("Não há alunos matriculados neste curso para gerar a lista de presença.");
        return;
      }

      const doc = new jsPDF({
        orientation: "portrait",
        unit: "mm",
        format: "a4"
      });

      // Header Banner (Navy/blue theme)
      doc.setFillColor(15, 23, 42); // slate-900 (elegant navy/dark)
      doc.rect(0, 0, 210, 32, "F");
      
      doc.setFillColor(37, 99, 235); // blue accent
      doc.rect(0, 32, 210, 2, "F");

      doc.setTextColor(255, 255, 255);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(15);
      doc.text("LISTA DE PRESENÇA E ASSINATURAS", 15, 14);

      doc.setFont("helvetica", "normal");
      doc.setFontSize(8);
      doc.text("CONTROLE DE FREQUÊNCIA DE ALUNOS — DIÁRIO DE CLASSE FÍSICO", 15, 21);
      doc.text(`Emitido em: ${new Date().toLocaleDateString("pt-BR")} às ${new Date().toLocaleTimeString("pt-BR")}`, 15, 26);

      // Add Course Logo if exists
      const dailyLogo = course.logo || institution?.logo;
      if (dailyLogo) {
        try {
          doc.setFillColor(255, 255, 255);
          doc.roundedRect(165, 4, 24, 24, 3, 3, "F");
          doc.addImage(dailyLogo, "PNG", 167, 6, 20, 20);
        } catch (logoErr) {
          console.error("Failed to add course logo to daily presence PDF:", logoErr);
        }
      }

      // Course and Class Information Panel
      doc.setTextColor(15, 23, 42); // slate-900
      doc.setFont("helvetica", "bold");
      doc.setFontSize(10);
      doc.text("IDENTIFICAÇÃO DA AULA", 15, 45);
      
      doc.setDrawColor(226, 232, 240); // slate-200
      doc.setLineWidth(0.5);
      doc.line(15, 48, 195, 48);

      // Grid Info block (dynamic Y coordinates)
      doc.setFontSize(8.5);
      
      let currentY = 54;

      doc.setFont("helvetica", "bold");
      doc.text("Curso / Disciplina:", 15, currentY);
      doc.setFont("helvetica", "normal");
      const nameLines = doc.splitTextToSize(course.name, 70);
      doc.text(nameLines, 45, currentY);

      doc.setFont("helvetica", "bold");
      doc.text("Professor(a):", 120, currentY);
      doc.setFont("helvetica", "normal");
      const profLines = doc.splitTextToSize(course.teacher || "—", 60);
      doc.text(profLines, 145, currentY);

      let row1H = Math.max(nameLines.length, profLines.length, 1) * 4.5;
      currentY += Math.max(6, row1H);

      doc.setFont("helvetica", "bold");
      doc.text("Horário / Cronograma:", 15, currentY);
      doc.setFont("helvetica", "normal");
      const scheduleLines = doc.splitTextToSize(course.schedule || "—", 70);
      doc.text(scheduleLines, 45, currentY);

      doc.setFont("helvetica", "bold");
      doc.text("Data de Aplicação:", 120, currentY);
      doc.setFont("helvetica", "bold");
      doc.setTextColor(37, 99, 235); // blue
      const formattedDate = dateString 
        ? new Date(dateString + "T00:00:00").toLocaleDateString("pt-BR") 
        : "____ / ____ / ________";
      doc.text(formattedDate, 145, currentY);
      doc.setTextColor(15, 23, 42);

      let row2H = Math.max(scheduleLines.length, 1) * 4.5;
      currentY += Math.max(6, row2H);

      doc.setFont("helvetica", "bold");
      doc.text("Conteúdo Ministrado:", 15, currentY);
      doc.setFont("helvetica", "normal");
      if (classTopic) {
        const topicLines = doc.splitTextToSize(classTopic, 150);
        doc.text(topicLines, 45, currentY);
        currentY += Math.max(8, topicLines.length * 5);
      } else {
        doc.text("........................................................................................................................................................................", 45, currentY);
        currentY += 8;
      }

      // Table of students for signatures
      const tableHeaders = ["Nº", "Nº Matrícula", "Nome Completo do Aluno", "Assinatura / Rubrica do Aluno"];
      const tableRows = courseStudents.map((s, idx) => [
        String(idx + 1),
        s.registrationNumber || "—",
        s.name,
        "................................................................................................................."
      ]);

      autoTable(doc, {
        startY: currentY,
        head: [tableHeaders],
        body: tableRows,
        theme: "grid",
        headStyles: {
          fillColor: [37, 99, 235], // blue-500
          textColor: [255, 255, 255],
          fontSize: 8.5,
          fontStyle: "bold",
          halign: "center"
        },
        styles: {
          fontSize: 8.5,
          cellPadding: 3.5, // taller padding for signatures
          textColor: [51, 65, 85]
        },
        columnStyles: {
          0: { cellWidth: 10, halign: "center", fontStyle: "bold" },
          1: { cellWidth: 28, halign: "center" },
          2: { cellWidth: 62, fontStyle: "bold" },
          3: { cellWidth: 80, textColor: [148, 163, 184] } // gray dots
        }
      });

      // Footer: signature line for teacher
      const finalY = (doc as any).lastAutoTable?.finalY || 150;
      const needNewPage = (finalY + 45) > 280;

      let sigY = finalY + 18;
      if (needNewPage) {
        doc.addPage();
        sigY = 40;
      }

      doc.setDrawColor(148, 163, 184);
      doc.setLineWidth(0.5);
      doc.line(60, sigY, 150, sigY);
      doc.setFont("helvetica", "normal");
      doc.setFontSize(9);
      doc.setTextColor(71, 85, 105);
      doc.text("Assinatura do(a) Professor(a)", 105, sigY + 5, { align: "center" });

      // Sponsors/Patrocinadores section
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
        let spY = sigY + 15;
        if (spY > 245) {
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

      doc.save(`lista_assinatura_diaria_${course.name.toLowerCase().replace(/\s+/g, "_")}.pdf`);
    } catch (e) {
      console.error(e);
      alert("Houve um erro ao gerar o PDF da lista de assinatura.");
    }
  };

  const handleExportGridSignablePDF = (course: Course, colCount: number, orientation: "portrait" | "landscape") => {
    try {
      const courseStudents = students
        .filter(s => s.courseIds.includes(course.id))
        .sort((a, b) => a.name.localeCompare(b.name, "pt-BR", { sensitivity: "base" }));

      if (courseStudents.length === 0) {
        alert("Não há alunos matriculados neste curso para gerar a lista de presença.");
        return;
      }

      const doc = new jsPDF({
        orientation: orientation,
        unit: "mm",
        format: "a4"
      });

      const pageWidth = orientation === "landscape" ? 297 : 210;

      // Header Banner
      doc.setFillColor(15, 23, 42); // slate-900
      doc.rect(0, 0, pageWidth, 30, "F");
      
      doc.setFillColor(37, 99, 235); // blue accent
      doc.rect(0, 30, pageWidth, 1.5, "F");

      doc.setTextColor(255, 255, 255);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(14);
      doc.text("GRADE DE ASSINATURAS MULTIFREQUÊNCIA", 15, 12);

      doc.setFont("helvetica", "normal");
      doc.setFontSize(8);
      doc.text("FOLHA COLETIVA DE ASSINATURAS — REUTILIZÁVEL PARA VÁRIAS AULAS", 15, 18);
      doc.text(`Emitido em: ${new Date().toLocaleDateString("pt-BR")} às ${new Date().toLocaleTimeString("pt-BR")}`, 15, 23);

      // Add Course Logo if exists
      if (course.logo) {
        try {
          doc.setFillColor(255, 255, 255);
          doc.roundedRect(pageWidth - 39, 3, 24, 24, 3, 3, "F");
          doc.addImage(course.logo, "PNG", pageWidth - 37, 5, 20, 20);
        } catch (logoErr) {
          console.error("Failed to add course logo to grid presence PDF:", logoErr);
        }
      }

      // Course Details
      doc.setTextColor(15, 23, 42); // slate-900
      doc.setFont("helvetica", "bold");
      doc.setFontSize(9.5);
      doc.text("DADOS DO CURSO", 15, 42);
      
      doc.setDrawColor(226, 232, 240); // slate-200
      doc.setLineWidth(0.5);
      doc.line(15, 45, pageWidth - 15, 45);

      doc.setFontSize(8);
      doc.text("Curso / Turma:", 15, 50);
      doc.setFont("helvetica", "normal");
      doc.text(course.name, 38, 50);

      doc.setFont("helvetica", "bold");
      doc.text("Professor(a):", orientation === "landscape" ? 110 : 100, 50);
      doc.setFont("helvetica", "normal");
      doc.text(course.teacher || "—", orientation === "landscape" ? 130 : 120, 50);

      doc.setFont("helvetica", "bold");
      doc.text("Horário:", orientation === "landscape" ? 200 : 155, 50);
      doc.setFont("helvetica", "normal");
      doc.text(course.schedule || "—", orientation === "landscape" ? 215 : 170, 50);

      doc.setDrawColor(203, 213, 225); // slate-300
      doc.line(15, 53, pageWidth - 15, 53);

      // Generate dynamic columns for signatures
      const displayColumns = Array.from({ length: colCount }, (_, i) => `Data: ___/___`);
      const tableHeaders = ["Nº", "Matrícula", "Nome Completo do Aluno", ...displayColumns];

      const tableRows = courseStudents.map((s, idx) => [
        String(idx + 1),
        s.registrationNumber || "—",
        s.name,
        ...Array.from({ length: colCount }, () => "..........................")
      ]);

      // Calculate column widths
      // Available width is (pageWidth - 30) mm
      // Let's reserve:
      // Nº: 8mm
      // Matrícula: 20mm
      // Nome Completo: 55mm (portrait) or 75mm (landscape)
      const reservedWidth = 8 + 20 + (orientation === "landscape" ? 75 : 55);
      const remainingWidth = (pageWidth - 30) - reservedWidth;
      const dateColWidth = remainingWidth / colCount;

      const dynamicColStyles: Record<number, any> = {};
      for (let d = 3; d < 3 + colCount; d++) {
        dynamicColStyles[d] = { cellWidth: dateColWidth, halign: "center", fontSize: 6.5 };
      }

      autoTable(doc, {
        startY: 57,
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
          cellPadding: 2.5, // medium vertical space
          textColor: [51, 65, 85]
        },
        columnStyles: {
          0: { cellWidth: 8, halign: "center", fontStyle: "bold" },
          1: { cellWidth: 20, halign: "center" },
          2: { cellWidth: orientation === "landscape" ? 75 : 55, fontStyle: "bold" },
          ...dynamicColStyles
        }
      });

      // Signatures
      const finalY = (doc as any).lastAutoTable?.finalY || 150;
      const needNewPage = (finalY + 45) > (orientation === "landscape" ? 195 : 280);

      const signY = needNewPage ? 40 : finalY + 15;
      if (needNewPage) {
        doc.addPage();
      }

      doc.setDrawColor(148, 163, 184);
      doc.setLineWidth(0.5);
      
      const lineLeft1 = pageWidth / 2 - 65;
      const lineLeft2 = pageWidth / 2 + 15;
      
      doc.line(lineLeft1, signY, lineLeft1 + 50, signY);
      doc.line(lineLeft2, signY, lineLeft2 + 50, signY);

      doc.setFont("helvetica", "normal");
      doc.setFontSize(8);
      doc.setTextColor(71, 85, 105);
      doc.text("Assinatura do(a) Professor(a)", lineLeft1 + 25, signY + 4, { align: "center" });
      doc.text("Visto da Coordenação", lineLeft2 + 25, signY + 4, { align: "center" });

      doc.setFontSize(6.5);
      doc.text("Instruções: Cada aluno deve assinar ou rubricar no campo correspondente à data da aula ministrada.", 15, signY + 10);

      // Sponsors/Patrocinadores section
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
        let spY = signY + 16;
        const limitY = orientation === "landscape" ? 190 : 275;
        if (spY > limitY - 20) {
          doc.addPage();
          spY = 25;
        }

        doc.setDrawColor(226, 232, 240); // slate-200
        doc.setLineWidth(0.5);
        doc.line(15, spY, pageWidth - 15, spY);

        doc.setFont("helvetica", "bold");
        doc.setFontSize(8);
        doc.setTextColor(100, 116, 139); // slate-500
        doc.text("PATROCINADORES E APOIADORES:", 15, spY + 5);

        let currentX = 15;
        const availW = pageWidth - 30;
        const colWidth = Math.min(60, availW / sponsorsList.length);
        
        sponsorsList.forEach((sp, i) => {
          const spX = currentX + (i * colWidth);
          doc.setFillColor(248, 250, 252); // slate-50
          doc.roundedRect(spX, spY + 8, Math.min(55, colWidth - 3), 16, 1.5, 1.5, "F");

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
          const textMaxW = sp.logo ? Math.min(36, colWidth - 20) : Math.min(47, colWidth - 8);
          
          doc.text(sp.name || "Apoiador Oficial", textX, textY, { maxWidth: textMaxW });
        });
      }

      doc.save(`grade_assinatura_multi_${course.name.toLowerCase().replace(/\s+/g, "_")}.pdf`);
    } catch (e) {
      console.error(e);
      alert("Houve um erro ao gerar o PDF da grade de assinaturas.");
    }
  };

  const handleBackToList = () => {
    setSelectedCourseId(null);
    onClearParam();
  };

  // Details View
  if (activeCourse) {
    // Calculate attendance statistics specifically for this course
    let totalRecords = 0;
    let presents = 0;
    let justified = 0;

    courseSessions.forEach(s => {
      s.records.forEach(r => {
        totalRecords++;
        if (r.status === "P") presents++;
        else if (r.status === "J") justified++;
      });
    });

    const attendanceRate = totalRecords > 0 
      ? Math.round(((presents + justified) / totalRecords) * 100) 
      : 100;

    return (
      <div className="space-y-6">
        {/* Detail Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <button
            onClick={handleBackToList}
            className="flex items-center gap-1.5 text-slate-500 hover:text-slate-800 text-sm font-medium transition-colors"
          >
            <ArrowLeft className="w-4 h-4" /> Voltar para os Cursos
          </button>
          
          <div className="flex flex-wrap gap-2 w-full sm:w-auto">
            <button
              onClick={() => setIsSignableModalOpen(true)}
              className="flex items-center justify-center gap-1.5 px-3 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-800 border border-blue-100 rounded-lg text-xs font-bold transition-all shadow-3xs w-full sm:w-auto"
              title="Exportar Lista de Assinaturas para Impressão"
            >
              <Printer className="w-3.5 h-3.5 text-blue-600" /> Lista de Assinatura (PDF)
            </button>
            <button
              onClick={() => handleExportCourseDetailPDF(activeCourse)}
              className="flex items-center justify-center gap-1.5 px-3 py-1.5 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 rounded-lg text-xs font-semibold transition-colors shadow-3xs w-full sm:w-auto"
            >
              <Download className="w-3.5 h-3.5 text-blue-600" /> Exportar Ficha (PDF)
            </button>
            <button
              onClick={() => handleOpenEdit(activeCourse)}
              className="flex items-center justify-center gap-1.5 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-semibold transition-colors w-full sm:w-auto"
            >
              <Edit2 className="w-3.5 h-3.5" /> Editar Curso
            </button>
            <button
              onClick={() => handleDelete(activeCourse.id)}
              className="flex items-center justify-center gap-1.5 px-3 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-600 rounded-lg text-xs font-semibold transition-colors w-full sm:w-auto"
            >
              <Trash2 className="w-3.5 h-3.5" /> Excluir Curso
            </button>
          </div>
        </div>

        {/* Course Info Bento Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          
          {/* Info Card */}
          <div className="bg-white border border-slate-100 rounded-2xl p-6 shadow-xs lg:col-span-2 space-y-4">
            <div className="flex justify-between items-start">
              <div className="space-y-1">
                <span className="px-2.5 py-0.5 bg-blue-50 text-blue-700 text-xs font-bold uppercase rounded-full">
                  {activeCourse.category || "Geral"}
                </span>
                <h2 className="text-2xl font-bold font-display text-slate-900 mt-2">{activeCourse.name}</h2>
              </div>
            </div>

            <p className="text-sm text-slate-500 leading-relaxed">{activeCourse.description || "Nenhuma descrição informada para este curso."}</p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-slate-50">
              <div className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center shrink-0 mt-0.5">
                  <User className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Instrutor / Professor</p>
                  <p className="text-sm font-bold text-slate-800">{activeCourse.teacher}</p>
                  {courseTeacher ? (
                    <div className="mt-1 space-y-0.5 text-xs">
                      <p className="text-[10px] text-slate-500 font-semibold bg-blue-50 text-blue-800 px-1.5 py-0.5 rounded inline-block">
                        Matéria: {courseTeacher.subject}
                      </p>
                      <p className="text-[10px] text-slate-500 font-mono">E-mail: {courseTeacher.email}</p>
                      <p className="text-[10px] text-slate-500 font-mono">Telefone: {courseTeacher.phone}</p>
                    </div>
                  ) : (
                    <p className="text-[10px] text-slate-400 italic mt-0.5">Nenhum professor cadastrado associado</p>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-slate-50 flex items-center justify-center text-slate-600">
                  <Clock className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Dias e Horário</p>
                  <p className="text-sm font-semibold text-slate-700">{activeCourse.schedule || "Não definido"}</p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-slate-50 flex items-center justify-center text-slate-600">
                  <Calendar className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Data de Início</p>
                  <p className="text-sm font-semibold text-slate-700">
                    {activeCourse.startDate ? new Date(activeCourse.startDate + "T00:00:00").toLocaleDateString("pt-BR") : "Não definida"}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-slate-50 flex items-center justify-center text-slate-600">
                  <Calendar className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Data de Término</p>
                  <p className="text-sm font-semibold text-slate-700">
                    {activeCourse.endDate ? new Date(activeCourse.endDate + "T00:00:00").toLocaleDateString("pt-BR") : "Não definida"}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Core Attendance Statistics Gauge */}
          <div className="bg-white border border-slate-100 rounded-2xl p-6 shadow-xs flex flex-col justify-between">
            <h3 className="text-base font-bold text-slate-900 font-display">Status de Frequência</h3>
            
            <div className="py-6 flex flex-col items-center justify-center space-y-3">
              {/* Circular percentage */}
              <div className="relative w-28 h-28 flex items-center justify-center">
                <svg className="w-full h-full transform -rotate-90">
                  <circle
                    cx="56"
                    cy="56"
                    r="48"
                    className="stroke-slate-100 fill-none"
                    strokeWidth="8"
                  />
                  <circle
                    cx="56"
                    cy="56"
                    r="48"
                    className={`fill-none transition-all duration-1000 ${
                      attendanceRate >= 85 ? "stroke-blue-500" : attendanceRate >= 75 ? "stroke-amber-500" : "stroke-rose-500"
                    }`}
                    strokeWidth="8"
                    strokeDasharray={2 * Math.PI * 48}
                    strokeDashoffset={2 * Math.PI * 48 * (1 - attendanceRate / 100)}
                    strokeLinecap="round"
                  />
                </svg>
                <div className="absolute flex flex-col items-center">
                  <span className="text-2xl font-bold font-mono text-slate-900">{attendanceRate}%</span>
                  <span className="text-[10px] text-slate-400 font-bold uppercase">Média</span>
                </div>
              </div>
              <p className="text-xs text-slate-500 text-center font-medium">Aproveitamento total acumulado</p>
            </div>

            <div className="grid grid-cols-2 gap-2 text-center pt-4 border-t border-slate-100">
              <div>
                <p className="text-xs text-slate-400 font-semibold">Alunos Matriculados</p>
                <p className="text-lg font-bold text-slate-800 font-mono mt-0.5">{courseStudents.length}</p>
              </div>
              <div>
                <p className="text-xs text-slate-400 font-semibold">Aulas Ministradas</p>
                <p className="text-lg font-bold text-slate-800 font-mono mt-0.5">{courseSessions.length}</p>
              </div>
            </div>
          </div>

        </div>

        {/* Tab-like Lists: Students enrolled vs Classes launched */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          
          {/* Enrolled Students list */}
          <div className="bg-white border border-slate-100 rounded-2xl p-6 shadow-xs">
            <div className="flex justify-between items-center mb-4">
              <div>
                <h3 className="text-lg font-bold text-slate-900 font-display">Alunos Matriculados</h3>
                <p className="text-xs text-slate-400">Total de {courseStudents.length} alunos inscritos neste curso.</p>
              </div>
              <button
                onClick={handleOpenEnrollmentModal}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold transition-colors"
              >
                <Users className="w-3.5 h-3.5" /> Matricular Alunos
              </button>
            </div>

            <div className="divide-y divide-slate-50 max-h-[350px] overflow-y-auto pr-1">
              {courseStudents.map(student => {
                // Individual student attendance rate in this course
                const studentCourseSessions = courseSessions.filter(s => 
                  s.records.some(r => r.studentId === student.id)
                );
                let studentPresent = 0;
                let studentTotal = 0;
                let studentJustified = 0;

                studentCourseSessions.forEach(s => {
                  const r = s.records.find(rec => rec.studentId === student.id);
                  if (r) {
                    studentTotal++;
                    if (r.status === "P") studentPresent++;
                    else if (r.status === "J") studentJustified++;
                  }
                });

                const rate = studentTotal > 0 
                  ? Math.round(((studentPresent + studentJustified) / studentTotal) * 100) 
                  : 100;

                return (
                  <div key={student.id} className="py-3 flex items-center justify-between">
                    <div className="space-y-0.5 truncate">
                      <p className="text-sm font-semibold text-slate-800">{student.name}</p>
                      <p className="text-xs text-slate-400 font-mono">{student.registrationNumber}</p>
                    </div>
                    <div className="text-right shrink-0">
                      <span className={`inline-block px-2 py-0.5 rounded text-xs font-bold font-mono ${
                        rate >= 85 ? "bg-blue-50 text-blue-700" : rate >= 75 ? "bg-amber-50 text-amber-700" : "bg-rose-50 text-rose-700"
                      }`}>
                        {rate}%
                      </span>
                      <p className="text-[10px] text-slate-400 mt-0.5">
                        {studentTotal > 0 ? `${studentPresent + studentJustified}/${studentTotal} presenças` : "Sem aulas"}
                      </p>
                    </div>
                  </div>
                );
              })}

              {courseStudents.length === 0 && (
                <div className="text-center py-12 text-slate-400 text-sm">
                  <Users className="w-10 h-10 mx-auto text-slate-300 mb-2" />
                  <p className="font-semibold text-slate-600">Nenhum aluno matriculado</p>
                  <p className="text-xs text-slate-400 mt-1">Clique no botão acima para adicionar alunos.</p>
                </div>
              )}
            </div>
          </div>

          {/* Course Session History */}
          <div className="bg-white border border-slate-100 rounded-2xl p-6 shadow-xs">
            <div className="flex justify-between items-center mb-4">
              <div>
                <h3 className="text-lg font-bold text-slate-900 font-display">Histórico de Aulas</h3>
                <p className="text-xs text-slate-400">Pastas de presenças lançadas para este curso.</p>
              </div>
            </div>

            <div className="divide-y divide-slate-50 max-h-[350px] overflow-y-auto pr-1">
              {courseSessions.slice().sort((a, b) => b.date.localeCompare(a.date)).map(session => {
                const presents = session.records.filter(r => r.status === "P").length;
                const justified = session.records.filter(r => r.status === "J").length;
                const absents = session.records.filter(r => r.status === "F").length;
                const total = session.records.length;
                const rate = total > 0 ? Math.round(((presents + justified) / total) * 100) : 0;

                return (
                  <div key={session.id} className="py-3.5 flex items-center justify-between hover:bg-slate-50/40 rounded-lg px-2 -mx-2 transition-colors">
                    <div className="space-y-1 truncate pr-2">
                      <p className="text-sm font-semibold text-slate-800 truncate">{session.title}</p>
                      <p className="text-xs text-slate-400 font-medium">
                        {new Date(session.date + "T00:00:00").toLocaleDateString("pt-BR")}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-xs font-bold text-slate-800 font-mono">{rate}% freq.</p>
                      <div className="flex gap-1.5 text-[9px] font-bold mt-0.5">
                        <span className="text-blue-600">{presents}P</span>
                        <span className="text-amber-500">{justified}J</span>
                        <span className="text-rose-500">{absents}F</span>
                      </div>
                    </div>
                  </div>
                );
              })}

              {courseSessions.length === 0 && (
                <div className="text-center py-12 text-slate-400 text-sm">
                  <Calendar className="w-10 h-10 mx-auto text-slate-300 mb-2" />
                  <p className="font-semibold text-slate-600">Nenhuma aula lançada</p>
                  <p className="text-xs text-slate-400 mt-1">Acesse a aba 'Lançar Presença' para iniciar uma aula.</p>
                </div>
              )}
            </div>
          </div>

        </div>

        {/* Modal: Enroll Students */}
        {isEnrollingStudents && (
          <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4 z-50">
            <div className="bg-white rounded-2xl shadow-xl max-w-lg w-full max-h-[85vh] flex flex-col">
              <div className="p-6 border-b border-slate-100 flex justify-between items-center shrink-0">
                <div>
                  <h3 className="text-lg font-bold text-slate-900 font-display">Matricular Alunos</h3>
                  <p className="text-xs text-slate-400 mt-0.5">Selecione quais alunos fazem parte do curso: <span className="font-semibold text-slate-700">{activeCourse.name}</span></p>
                </div>
                <button onClick={() => setIsEnrollingStudents(false)} className="text-slate-400 hover:text-slate-600">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-6 overflow-y-auto space-y-4 flex-1">
                <div className="space-y-2">
                  {students.map(student => {
                    const isEnrolled = enrolledStudentIds.includes(student.id);
                    return (
                      <div
                        key={student.id}
                        onClick={() => toggleStudentSelection(student.id)}
                        className={`flex items-center justify-between p-3 border rounded-xl cursor-pointer transition-all duration-150 ${
                          isEnrolled 
                            ? "border-blue-500 bg-blue-50/20" 
                            : "border-slate-200 hover:bg-slate-50"
                        }`}
                      >
                        <div className="space-y-0.5">
                          <p className="text-sm font-semibold text-slate-800">{student.name}</p>
                          <p className="text-xs text-slate-400 font-mono">{student.registrationNumber} • {student.email}</p>
                        </div>
                        <div className={`w-5 h-5 rounded-md border flex items-center justify-center transition-colors ${
                          isEnrolled ? "bg-blue-600 border-blue-600 text-white" : "border-slate-300"
                        }`}>
                          {isEnrolled && <Check className="w-3.5 h-3.5" />}
                        </div>
                      </div>
                    );
                  })}

                  {students.length === 0 && (
                    <div className="text-center py-6 text-slate-400 text-sm">
                      Nenhum aluno cadastrado no sistema. Cadastre-os na aba 'Alunos' primeiro.
                    </div>
                  )}
                </div>
              </div>

              <div className="p-4 border-t border-slate-100 flex justify-end gap-2 shrink-0">
                <button
                  onClick={() => setIsEnrollingStudents(false)}
                  className="px-4 py-2 border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-xl text-xs font-semibold transition-colors"
                >
                  Cancelar
                </button>
                <button
                  onClick={handleSaveEnrollment}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold transition-colors"
                >
                  Salvar Matrículas
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Modal: Export Signable Attendance Sheet */}
        {isSignableModalOpen && activeCourse && (
          <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4 z-50">
            <div className="bg-white rounded-2xl shadow-xl max-w-lg w-full flex flex-col overflow-hidden max-h-[90vh]">
              <div className="p-6 border-b border-slate-100 flex justify-between items-center shrink-0">
                <div>
                  <h3 className="text-lg font-bold text-slate-900 font-display flex items-center gap-2">
                    <Printer className="w-5 h-5 text-blue-600" />
                    Lista de Frequência Assinável (PDF)
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">Configure o formato da folha de frequência impressa.</p>
                </div>
                <button onClick={() => setIsSignableModalOpen(false)} className="text-slate-400 hover:text-slate-600 transition-colors">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-6 overflow-y-auto space-y-5 flex-1">
                {/* Mode Selector tabs */}
                <div className="flex bg-slate-100 p-1 rounded-xl">
                  <button
                    type="button"
                    onClick={() => setSignableType("daily")}
                    className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all ${
                      signableType === "daily"
                        ? "bg-white text-slate-800 shadow-3xs"
                        : "text-slate-500 hover:text-slate-800"
                    }`}
                  >
                    Lista Diária (1 Aula)
                  </button>
                  <button
                    type="button"
                    onClick={() => setSignableType("grid")}
                    className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all ${
                      signableType === "grid"
                        ? "bg-white text-slate-800 shadow-3xs"
                        : "text-slate-500 hover:text-slate-800"
                    }`}
                  >
                    Grade Multifrequência
                  </button>
                </div>

                {/* Form fields based on selected mode */}
                {signableType === "daily" ? (
                  <div className="space-y-4">
                    <div className="p-3.5 bg-blue-50/35 border border-blue-100 rounded-xl">
                      <p className="text-xs text-blue-800 font-semibold leading-relaxed">
                        Este formato gera uma folha de frequência para um dia de aula específico, contendo cabeçalho de identificação e um amplo campo em branco para assinatura manuscrita de cada estudante.
                      </p>
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Data da Aula</label>
                      <input
                        type="date"
                        value={dailyDate}
                        onChange={(e) => setDailyDate(e.target.value)}
                        className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-blue-500"
                      />
                      <p className="text-[10px] text-slate-400">Deixe no padrão caso queira imprimir com a data atual ou preencher manualmente depois.</p>
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Conteúdo Letivo / Tema da Aula (Opcional)</label>
                      <input
                        type="text"
                        placeholder="Ex: Introdução ao CSS Grid, Equações de 2º Grau, etc."
                        value={dailyTopic}
                        onChange={(e) => setDailyTopic(e.target.value)}
                        className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-blue-500 placeholder:text-slate-300"
                      />
                      <p className="text-[10px] text-slate-400">Se deixado em branco, será gerada uma linha pontilhada para preenchimento manual.</p>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="p-3.5 bg-blue-50/35 border border-blue-100 rounded-xl">
                      <p className="text-xs text-blue-800 font-semibold leading-relaxed">
                        Este formato gera uma grade tabular contendo o nome dos estudantes com múltiplos campos de assinaturas (colunas de data em branco) para que você possa controlar várias aulas diferentes usando a mesma folha impressa.
                      </p>
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Quantidade de Aulas (Colunas de Assinatura)</label>
                      <select
                        value={gridColCount}
                        onChange={(e) => setGridColCount(Number(e.target.value))}
                        className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-blue-500 bg-white"
                      >
                        <option value={4}>4 Aulas (Ideal para 1 mês de 1 aula semanal)</option>
                        <option value={5}>5 Aulas (Recomendado para Retrato)</option>
                        <option value={6}>6 Aulas (Recomendado para Retrato)</option>
                        <option value={8}>8 Aulas (Recomendado para Paisagem)</option>
                        <option value={10}>10 Aulas (Ideal para Paisagem)</option>
                        <option value={12}>12 Aulas (Grade compacta - Paisagem)</option>
                      </select>
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Orientação da Página</label>
                      <div className="grid grid-cols-2 gap-3 pt-1">
                        <button
                          type="button"
                          onClick={() => setGridOrientation("portrait")}
                          className={`py-2 px-3 text-xs font-semibold border rounded-xl flex flex-col items-center gap-1 transition-all ${
                            gridOrientation === "portrait"
                              ? "border-blue-500 bg-blue-50/25 text-blue-800 font-bold"
                              : "border-slate-200 text-slate-600 hover:bg-slate-50"
                          }`}
                        >
                          <span className="text-[10px] uppercase font-bold tracking-wider">Vertical (Retrato)</span>
                          <span className="text-[9px] text-slate-400 font-normal">Melhor para até 5-6 colunas</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setGridOrientation("landscape")}
                          className={`py-2 px-3 text-xs font-semibold border rounded-xl flex flex-col items-center gap-1 transition-all ${
                            gridOrientation === "landscape"
                              ? "border-blue-500 bg-blue-50/25 text-blue-800 font-bold"
                              : "border-slate-200 text-slate-600 hover:bg-slate-50"
                          }`}
                        >
                          <span className="text-[10px] uppercase font-bold tracking-wider">Horizontal (Paisagem)</span>
                          <span className="text-[9px] text-slate-400 font-normal">Recomendado para 8 ou mais colunas</span>
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              <div className="p-4 border-t border-slate-100 flex justify-end gap-2 shrink-0 bg-slate-50">
                <button
                  type="button"
                  onClick={() => setIsSignableModalOpen(false)}
                  className="px-4 py-2 border border-slate-200 hover:bg-slate-100 text-slate-700 rounded-xl text-xs font-semibold transition-colors"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (signableType === "daily") {
                      handleExportDailySignablePDF(activeCourse, dailyDate, dailyTopic);
                    } else {
                      handleExportGridSignablePDF(activeCourse, gridColCount, gridOrientation);
                    }
                    setIsSignableModalOpen(false);
                  }}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition-colors flex items-center gap-1.5 shadow-sm"
                >
                  <Printer className="w-3.5 h-3.5" />
                  Gerar PDF para Impressão
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Modal Course Form (Edit) */}
        {(editingCourse || isAddingCourse) && (
          <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4 z-50">
            <div className="bg-white rounded-2xl shadow-xl max-w-lg w-full max-h-[90vh] flex flex-col">
              <div className="p-6 border-b border-slate-100 flex justify-between items-center shrink-0">
                <h3 className="text-lg font-bold text-slate-900 font-display">
                  {editingCourse ? "Editar Curso" : "Adicionar Novo Curso"}
                </h3>
                <button onClick={() => { setIsAddingCourse(false); setEditingCourse(null); }} className="text-slate-400 hover:text-slate-600">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleSubmitCourse} className="p-6 overflow-y-auto space-y-4 flex-1">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Nome do Curso *</label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={e => setName(e.target.value)}
                    placeholder="Ex: Desenvolvimento Web Frontend"
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Descrição</label>
                  <textarea
                    value={description}
                    onChange={e => setDescription(e.target.value)}
                    placeholder="Ex: Neste curso aprenderemos a construir layouts usando CSS moderno, Flexbox e React."
                    rows={3}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Professor Responsável *</label>
                    <select
                      required
                      value={teachers.some(t => t.name === teacher) ? teacher : teacher ? "Outro" : ""}
                      onChange={e => {
                        if (e.target.value === "Outro") {
                          setTeacher("");
                        } else {
                          setTeacher(e.target.value);
                        }
                      }}
                      className="w-full px-3 py-2 border border-slate-200 bg-white rounded-xl text-sm focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 font-medium text-slate-700"
                    >
                      <option value="">Selecione um Professor...</option>
                      {teachers.map(t => (
                        <option key={t.id} value={t.name}>
                          {t.name} ({t.subject})
                        </option>
                      ))}
                      <option value="Outro">Outro / Digitar Nome...</option>
                    </select>

                    {/* Fallback free-form text input if no matching teacher is registered or chosen */}
                    {(!teachers.some(t => t.name === teacher) || teacher === "") && (
                      <input
                        type="text"
                        required
                        value={teacher}
                        onChange={e => setTeacher(e.target.value)}
                        placeholder="Nome do professor responsável"
                        className="w-full mt-2 px-3 py-2 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                      />
                    )}
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Categoria / Área</label>
                    <input
                      type="text"
                      value={category}
                      onChange={e => setCategory(e.target.value)}
                      placeholder="Ex: Tecnologia, Design, Idiomas"
                      className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Dias e Horário</label>
                  <input
                    type="text"
                    value={schedule}
                    onChange={e => setSchedule(e.target.value)}
                    placeholder="Ex: Segundas e Quartas, 19:00 - 22:00"
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Data de Início</label>
                    <input
                      type="date"
                      value={startDate}
                      onChange={e => setStartDate(e.target.value)}
                      className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-blue-500"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Data de Término</label>
                    <input
                      type="date"
                      value={endDate}
                      onChange={e => setEndDate(e.target.value)}
                      className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-blue-500"
                    />
                  </div>
                </div>

                {/* Course Logo Field */}
                <div className="border-t border-slate-100 pt-4 mt-4 space-y-3">
                  <h4 className="text-sm font-bold text-slate-800 font-display">Identidade & Logomarca do Curso</h4>
                  <div className="flex flex-col sm:flex-row items-center gap-4 p-4 border border-slate-100 rounded-xl bg-slate-50/50">
                    <div className="w-16 h-16 border border-dashed border-slate-200 bg-white rounded-xl flex items-center justify-center overflow-hidden shrink-0 relative group">
                      {logo ? (
                        <>
                          <img src={logo} alt="Logo do Curso" className="w-full h-full object-contain p-1" />
                          <button
                            type="button"
                            onClick={() => setLogo("")}
                            className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 flex items-center justify-center text-[10px] text-white font-bold transition-opacity"
                          >
                            Remover
                          </button>
                        </>
                      ) : (
                        <span className="text-[10px] text-slate-400 font-medium text-center px-1">Sem Logo</span>
                      )}
                    </div>
                    <div className="flex-1 space-y-1">
                      <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider">Logotipo Oficial do Curso</label>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={e => handleFileChange(e, setLogo)}
                        className="text-xs text-slate-500 file:mr-2 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-bold file:bg-slate-100 file:text-slate-700 hover:file:bg-slate-200"
                      />
                      <p className="text-[10px] text-slate-400">Insira uma imagem de até 2MB.</p>
                    </div>
                  </div>
                </div>

                {/* Course Sponsors Fields */}
                <div className="border-t border-slate-100 pt-4 mt-4 space-y-3">
                  <div className="flex justify-between items-center">
                    <h4 className="text-sm font-bold text-slate-800 font-display">Patrocinadores / Apoiadores (Até 3)</h4>
                    <p className="text-[10px] text-slate-400">Exibidos nos relatórios</p>
                  </div>
                  
                  <div className="grid grid-cols-1 gap-3">
                    {/* Sponsor 1 */}
                    <div className="p-3 border border-slate-100 rounded-xl bg-slate-50/50 space-y-2">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Patrocinador 1</span>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                        <div className="sm:col-span-2 space-y-1">
                          <label className="text-[9px] font-bold text-slate-500 uppercase">Nome / Razão Social</label>
                          <input
                            type="text"
                            value={sponsor1Name}
                            onChange={e => setSponsor1Name(e.target.value)}
                            placeholder="Ex: Empresa de Alimentos S.A."
                            className="w-full px-2 py-1.5 border border-slate-200 rounded-lg text-xs focus:outline-none focus:border-blue-500"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="text-[9px] font-bold text-slate-500 uppercase">Logo</label>
                          <div className="flex items-center gap-1.5">
                            <div className="w-8 h-8 border border-slate-200 bg-white rounded-lg flex items-center justify-center shrink-0 overflow-hidden relative group">
                              {sponsor1Logo ? (
                                <>
                                  <img src={sponsor1Logo} alt="Sponsor 1" className="w-full h-full object-contain p-0.5" />
                                  <button
                                    type="button"
                                    onClick={() => setSponsor1Logo("")}
                                    className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 flex items-center justify-center text-[8px] text-white font-bold"
                                  >
                                    X
                                  </button>
                                </>
                              ) : (
                                <span className="text-[8px] text-slate-400">Logo</span>
                              )}
                            </div>
                            <input
                              type="file"
                              accept="image/*"
                              onChange={e => handleFileChange(e, setSponsor1Logo)}
                              className="text-[9px] text-slate-500 w-full file:mr-1 file:py-0.5 file:px-1.5 file:rounded file:border-0 file:text-[9px] file:bg-slate-100 file:text-slate-600"
                            />
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Sponsor 2 */}
                    <div className="p-3 border border-slate-100 rounded-xl bg-slate-50/50 space-y-2">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Patrocinador 2</span>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                        <div className="sm:col-span-2 space-y-1">
                          <label className="text-[9px] font-bold text-slate-500 uppercase">Nome / Razão Social</label>
                          <input
                            type="text"
                            value={sponsor2Name}
                            onChange={e => setSponsor2Name(e.target.value)}
                            placeholder="Ex: Fundação Cultural"
                            className="w-full px-2 py-1.5 border border-slate-200 rounded-lg text-xs focus:outline-none focus:border-blue-500"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="text-[9px] font-bold text-slate-500 uppercase">Logo</label>
                          <div className="flex items-center gap-1.5">
                            <div className="w-8 h-8 border border-slate-200 bg-white rounded-lg flex items-center justify-center shrink-0 overflow-hidden relative group">
                              {sponsor2Logo ? (
                                <>
                                  <img src={sponsor2Logo} alt="Sponsor 2" className="w-full h-full object-contain p-0.5" />
                                  <button
                                    type="button"
                                    onClick={() => setSponsor2Logo("")}
                                    className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 flex items-center justify-center text-[8px] text-white font-bold"
                                  >
                                    X
                                  </button>
                                </>
                              ) : (
                                <span className="text-[8px] text-slate-400">Logo</span>
                              )}
                            </div>
                            <input
                              type="file"
                              accept="image/*"
                              onChange={e => handleFileChange(e, setSponsor2Logo)}
                              className="text-[9px] text-slate-500 w-full file:mr-1 file:py-0.5 file:px-1.5 file:rounded file:border-0 file:text-[9px] file:bg-slate-100 file:text-slate-600"
                            />
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Sponsor 3 */}
                    <div className="p-3 border border-slate-100 rounded-xl bg-slate-50/50 space-y-2">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Patrocinador 3</span>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                        <div className="sm:col-span-2 space-y-1">
                          <label className="text-[9px] font-bold text-slate-500 uppercase">Nome / Razão Social</label>
                          <input
                            type="text"
                            value={sponsor3Name}
                            onChange={e => setSponsor3Name(e.target.value)}
                            placeholder="Ex: Prefeitura Municipal"
                            className="w-full px-2 py-1.5 border border-slate-200 rounded-lg text-xs focus:outline-none focus:border-blue-500"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="text-[9px] font-bold text-slate-500 uppercase">Logo</label>
                          <div className="flex items-center gap-1.5">
                            <div className="w-8 h-8 border border-slate-200 bg-white rounded-lg flex items-center justify-center shrink-0 overflow-hidden relative group">
                              {sponsor3Logo ? (
                                <>
                                  <img src={sponsor3Logo} alt="Sponsor 3" className="w-full h-full object-contain p-0.5" />
                                  <button
                                    type="button"
                                    onClick={() => setSponsor3Logo("")}
                                    className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 flex items-center justify-center text-[8px] text-white font-bold"
                                  >
                                    X
                                  </button>
                                </>
                              ) : (
                                <span className="text-[8px] text-slate-400">Logo</span>
                              )}
                            </div>
                            <input
                              type="file"
                              accept="image/*"
                              onChange={e => handleFileChange(e, setSponsor3Logo)}
                              className="text-[9px] text-slate-500 w-full file:mr-1 file:py-0.5 file:px-1.5 file:rounded file:border-0 file:text-[9px] file:bg-slate-100 file:text-slate-600"
                            />
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="p-4 border-t border-slate-100 flex justify-end gap-2 pt-4 shrink-0">
                  <button
                    type="button"
                    onClick={() => { setIsAddingCourse(false); setEditingCourse(null); }}
                    className="px-4 py-2 border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-xl text-xs font-semibold transition-colors"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold transition-colors"
                  >
                    Salvar Curso
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

      </div>
    );
  }

  // List View
  return (
    <div className="space-y-6">
      {/* Header and Add button */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold font-display tracking-tight text-slate-900">
            Cursos Cadastrados
          </h2>
          <p className="text-slate-500 text-xs mt-0.5">
            Cadastre, edite e gerencie disciplinas e visualize detalhes de turmas.
          </p>
        </div>
        <div className="flex flex-col sm:flex-row gap-2 shrink-0 w-full sm:w-auto">
          <button
            onClick={handleExportCoursesPDF}
            className="flex items-center justify-center gap-1.5 px-3.5 py-2 bg-white hover:bg-slate-50 text-slate-700 rounded-xl text-xs font-semibold transition-all duration-150 border border-slate-200 shadow-3xs w-full sm:w-auto"
            title="Exportar Relatório Geral de Cursos em PDF"
          >
            <Download className="w-4 h-4 text-blue-600" /> Exportar PDF Geral
          </button>
          <button
            onClick={handleOpenAdd}
            className="flex items-center justify-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl shadow-sm text-xs font-semibold transition-colors w-full sm:w-auto"
          >
            <Plus className="w-4 h-4" />
            Novo Curso
          </button>
        </div>
      </div>

      {/* Filters bar */}
      <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between bg-white border border-slate-100 rounded-2xl p-4 shadow-2xs">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder="Buscar por nome do curso ou professor..."
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-4 py-2 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
          />
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs text-slate-400 font-semibold uppercase">Área:</span>
          <div className="flex flex-wrap gap-1">
            {categories.map(cat => (
              <button
                key={cat}
                onClick={() => setCategoryFilter(cat)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  categoryFilter === cat 
                    ? "bg-blue-50 text-blue-700 border border-blue-200" 
                    : "bg-slate-50 text-slate-600 hover:bg-slate-100 border border-transparent"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Course Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {filteredCourses.map(course => {
          const courseEnrolledCount = students.filter(s => s.courseIds.includes(course.id)).length;
          const courseSessionCount = sessions.filter(s => s.courseId === course.id).length;

          return (
            <div
              key={course.id}
              className="bg-white border border-slate-100 hover:border-slate-200 rounded-2xl p-6 shadow-2xs flex flex-col justify-between transition-all duration-200 hover:shadow-xs group"
            >
              <div className="space-y-4">
                <div className="flex justify-between items-start">
                  <span className="px-2 py-0.5 bg-slate-50 border border-slate-100 text-slate-500 text-[10px] font-bold uppercase rounded-md">
                    {course.category || "Geral"}
                  </span>
                  <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity duration-150">
                    <button
                      onClick={(e) => { e.stopPropagation(); handleOpenEdit(course); }}
                      className="p-1 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-50"
                      title="Editar"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={(e) => { e.stopPropagation(); handleDelete(course.id); }}
                      className="p-1 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50"
                      title="Excluir"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div>
                  <h3 className="text-lg font-bold text-slate-900 group-hover:text-blue-700 transition-colors">
                    {course.name}
                  </h3>
                  <p className="text-xs text-slate-400 mt-1 line-clamp-2">
                    {course.description || "Nenhuma descrição fornecida."}
                  </p>
                </div>

                <div className="space-y-2 text-xs text-slate-600 pt-3 border-t border-slate-50">
                  <div className="flex items-center gap-2">
                    <User className="w-3.5 h-3.5 text-slate-400" />
                    <span className="font-semibold">{course.teacher}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Clock className="w-3.5 h-3.5 text-slate-400" />
                    <span>{course.schedule || "Horário flexível"}</span>
                  </div>
                </div>
              </div>

              <div className="mt-6 pt-4 border-t border-slate-50 flex items-center justify-between">
                <div className="flex gap-4 text-xs font-semibold text-slate-500">
                  <span className="flex items-center gap-1">
                    <Users className="w-3.5 h-3.5 text-slate-400" /> {courseEnrolledCount} {courseEnrolledCount === 1 ? 'aluno' : 'alunos'}
                  </span>
                  <span className="flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5 text-slate-400" /> {courseSessionCount} {courseSessionCount === 1 ? 'aula' : 'aulas'}
                  </span>
                </div>

                <button
                  onClick={() => setSelectedCourseId(course.id)}
                  className="px-3 py-1.5 bg-slate-50 hover:bg-blue-50 text-slate-700 hover:text-blue-700 border border-slate-100 hover:border-blue-200 rounded-lg text-xs font-bold transition-all duration-150"
                >
                  Ver Curso
                </button>
              </div>
            </div>
          );
        })}

        {filteredCourses.length === 0 && (
          <div className="col-span-full bg-white border border-slate-100 rounded-2xl py-16 text-center text-slate-400">
            <BookOpen className="w-12 h-12 mx-auto text-slate-300 mb-3" />
            <p className="font-bold text-slate-600 text-sm">Nenhum curso encontrado</p>
            <p className="text-xs text-slate-400 mt-1">Experimente mudar o filtro de busca ou adicione um novo curso.</p>
          </div>
        )}
      </div>

      {/* Modal Course Form (Add & Edit from List View) */}
      {(isAddingCourse || editingCourse) && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl shadow-xl max-w-lg w-full max-h-[90vh] flex flex-col">
            <div className="p-6 border-b border-slate-100 flex justify-between items-center shrink-0">
              <h3 className="text-lg font-bold text-slate-900 font-display">
                {editingCourse ? "Editar Curso" : "Adicionar Novo Curso"}
              </h3>
              <button onClick={() => { setIsAddingCourse(false); setEditingCourse(null); }} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitCourse} className="p-6 overflow-y-auto space-y-4 flex-1">
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Nome do Curso *</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={e => setName(e.target.value)}
                  placeholder="Ex: Desenvolvimento Web Frontend"
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Descrição</label>
                <textarea
                  value={description}
                  onChange={e => setDescription(e.target.value)}
                  placeholder="Ex: Neste curso aprenderemos a construir layouts usando CSS moderno, Flexbox e React."
                  rows={3}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Professor Responsável *</label>
                  <input
                    type="text"
                    required
                    value={teacher}
                    onChange={e => setTeacher(e.target.value)}
                    placeholder="Ex: Prof. André Souza"
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Categoria / Área</label>
                  <input
                    type="text"
                    value={category}
                    onChange={e => setCategory(e.target.value)}
                    placeholder="Ex: Tecnologia, Design, Idiomas"
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Dias e Horário</label>
                <input
                  type="text"
                  value={schedule}
                  onChange={e => setSchedule(e.target.value)}
                  placeholder="Ex: Segundas e Quartas, 19:00 - 22:00"
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Data de Início</label>
                  <input
                    type="date"
                    value={startDate}
                    onChange={e => setStartDate(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Data de Término</label>
                  <input
                    type="date"
                    value={endDate}
                    onChange={e => setEndDate(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              {/* Course Logo Field */}
              <div className="border-t border-slate-100 pt-4 mt-4 space-y-3">
                <h4 className="text-sm font-bold text-slate-800 font-display">Identidade & Logomarca do Curso</h4>
                <div className="flex flex-col sm:flex-row items-center gap-4 p-4 border border-slate-100 rounded-xl bg-slate-50/50">
                  <div className="w-16 h-16 border border-dashed border-slate-200 bg-white rounded-xl flex items-center justify-center overflow-hidden shrink-0 relative group">
                    {logo ? (
                      <>
                        <img src={logo} alt="Logo do Curso" className="w-full h-full object-contain p-1" />
                        <button
                          type="button"
                          onClick={() => setLogo("")}
                          className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 flex items-center justify-center text-[10px] text-white font-bold transition-opacity"
                        >
                          Remover
                        </button>
                      </>
                    ) : (
                      <span className="text-[10px] text-slate-400 font-medium text-center px-1">Sem Logo</span>
                    )}
                  </div>
                  <div className="flex-1 space-y-1">
                    <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider">Logotipo Oficial do Curso</label>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={e => handleFileChange(e, setLogo)}
                      className="text-xs text-slate-500 file:mr-2 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-bold file:bg-slate-100 file:text-slate-700 hover:file:bg-slate-200"
                    />
                    <p className="text-[10px] text-slate-400">Insira uma imagem de até 2MB.</p>
                  </div>
                </div>
              </div>

              {/* Course Sponsors Fields */}
              <div className="border-t border-slate-100 pt-4 mt-4 space-y-3">
                <div className="flex justify-between items-center">
                  <h4 className="text-sm font-bold text-slate-800 font-display">Patrocinadores / Apoiadores (Até 3)</h4>
                  <p className="text-[10px] text-slate-400">Exibidos nos relatórios</p>
                </div>

                <div className="grid grid-cols-1 gap-3">
                  {/* Sponsor 1 */}
                  <div className="p-3 border border-slate-100 rounded-xl bg-slate-50/50 space-y-2">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Patrocinador 1</span>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      <div className="sm:col-span-2 space-y-1">
                        <label className="text-[9px] font-bold text-slate-500 uppercase">Nome / Razão Social</label>
                        <input
                          type="text"
                          value={sponsor1Name}
                          onChange={e => setSponsor1Name(e.target.value)}
                          placeholder="Ex: Empresa de Alimentos S.A."
                          className="w-full px-2 py-1.5 border border-slate-200 rounded-lg text-xs focus:outline-none focus:border-blue-500"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[9px] font-bold text-slate-500 uppercase">Logo</label>
                        <div className="flex items-center gap-1.5">
                          <div className="w-8 h-8 border border-slate-200 bg-white rounded-lg flex items-center justify-center shrink-0 overflow-hidden relative group">
                            {sponsor1Logo ? (
                              <>
                                <img src={sponsor1Logo} alt="Sponsor 1" className="w-full h-full object-contain p-0.5" />
                                <button
                                  type="button"
                                  onClick={() => setSponsor1Logo("")}
                                  className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 flex items-center justify-center text-[8px] text-white font-bold"
                                  title="Remover"
                                >
                                  X
                                </button>
                              </>
                            ) : (
                              <span className="text-[8px] text-slate-400">Logo</span>
                            )}
                          </div>
                          <input
                            type="file"
                            accept="image/*"
                            onChange={e => handleFileChange(e, setSponsor1Logo)}
                            className="text-[9px] text-slate-500 w-full file:mr-1 file:py-0.5 file:px-1.5 file:rounded file:border-0 file:text-[9px] file:bg-slate-100 file:text-slate-600"
                          />
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Sponsor 2 */}
                  <div className="p-3 border border-slate-100 rounded-xl bg-slate-50/50 space-y-2">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Patrocinador 2</span>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      <div className="sm:col-span-2 space-y-1">
                        <label className="text-[9px] font-bold text-slate-500 uppercase">Nome / Razão Social</label>
                        <input
                          type="text"
                          value={sponsor2Name}
                          onChange={e => setSponsor2Name(e.target.value)}
                          placeholder="Ex: Fundação Cultural"
                          className="w-full px-2 py-1.5 border border-slate-200 rounded-lg text-xs focus:outline-none focus:border-blue-500"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[9px] font-bold text-slate-500 uppercase">Logo</label>
                        <div className="flex items-center gap-1.5">
                          <div className="w-8 h-8 border border-slate-200 bg-white rounded-lg flex items-center justify-center shrink-0 overflow-hidden relative group">
                            {sponsor2Logo ? (
                              <>
                                <img src={sponsor2Logo} alt="Sponsor 2" className="w-full h-full object-contain p-0.5" />
                                <button
                                  type="button"
                                  onClick={() => setSponsor2Logo("")}
                                  className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 flex items-center justify-center text-[8px] text-white font-bold"
                                  title="Remover"
                                >
                                  X
                                </button>
                              </>
                            ) : (
                              <span className="text-[8px] text-slate-400">Logo</span>
                            )}
                          </div>
                          <input
                            type="file"
                            accept="image/*"
                            onChange={e => handleFileChange(e, setSponsor2Logo)}
                            className="text-[9px] text-slate-500 w-full file:mr-1 file:py-0.5 file:px-1.5 file:rounded file:border-0 file:text-[9px] file:bg-slate-100 file:text-slate-600"
                          />
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Sponsor 3 */}
                  <div className="p-3 border border-slate-100 rounded-xl bg-slate-50/50 space-y-2">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Patrocinador 3</span>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      <div className="sm:col-span-2 space-y-1">
                        <label className="text-[9px] font-bold text-slate-500 uppercase">Nome / Razão Social</label>
                        <input
                          type="text"
                          value={sponsor3Name}
                          onChange={e => setSponsor3Name(e.target.value)}
                          placeholder="Ex: Prefeitura Municipal"
                          className="w-full px-2 py-1.5 border border-slate-200 rounded-lg text-xs focus:outline-none focus:border-blue-500"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[9px] font-bold text-slate-500 uppercase">Logo</label>
                        <div className="flex items-center gap-1.5">
                          <div className="w-8 h-8 border border-slate-200 bg-white rounded-lg flex items-center justify-center shrink-0 overflow-hidden relative group">
                            {sponsor3Logo ? (
                              <>
                                <img src={sponsor3Logo} alt="Sponsor 3" className="w-full h-full object-contain p-0.5" />
                                <button
                                  type="button"
                                  onClick={() => setSponsor3Logo("")}
                                  className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 flex items-center justify-center text-[8px] text-white font-bold"
                                  title="Remover"
                                >
                                  X
                                </button>
                              </>
                            ) : (
                              <span className="text-[8px] text-slate-400">Logo</span>
                            )}
                          </div>
                          <input
                            type="file"
                            accept="image/*"
                            onChange={e => handleFileChange(e, setSponsor3Logo)}
                            className="text-[9px] text-slate-500 w-full file:mr-1 file:py-0.5 file:px-1.5 file:rounded file:border-0 file:text-[9px] file:bg-slate-100 file:text-slate-600"
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="p-4 border-t border-slate-100 flex justify-end gap-2 pt-4 shrink-0">
                <button
                  type="button"
                  onClick={() => { setIsAddingCourse(false); setEditingCourse(null); }}
                  className="px-4 py-2 border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-xl text-xs font-semibold transition-colors"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold transition-colors"
                >
                  {editingCourse ? "Salvar Curso" : "Adicionar Curso"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
