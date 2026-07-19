import React, { useState } from "react";
import { Student, Course } from "../types";
import { 
  Plus, 
  Search, 
  Trash2, 
  Edit3, 
  UserCheck, 
  BookOpen, 
  Users, 
  Info, 
  X, 
  Check, 
  GraduationCap, 
  ArrowRightLeft,
  Calendar,
  AlertCircle
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

interface EnrollmentsTabProps {
  students: Student[];
  courses: Course[];
  onAddEnrollment: (studentId: string, courseId: string) => void;
  onUpdateEnrollment: (studentId: string, oldCourseId: string, newCourseId: string) => void;
  onDeleteEnrollment: (studentId: string, courseId: string) => void;
}

export default function EnrollmentsTab({
  students,
  courses,
  onAddEnrollment,
  onUpdateEnrollment,
  onDeleteEnrollment
}: EnrollmentsTabProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCourseFilter, setSelectedCourseFilter] = useState("Todos");
  
  // Modals state
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);

  // Form selections
  const [formStudentId, setFormStudentId] = useState("");
  const [formCourseId, setFormCourseId] = useState("");
  const [selectedEnrollment, setSelectedEnrollment] = useState<{
    studentId: string;
    studentName: string;
    studentReg: string;
    courseId: string;
    courseName: string;
  } | null>(null);

  const [editNewCourseId, setEditNewCourseId] = useState("");

  // Flatten students' courseIds to compute virtual enrollments list
  const allEnrollments = students.flatMap(student => 
    student.courseIds.map(courseId => {
      const course = courses.find(c => c.id === courseId);
      return {
        id: `${student.id}_${courseId}`,
        studentId: student.id,
        studentName: student.name,
        studentReg: student.registrationNumber,
        studentEmail: student.email,
        studentPhone: student.phone,
        courseId,
        courseName: course ? course.name : "Curso Removido",
        teacher: course ? course.teacher : "Sem Professor",
        category: course ? course.category || "Geral" : "Geral",
        schedule: course ? course.schedule : "Não informado"
      };
    })
  ).sort((a, b) => a.studentName.localeCompare(b.studentName, "pt-BR", { sensitivity: "base" }));

  // Filter enrollments based on search term (student name, registration, or course name) and course filter
  const filteredEnrollments = allEnrollments.filter(enrollment => {
    const matchesSearch = 
      enrollment.studentName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      enrollment.studentReg.toLowerCase().includes(searchTerm.toLowerCase()) ||
      enrollment.courseName.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesCourse = 
      selectedCourseFilter === "Todos" || enrollment.courseId === selectedCourseFilter;

    return matchesSearch && matchesCourse;
  });

  // Calculate unique active students with at least 1 enrollment
  const activeEnrolledCount = students.filter(s => s.courseIds.length > 0).length;

  const handleOpenAdd = () => {
    // Select first student and course if available
    setFormStudentId(students[0]?.id || "");
    setFormCourseId(courses[0]?.id || "");
    setIsAddModalOpen(true);
  };

  const handleOpenEdit = (enrollment: typeof allEnrollments[0]) => {
    setSelectedEnrollment({
      studentId: enrollment.studentId,
      studentName: enrollment.studentName,
      studentReg: enrollment.studentReg,
      courseId: enrollment.courseId,
      courseName: enrollment.courseName
    });
    setEditNewCourseId(enrollment.courseId);
    setIsEditModalOpen(true);
  };

  const handleOpenDelete = (enrollment: typeof allEnrollments[0]) => {
    setSelectedEnrollment({
      studentId: enrollment.studentId,
      studentName: enrollment.studentName,
      studentReg: enrollment.studentReg,
      courseId: enrollment.courseId,
      courseName: enrollment.courseName
    });
    setIsDeleteModalOpen(true);
  };

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formStudentId || !formCourseId) {
      alert("Por favor, selecione o aluno e o curso.");
      return;
    }

    const student = students.find(s => s.id === formStudentId);
    if (student && student.courseIds.includes(formCourseId)) {
      alert("Este aluno já está matriculado neste curso.");
      return;
    }

    onAddEnrollment(formStudentId, formCourseId);
    setIsAddModalOpen(false);
  };

  const handleEditSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedEnrollment || !editNewCourseId) return;

    if (editNewCourseId === selectedEnrollment.courseId) {
      setIsEditModalOpen(false); // No changes
      return;
    }

    const student = students.find(s => s.id === selectedEnrollment.studentId);
    if (student && student.courseIds.includes(editNewCourseId)) {
      alert("Este aluno já está matriculado no curso de destino.");
      return;
    }

    onUpdateEnrollment(selectedEnrollment.studentId, selectedEnrollment.courseId, editNewCourseId);
    setIsEditModalOpen(false);
  };

  const handleDeleteConfirm = () => {
    if (!selectedEnrollment) return;
    onDeleteEnrollment(selectedEnrollment.studentId, selectedEnrollment.courseId);
    setIsDeleteModalOpen(false);
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-5 no-print">
        <div>
          <span className="text-blue-600 text-xs font-bold uppercase tracking-wider">Módulo Acadêmico</span>
          <h2 className="text-xl sm:text-2xl font-bold font-display text-slate-800">Controle de Matrículas</h2>
          <p className="text-xs text-slate-500 mt-1">
            Gerencie o vínculo de alunos com os cursos e disciplinas oferecidas.
          </p>
        </div>
        <div className="flex items-center gap-2 w-full sm:w-auto">
          <button
            onClick={handleOpenAdd}
            className="flex items-center justify-center gap-1.5 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold shadow-xs hover:shadow-md transition-all duration-150 w-full sm:w-auto"
          >
            <Plus className="w-4 h-4" /> Nova Matrícula
          </button>
        </div>
      </div>

      {/* Stats Counter Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 no-print">
        <div className="bg-white border border-slate-100 p-5 rounded-2xl shadow-3xs flex items-center gap-4">
          <div className="w-10 h-10 bg-blue-50 rounded-xl flex items-center justify-center text-blue-600">
            <UserCheck className="w-5 h-5" />
          </div>
          <div>
            <p className="text-slate-400 text-[10px] font-bold uppercase tracking-wider">Total de Matrículas</p>
            <p className="text-xl font-bold text-slate-800">{allEnrollments.length}</p>
          </div>
        </div>

        <div className="bg-white border border-slate-100 p-5 rounded-2xl shadow-3xs flex items-center gap-4">
          <div className="w-10 h-10 bg-blue-50 rounded-xl flex items-center justify-center text-blue-600">
            <Users className="w-5 h-5" />
          </div>
          <div>
            <p className="text-slate-400 text-[10px] font-bold uppercase tracking-wider">Alunos Matriculados</p>
            <p className="text-xl font-bold text-slate-800">{activeEnrolledCount} / {students.length}</p>
          </div>
        </div>

        <div className="bg-white border border-slate-100 p-5 rounded-2xl shadow-3xs flex items-center gap-4">
          <div className="w-10 h-10 bg-amber-50 rounded-xl flex items-center justify-center text-amber-600">
            <BookOpen className="w-5 h-5" />
          </div>
          <div>
            <p className="text-slate-400 text-[10px] font-bold uppercase tracking-wider">Cursos com Alunos</p>
            <p className="text-xl font-bold text-slate-800">
              {Array.from(new Set(allEnrollments.map(e => e.courseId))).length} / {courses.length}
            </p>
          </div>
        </div>
      </div>

      {/* Filter and search bar */}
      <div className="flex flex-col sm:flex-row bg-white border border-slate-100 rounded-2xl p-4 shadow-2xs gap-3 no-print">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder="Buscar por aluno, matrícula ou curso..."
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-4 py-2 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-blue-500"
          />
        </div>

        <div className="flex gap-2 w-full sm:w-auto">
          <select
            value={selectedCourseFilter}
            onChange={e => setSelectedCourseFilter(e.target.value)}
            className="w-full sm:w-auto px-3 py-2 border border-slate-200 rounded-xl text-xs bg-white text-slate-700 font-medium focus:outline-none focus:border-blue-500"
          >
            <option value="Todos">Filtrar por Curso: Todos</option>
            {courses.map(course => (
              <option key={course.id} value={course.id}>{course.name}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Enrollments Table/Grid */}
      <div className="bg-white border border-slate-100 rounded-2xl shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-100 text-slate-500 text-[10px] font-bold uppercase tracking-wider">
                <th className="py-4 px-6">Aluno</th>
                <th className="py-4 px-6">Matrícula Aluno</th>
                <th className="py-4 px-6">Curso Selecionado</th>
                <th className="py-4 px-6">Professor / Instrutor</th>
                <th className="py-4 px-6">Horário / Agenda</th>
                <th className="py-4 px-6 text-right no-print">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50 text-xs">
              {filteredEnrollments.map(enrollment => (
                <tr key={enrollment.id} className="hover:bg-slate-50/50 transition-colors">
                  <td className="py-4 px-6">
                    <div className="flex items-center gap-2.5">
                      <div className="w-7 h-7 bg-slate-100 text-slate-600 rounded-full flex items-center justify-center font-bold text-xs">
                        {enrollment.studentName.charAt(0)}
                      </div>
                      <div>
                        <span className="font-bold text-slate-800 block">{enrollment.studentName}</span>
                        <span className="text-[10px] text-slate-400 block">{enrollment.studentEmail || "Sem e-mail"}</span>
                      </div>
                    </div>
                  </td>
                  <td className="py-4 px-6 font-mono text-slate-500 font-semibold">
                    {enrollment.studentReg}
                  </td>
                  <td className="py-4 px-6">
                    <div>
                      <span className="font-bold text-slate-800 block">{enrollment.courseName}</span>
                      <span className="text-[10px] bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded font-medium mt-0.5 inline-block">
                        {enrollment.category}
                      </span>
                    </div>
                  </td>
                  <td className="py-4 px-6 text-slate-600 font-medium">
                    {enrollment.teacher}
                  </td>
                  <td className="py-4 px-6 text-slate-500 font-medium">
                    <span className="flex items-center gap-1">
                      <Calendar className="w-3 h-3 text-slate-400" />
                      {enrollment.schedule}
                    </span>
                  </td>
                  <td className="py-4 px-6 text-right no-print">
                    <div className="flex items-center justify-end gap-1.5">
                      <button
                        onClick={() => handleOpenEdit(enrollment)}
                        className="p-1.5 text-slate-400 hover:text-blue-600 rounded-lg hover:bg-blue-50 transition-colors"
                        title="Transferir de Curso (Editar Matrícula)"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleOpenDelete(enrollment)}
                        className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 transition-colors"
                        title="Excluir Matrícula"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}

              {filteredEnrollments.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-16 text-center text-slate-400">
                    <Info className="w-10 h-10 mx-auto text-slate-300 mb-2" />
                    <p className="font-bold text-slate-600 text-sm">Nenhuma matrícula cadastrada</p>
                    <p className="text-xs text-slate-400 mt-1">Refine seus filtros de busca ou crie uma nova matrícula.</p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Enrollment Modal */}
      <AnimatePresence>
        {isAddModalOpen && (
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-2xl shadow-xl border border-slate-100 max-w-md w-full overflow-hidden text-left"
            >
              <div className="p-6 border-b border-slate-50 flex justify-between items-center bg-slate-50/50">
                <h3 className="text-base font-bold font-display text-slate-900">
                  Nova Matrícula
                </h3>
                <button 
                  onClick={() => setIsAddModalOpen(false)}
                  className="p-1 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleAddSubmit} className="p-6 space-y-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Selecione o Aluno *</label>
                  <select
                    value={formStudentId}
                    onChange={e => setFormStudentId(e.target.value)}
                    required
                    className="w-full px-3.5 py-2 border border-slate-200 rounded-xl text-xs bg-white focus:outline-none focus:border-blue-500 font-medium"
                  >
                    <option value="" disabled>Escolha um estudante...</option>
                    {students.map(student => (
                      <option key={student.id} value={student.id}>
                        {student.name} ({student.registrationNumber})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Selecione o Curso / Disciplina *</label>
                  <select
                    value={formCourseId}
                    onChange={e => setFormCourseId(e.target.value)}
                    required
                    className="w-full px-3.5 py-2 border border-slate-200 rounded-xl text-xs bg-white focus:outline-none focus:border-blue-500 font-medium"
                  >
                    <option value="" disabled>Escolha um curso...</option>
                    {courses.map(course => (
                      <option key={course.id} value={course.id}>
                        {course.name} — Prof. {course.teacher}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Validation Info Notice */}
                {formStudentId && formCourseId && students.find(s => s.id === formStudentId)?.courseIds.includes(formCourseId) && (
                  <div className="flex items-start gap-2.5 p-3.5 bg-rose-50 border border-rose-100 text-rose-800 rounded-xl text-xs">
                    <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                    <span>Atenção: Este aluno já está matriculado no curso selecionado.</span>
                  </div>
                )}

                <div className="pt-4 border-t border-slate-50 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setIsAddModalOpen(false)}
                    className="px-4 py-2 border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-xl text-xs font-semibold transition-colors"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={formStudentId && formCourseId && students.find(s => s.id === formStudentId)?.courseIds.includes(formCourseId) ? true : false}
                    className="px-5 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 disabled:cursor-not-allowed text-white rounded-xl text-xs font-semibold transition-all shadow-xs flex items-center gap-1.5"
                  >
                    <Check className="w-4 h-4" /> Efetuar Matrícula
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Edit/Transfer Enrollment Modal */}
      <AnimatePresence>
        {isEditModalOpen && selectedEnrollment && (
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-2xl shadow-xl border border-slate-100 max-w-md w-full overflow-hidden text-left"
            >
              <div className="p-6 border-b border-slate-50 flex justify-between items-center bg-slate-50/50">
                <h3 className="text-base font-bold font-display text-slate-900">
                  Transferir Aluno (Editar Matrícula)
                </h3>
                <button 
                  onClick={() => setIsEditModalOpen(false)}
                  className="p-1 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleEditSubmit} className="p-6 space-y-4">
                <div className="bg-slate-50 p-4 rounded-xl border border-slate-100 space-y-1 text-xs">
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Aluno Selecionado</p>
                  <p className="font-bold text-slate-800">{selectedEnrollment.studentName}</p>
                  <p className="text-slate-500">Matrícula: {selectedEnrollment.studentReg}</p>
                  
                  <div className="pt-2.5 mt-2.5 border-t border-slate-200/60 flex items-center gap-2">
                    <span className="font-semibold text-slate-500">Curso Atual:</span>
                    <span className="font-bold text-slate-800">{selectedEnrollment.courseName}</span>
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Novo Curso de Destino *</label>
                  <div className="flex items-center gap-2">
                    <select
                      value={editNewCourseId}
                      onChange={e => setEditNewCourseId(e.target.value)}
                      required
                      className="w-full px-3.5 py-2 border border-slate-200 rounded-xl text-xs bg-white focus:outline-none focus:border-blue-500 font-medium"
                    >
                      {courses.map(course => (
                        <option key={course.id} value={course.id}>
                          {course.name} (Prof. {course.teacher})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Validation Info Notice */}
                {editNewCourseId !== selectedEnrollment.courseId && students.find(s => s.id === selectedEnrollment.studentId)?.courseIds.includes(editNewCourseId) && (
                  <div className="flex items-start gap-2.5 p-3.5 bg-rose-50 border border-rose-100 text-rose-800 rounded-xl text-xs">
                    <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                    <span>Este aluno já está matriculado no curso de destino selecionado.</span>
                  </div>
                )}

                <div className="pt-4 border-t border-slate-50 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setIsEditModalOpen(false)}
                    className="px-4 py-2 border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-xl text-xs font-semibold transition-colors"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={editNewCourseId !== selectedEnrollment.courseId && students.find(s => s.id === selectedEnrollment.studentId)?.courseIds.includes(editNewCourseId) ? true : false}
                    className="px-5 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 disabled:cursor-not-allowed text-white rounded-xl text-xs font-semibold transition-all shadow-xs flex items-center gap-1.5"
                  >
                    <ArrowRightLeft className="w-4 h-4" /> Confirmar Transferência
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Delete Confirmation Modal */}
      <AnimatePresence>
        {isDeleteModalOpen && selectedEnrollment && (
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-2xl shadow-xl border border-slate-100 max-w-md w-full overflow-hidden text-left"
            >
              <div className="p-6 border-b border-slate-50 flex justify-between items-center bg-rose-50/30">
                <h3 className="text-base font-bold font-display text-rose-900 flex items-center gap-2">
                  <AlertCircle className="w-5 h-5 text-rose-600" /> Cancelar Matrícula (Excluir)
                </h3>
                <button 
                  onClick={() => setIsDeleteModalOpen(false)}
                  className="p-1 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-6 space-y-4">
                <p className="text-xs text-slate-600 leading-relaxed">
                  Deseja realmente cancelar e excluir a matrícula do estudante <strong className="text-slate-800">{selectedEnrollment.studentName}</strong> no curso <strong className="text-slate-800">{selectedEnrollment.courseName}</strong>?
                </p>
                
                <div className="p-3.5 bg-amber-50 border border-amber-100 text-amber-950 rounded-xl text-xs space-y-1">
                  <span className="font-bold block">Impacto da Exclusão:</span>
                  <span>O aluno deixará de constar na lista de chamadas deste curso. Os históricos de presenças anteriores deste aluno continuam registrados no sistema nas aulas gravadas.</span>
                </div>

                <div className="pt-4 border-t border-slate-50 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setIsDeleteModalOpen(false)}
                    className="px-4 py-2 border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-xl text-xs font-semibold transition-colors"
                  >
                    Voltar
                  </button>
                  <button
                    type="button"
                    onClick={handleDeleteConfirm}
                    className="px-5 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-semibold transition-all shadow-xs flex items-center gap-1.5"
                  >
                    <Trash2 className="w-4 h-4" /> Cancelar Matrícula
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
