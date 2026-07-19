import React, { useState } from "react";
import { Teacher, Course, Institution } from "../types";
import { 
  Plus, 
  Search, 
  Mail, 
  Phone, 
  Award, 
  Edit3, 
  Trash2, 
  UserCheck, 
  UserX, 
  BookOpen, 
  ChevronRight,
  Info,
  X,
  Check,
  Download,
  Printer
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";

interface TeachersTabProps {
  teachers: Teacher[];
  courses: Course[];
  institution?: Institution;
  onAddTeacher: (teacherData: Omit<Teacher, "id">) => void;
  onEditTeacher: (edited: Teacher) => void;
  onDeleteTeacher: (teacherId: string) => void;
}

export default function TeachersTab({ teachers, courses, institution, onAddTeacher, onEditTeacher, onDeleteTeacher }: TeachersTabProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTeacher, setEditingTeacher] = useState<Teacher | null>(null);

  // Form states
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    subject: "",
    status: "Ativo" as "Ativo" | "Inativo"
  });

  // Open modal for add
  const handleOpenAdd = () => {
    setEditingTeacher(null);
    setFormData({
      name: "",
      email: "",
      phone: "",
      subject: "",
      status: "Ativo"
    });
    setIsModalOpen(true);
  };

  // Open modal for edit
  const handleOpenEdit = (teacher: Teacher) => {
    setEditingTeacher(teacher);
    setFormData({
      name: teacher.name,
      email: teacher.email,
      phone: teacher.phone,
      subject: teacher.subject,
      status: teacher.status
    });
    setIsModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim() || !formData.subject.trim()) {
      alert("Por favor, preencha o Nome e a Matéria/Especialidade.");
      return;
    }

    const payload = {
      name: formData.name.toUpperCase().trim(),
      subject: formData.subject.toUpperCase().trim(),
      email: formData.email.toUpperCase().trim(),
      phone: formData.phone.toUpperCase().trim(),
      status: formData.status.toUpperCase() as "Ativo" | "Inativo"
    };

    if (editingTeacher) {
      onEditTeacher({
        ...editingTeacher,
        ...payload
      });
    } else {
      onAddTeacher(payload);
    }
    setIsModalOpen(false);
  };

  const handleDelete = (teacherId: string, name: string) => {
    onDeleteTeacher(teacherId);
  };

  const handleExportTeachersPDF = () => {
    try {
      const doc = new jsPDF({
        orientation: "portrait",
        unit: "mm",
        format: "a4"
      });

      // Header block
      doc.setFillColor(37, 99, 235); // blue-500
      doc.rect(0, 0, 210, 30, "F");

      doc.setTextColor(255, 255, 255);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(16);
      doc.text("RELATÓRIO GERAL DO CORPO DOCENTE", 15, 12);

      doc.setFont("helvetica", "normal");
      doc.setFontSize(9);
      doc.text("DIÁRIO DE CLASSE — SISTEMA DE CONTROLE DE PRESENÇA E CURSOS", 15, 19);
      doc.text(`Data de Emissão: ${new Date().toLocaleDateString("pt-BR")}  |  Total de Professores: ${teachers.length}`, 15, 24);

      const tableHeaders = ["Nome do Professor", "Matéria / Especialidade", "E-mail", "Telefone", "Status"];
      const tableRows = teachers.map(teacher => [
        teacher.name,
        teacher.subject,
        teacher.email || "—",
        teacher.phone || "—",
        teacher.status
      ]);

      autoTable(doc, {
        startY: 36,
        head: [tableHeaders],
        body: tableRows,
        theme: "striped",
        headStyles: {
          fillColor: [37, 99, 235],
          textColor: [255, 255, 255],
          fontSize: 9,
          fontStyle: "bold"
        },
        styles: {
          fontSize: 9,
          cellPadding: 3,
          textColor: [51, 65, 85]
        },
        columnStyles: {
          0: { fontStyle: "bold" },
          1: { fontStyle: "bold" },
          4: { fontStyle: "bold" }
        }
      });

      doc.save(`relatorio_corpo_docente_${new Date().toISOString().split("T")[0]}.pdf`);
    } catch (e) {
      console.error("Erro ao exportar PDF:", e);
      alert("Houve um erro ao exportar o PDF do corpo docente.");
    }
  };

  const handleExportTeacherProfilePDF = (teacher: Teacher) => {
    try {
      const assignedCourses = courses.filter(c => 
        c.teacher === teacher.name || 
        (c.teacher || "").toLowerCase().includes(teacher.name.toLowerCase())
      );

      const doc = new jsPDF();

      // Top header banner
      doc.setFillColor(37, 99, 235); // blue-500
      doc.rect(0, 0, 210, 35, "F");
      
      doc.setTextColor(255, 255, 255);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(18);
      doc.text("FICHA INDIVIDUAL DO DOCENTE", 15, 15);
      
      doc.setFont("helvetica", "normal");
      doc.setFontSize(9);
      doc.text("SISTEMA DE GESTÃO ACADÊMICA — DIÁRIO DE CLASSE", 15, 22);
      doc.text(`Emitido em: ${new Date().toLocaleDateString("pt-BR")} às ${new Date().toLocaleTimeString("pt-BR")}`, 15, 28);

      // Add logo to header if it exists
      const headerLogo = institution?.logo;
      if (headerLogo) {
        try {
          doc.setFillColor(255, 255, 255);
          doc.roundedRect(165, 3, 30, 29, 3, 3, "F");
          doc.addImage(headerLogo, "PNG", 167, 5, 26, 25);
        } catch (logoErr) {
          console.error("Failed to add logo to Teacher profile header:", logoErr);
        }
      }

      // Section 1: Dados do Professor
      doc.setTextColor(15, 23, 42); // slate-900
      doc.setFont("helvetica", "bold");
      doc.setFontSize(11);
      doc.text("INFORMAÇÕES PESSOAIS E PROFISSIONAIS", 15, 48);
      
      doc.setDrawColor(226, 232, 240); // slate-200
      doc.setLineWidth(0.5);
      doc.line(15, 51, 195, 51);

      let currentY = 58;

      doc.setFont("helvetica", "bold");
      doc.setFontSize(10);
      doc.text("Nome do Docente:", 15, currentY);
      doc.setFont("helvetica", "normal");
      const nameLines = doc.splitTextToSize(teacher.name, 135);
      doc.text(nameLines, 55, currentY);
      currentY += Math.max(6, nameLines.length * 5);

      doc.setFont("helvetica", "bold");
      doc.text("Área / Especialidade:", 15, currentY);
      doc.setFont("helvetica", "normal");
      const subLines = doc.splitTextToSize(teacher.subject, 135);
      doc.text(subLines, 55, currentY);
      currentY += Math.max(6, subLines.length * 5);

      doc.setFont("helvetica", "bold");
      doc.text("E-mail de Contato:", 15, currentY);
      doc.setFont("helvetica", "normal");
      const emailLines = doc.splitTextToSize(teacher.email || "Não informado", 135);
      doc.text(emailLines, 55, currentY);
      currentY += Math.max(6, emailLines.length * 5);

      doc.setFont("helvetica", "bold");
      doc.text("Telefone / WhatsApp:", 15, currentY);
      doc.setFont("helvetica", "normal");
      const phoneLines = doc.splitTextToSize(teacher.phone || "Não informado", 135);
      doc.text(phoneLines, 55, currentY);
      currentY += Math.max(6, phoneLines.length * 5);

      doc.setFont("helvetica", "bold");
      doc.text("Status de Atividade:", 15, currentY);
      doc.setFont("helvetica", "bold");
      doc.setTextColor(teacher.status === "Ativo" ? 37 : 225, teacher.status === "Ativo" ? 99 : 29, teacher.status === "Ativo" ? 235 : 72);
      doc.text(teacher.status === "Ativo" ? "ATIVO / EM EXERCÍCIO" : "INATIVO", 55, currentY);
      doc.setTextColor(15, 23, 42);
      
      currentY += 8;

      // Section 2: Disciplinas Lecionadas
      doc.setFont("helvetica", "bold");
      doc.setFontSize(11);
      doc.text("MATÉRIAS / CURSOS SOB SUA RESPONSABILIDADE", 15, currentY);
      doc.line(15, currentY + 3, 195, currentY + 3);

      if (assignedCourses.length === 0) {
        doc.setFont("helvetica", "italic");
        doc.setFontSize(9.5);
        doc.text("Nenhum curso associado a este professor no momento.", 15, currentY + 10);
      } else {
        const courseHeaders = ["Nome do Curso", "Categoria / Segmento", "Dias e Horário", "Período"];
        const courseRows = assignedCourses.map(c => [
          c.name,
          c.category || "Geral",
          c.schedule || "Não informado",
          c.startDate && c.endDate 
            ? `${new Date(c.startDate + "T00:00:00").toLocaleDateString("pt-BR")} - ${new Date(c.endDate + "T00:00:00").toLocaleDateString("pt-BR")}`
            : "Contínuo"
        ]);

        autoTable(doc, {
          startY: currentY + 6,
          head: [courseHeaders],
          body: courseRows,
          theme: "striped",
          headStyles: {
            fillColor: [37, 99, 235],
            textColor: [255, 255, 255],
            fontSize: 9,
            fontStyle: "bold"
          },
          styles: {
            fontSize: 9,
            cellPadding: 3,
            textColor: [51, 65, 85]
          },
          columnStyles: {
            0: { fontStyle: "bold" }
          }
        });
      }

      // Footer / Sponsors
      const finalY = (doc as any).lastAutoTable?.finalY || (currentY + 20);
      
      const sponsorsList = [
        { name: institution?.sponsor1Name, logo: institution?.sponsor1Logo },
        { name: institution?.sponsor2Name, logo: institution?.sponsor2Logo },
        { name: institution?.sponsor3Name, logo: institution?.sponsor3Logo }
      ].filter(s => s.name || s.logo);

      let footerY = finalY + 12;

      if (sponsorsList.length > 0) {
        if (footerY > 245) {
          doc.addPage();
          footerY = 25;
        }

        doc.setDrawColor(226, 232, 240); // slate-200
        doc.setLineWidth(0.5);
        doc.line(15, footerY, 195, footerY);

        doc.setFont("helvetica", "bold");
        doc.setFontSize(8);
        doc.setTextColor(100, 116, 139); // slate-500
        doc.text("PATROCINADORES E APOIADORES INSTITUCIONAIS:", 15, footerY + 5);

        let currentX = 15;
        const colWidth = 60;
        sponsorsList.forEach((sp, i) => {
          const spX = currentX + (i * colWidth);
          doc.setFillColor(248, 250, 252); // slate-50
          doc.roundedRect(spX, footerY + 8, 55, 16, 1.5, 1.5, "F");

          if (sp.logo) {
            try {
              doc.addImage(sp.logo, "PNG", spX + 2, footerY + 9, 12, 12);
            } catch (imgErr) {
              console.error("Failed to add sponsor logo:", imgErr);
            }
          }

          doc.setFont("helvetica", sp.logo ? "normal" : "bold");
          doc.setFontSize(7);
          doc.setTextColor(51, 65, 85);
          
          const textX = sp.logo ? spX + 16 : spX + 4;
          const textY = footerY + 17;
          const textMaxW = sp.logo ? 36 : 47;
          
          doc.text(sp.name || "Apoiador Oficial", textX, textY, { maxWidth: textMaxW });
        });

        footerY += 28;
      }

      doc.setFont("helvetica", "normal");
      doc.setFontSize(8);
      doc.setTextColor(148, 163, 184);
      doc.text("Documento oficial para fins de comprovação e atribuição de carga horária letiva.", 15, footerY);

      doc.save(`ficha_professor_${teacher.name.toLowerCase().replace(/\s+/g, "_")}.pdf`);
    } catch (e) {
      console.error("Erro ao gerar PDF do professor:", e);
      alert("Houve um erro ao gerar o PDF da ficha do professor.");
    }
  };

  // Filter teachers list
  const filteredTeachers = teachers.filter(t => 
    t.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    t.subject.toLowerCase().includes(searchTerm.toLowerCase()) ||
    t.email.toLowerCase().includes(searchTerm.toLowerCase())
  ).sort((a, b) => a.name.localeCompare(b.name, "pt-BR", { sensitivity: "base" }));

  // Active & inactive count
  const activeCount = teachers.filter(t => t.status === "Ativo").length;

  return (
    <div className="space-y-6">
      {/* Tab Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold font-display tracking-tight text-slate-900">
            Cadastro de Professores por Matéria
          </h2>
          <p className="text-slate-500 text-xs mt-0.5">
            Gerencie os docentes da instituição, suas especialidades e acompanhe quais disciplinas eles lecionam.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto">
          <button
            onClick={handleExportTeachersPDF}
            className="flex items-center justify-center gap-1.5 px-3.5 py-2 bg-white hover:bg-slate-50 text-slate-700 rounded-xl text-xs font-semibold transition-all duration-150 border border-slate-200 shadow-3xs w-full sm:w-auto"
            title="Exportar Relatório Geral de Professores em PDF"
          >
            <Download className="w-4 h-4 text-blue-600" /> Exportar PDF Geral
          </button>
          <button
            onClick={handleOpenAdd}
            className="flex items-center justify-center gap-1.5 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold shadow-xs hover:shadow-md transition-all duration-150 w-full sm:w-auto"
          >
            <Plus className="w-4 h-4" /> Cadastrar Professor
          </button>
        </div>
      </div>

      {/* Stats Counter Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-100 p-5 rounded-2xl shadow-3xs flex items-center gap-4">
          <div className="w-10 h-10 bg-blue-50 rounded-xl flex items-center justify-center text-blue-600">
            <UserCheck className="w-5 h-5" />
          </div>
          <div>
            <p className="text-slate-400 text-[10px] font-bold uppercase tracking-wider">Professores Ativos</p>
            <p className="text-xl font-bold text-slate-800">{activeCount} / {teachers.length}</p>
          </div>
        </div>

        <div className="bg-white border border-slate-100 p-5 rounded-2xl shadow-3xs flex items-center gap-4">
          <div className="w-10 h-10 bg-slate-50 rounded-xl flex items-center justify-center text-slate-600">
            <BookOpen className="w-5 h-5" />
          </div>
          <div>
            <p className="text-slate-400 text-[10px] font-bold uppercase tracking-wider">Total de Disciplinas</p>
            <p className="text-xl font-bold text-slate-800">{courses.length}</p>
          </div>
        </div>

        <div className="bg-white border border-slate-100 p-5 rounded-2xl shadow-3xs flex items-center gap-4">
          <div className="w-10 h-10 bg-amber-50 rounded-xl flex items-center justify-center text-amber-600">
            <Award className="w-5 h-5" />
          </div>
          <div>
            <p className="text-slate-400 text-[10px] font-bold uppercase tracking-wider">Especialidades</p>
            <p className="text-xl font-bold text-slate-800">
              {Array.from(new Set(teachers.map(t => t.subject))).length} Áreas
            </p>
          </div>
        </div>
      </div>

      {/* Filter and search bar */}
      <div className="flex bg-white border border-slate-100 rounded-2xl p-4 shadow-2xs items-center gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder="Buscar por nome, e-mail ou matéria/especialidade..."
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-4 py-2 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-blue-500"
          />
        </div>
      </div>

      {/* Teachers Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filteredTeachers.map(teacher => {
          // Find courses assigned to this teacher (either matching name string or other link)
          const assignedCourses = courses.filter(c => 
            c.teacher === teacher.name || 
            (c.teacher || "").toLowerCase().includes(teacher.name.toLowerCase())
          );

          return (
            <div 
              key={teacher.id}
              className="bg-white border border-slate-100 hover:border-slate-200 rounded-2xl p-6 shadow-2xs hover:shadow-xs transition-all duration-150 flex flex-col justify-between"
            >
              <div className="space-y-4">
                {/* Header Info */}
                <div className="flex justify-between items-start">
                  <div className="space-y-1">
                    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wide ${
                      teacher.status === "Ativo" 
                        ? "bg-blue-50 text-blue-700 border border-blue-100" 
                        : "bg-slate-50 text-slate-500 border border-slate-200"
                    }`}>
                      {teacher.status === "Ativo" ? "Ativo" : "Inativo"}
                    </span>
                    <h3 className="text-base font-bold text-slate-800 font-display">{teacher.name}</h3>
                    <p className="text-xs text-blue-700 font-semibold flex items-center gap-1">
                      <Award className="w-3.5 h-3.5 text-blue-600" /> {teacher.subject}
                    </p>
                  </div>
                </div>

                {/* Contacts Block */}
                <div className="py-2.5 border-y border-slate-50 space-y-2 text-xs text-slate-500 font-medium">
                  <div className="flex items-center gap-2">
                    <Mail className="w-3.5 h-3.5 text-slate-400" />
                    <a href={`mailto:${teacher.email}`} className="hover:text-blue-600 transition-colors">{teacher.email || "E-mail não cadastrado"}</a>
                  </div>
                  <div className="flex items-center gap-2">
                    <Phone className="w-3.5 h-3.5 text-slate-400" />
                    <span>{teacher.phone || "Telefone não cadastrado"}</span>
                  </div>
                </div>

                {/* Assigned Courses list */}
                <div>
                  <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">Materias / Cursos Lecionados ({assignedCourses.length})</h4>
                  <div className="flex flex-wrap gap-1.5">
                    {assignedCourses.map(course => (
                      <span 
                        key={course.id}
                        className="px-2 py-1 bg-slate-50 hover:bg-slate-100 text-slate-600 text-[10.5px] font-semibold border border-slate-100 rounded-lg flex items-center gap-1 transition-colors"
                      >
                        <BookOpen className="w-3 h-3 text-slate-400" />
                        {course.name}
                      </span>
                    ))}
                    {assignedCourses.length === 0 && (
                      <p className="text-slate-400 text-xs italic">Nenhuma matéria vinculada atualmente</p>
                    )}
                  </div>
                </div>
              </div>

              {/* Card Footer Actions */}
              <div className="mt-6 pt-4 border-t border-slate-50 flex justify-between items-center gap-2">
                <button
                  onClick={() => handleExportTeacherProfilePDF(teacher)}
                  className="px-2.5 py-1 text-[10.5px] font-bold text-blue-600 hover:text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors flex items-center gap-1"
                  title="Exportar Ficha do Professor (PDF)"
                >
                  <Download className="w-3 h-3" /> Ficha (PDF)
                </button>
                <div className="flex gap-1">
                  <button
                    onClick={() => handleOpenEdit(teacher)}
                    className="p-2 hover:bg-slate-50 text-slate-500 hover:text-blue-600 rounded-lg transition-colors border border-transparent hover:border-slate-100"
                    title="Editar Professor"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => handleDelete(teacher.id, teacher.name)}
                    className="p-2 hover:bg-rose-50 text-slate-500 hover:text-rose-600 rounded-lg transition-colors border border-transparent hover:border-rose-100"
                    title="Excluir Professor"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          );
        })}

        {filteredTeachers.length === 0 && (
          <div className="col-span-full bg-white border border-slate-100 rounded-2xl py-16 text-center text-slate-400">
            <Info className="w-10 h-10 mx-auto text-slate-300 mb-2" />
            <p className="font-bold text-slate-600 text-sm">Nenhum professor encontrado</p>
            <p className="text-xs text-slate-400 mt-1">Refine seus termos de busca ou cadastre um novo professor.</p>
          </div>
        )}
      </div>

      {/* Form Dialog Modal */}
      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-2xl shadow-xl border border-slate-100 max-w-md w-full overflow-hidden"
            >
              {/* Modal Header */}
              <div className="p-6 border-b border-slate-50 flex justify-between items-center bg-slate-50/50">
                <h3 className="text-base font-bold font-display text-slate-900">
                  {editingTeacher ? "Editar Professor(a)" : "Cadastrar Novo(a) Professor(a)"}
                </h3>
                <button 
                  onClick={() => setIsModalOpen(false)}
                  className="p-1 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Modal Body / Form */}
              <form onSubmit={handleSubmit} className="p-6 space-y-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Nome Completo *</label>
                  <input
                    type="text"
                    required
                    value={formData.name}
                    onChange={e => setFormData(prev => ({ ...prev, name: e.target.value }))}
                    placeholder="Ex: Prof. Roberto de Almeida"
                    className="w-full px-3.5 py-2 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-blue-500"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Matéria / Especialidade principal *</label>
                  <input
                    type="text"
                    required
                    value={formData.subject}
                    onChange={e => setFormData(prev => ({ ...prev, subject: e.target.value }))}
                    placeholder="Ex: Algoritmos, Matemática, Física Geral"
                    className="w-full px-3.5 py-2 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-blue-500"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">E-mail de Contato</label>
                    <input
                      type="email"
                      value={formData.email}
                      onChange={e => setFormData(prev => ({ ...prev, email: e.target.value }))}
                      placeholder="roberto@email.com"
                      className="w-full px-3.5 py-2 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-blue-500"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Telefone</label>
                    <input
                      type="tel"
                      inputMode="numeric"
                      value={formData.phone}
                      onChange={e => setFormData(prev => ({ ...prev, phone: e.target.value }))}
                      placeholder="(11) 99999-9999"
                      className="w-full px-3.5 py-2 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-blue-500"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Status do Cadastro</label>
                  <div className="flex gap-4 pt-1">
                    <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                      <input
                        type="radio"
                        name="status"
                        checked={formData.status === "Ativo"}
                        onChange={() => setFormData(prev => ({ ...prev, status: "Ativo" }))}
                        className="text-blue-600 focus:ring-blue-500 h-4 w-4"
                      />
                      Docente Ativo
                    </label>
                    <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                      <input
                        type="radio"
                        name="status"
                        checked={formData.status === "Inativo"}
                        onChange={() => setFormData(prev => ({ ...prev, status: "Inativo" }))}
                        className="text-blue-600 focus:ring-blue-500 h-4 w-4"
                      />
                      Licenciado / Inativo
                    </label>
                  </div>
                </div>

                {/* Submit Actions */}
                <div className="pt-4 border-t border-slate-50 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    className="px-4 py-2 border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-xl text-xs font-semibold transition-colors"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold transition-all shadow-xs flex items-center gap-1.5"
                  >
                    <Check className="w-4 h-4" /> {editingTeacher ? "Confirmar Edição" : "Cadastrar Professor"}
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
