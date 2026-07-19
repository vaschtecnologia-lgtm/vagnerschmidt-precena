import React, { useState } from "react";
import { Course } from "../types";
import { Clock, Search, Save, Check, AlertCircle, Sparkles, BookOpen, User, CalendarDays } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

interface SchedulesTabProps {
  courses: Course[];
  onEditCourse: (course: Course) => void;
}

export default function SchedulesTab({ courses, onEditCourse }: SchedulesTabProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [editingTimes, setEditingTimes] = useState<Record<string, { startTime: string; endTime: string }>>({});
  const [saveStatus, setSaveStatus] = useState<Record<string, "idle" | "saving" | "success">>({});

  // Common presets for quick filling
  const PRESETS = [
    { label: "Matutino (08h - 12h)", start: "08:00", end: "12:00" },
    { label: "Vespertino (14h - 18h)", start: "14:00", end: "18:00" },
    { label: "Noturno (19h - 22h)", start: "19:00", end: "22:00" },
    { label: "Noturno Ext (19h - 22h30)", start: "19:00", end: "22:30" },
  ];

  // Filter courses based on search term
  const filteredCourses = courses.filter(course =>
    course.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    course.teacher.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (course.category || "").toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleTimeChange = (courseId: string, field: "startTime" | "endTime", value: string) => {
    const course = courses.find(c => c.id === courseId);
    if (!course) return;

    const currentEditing = editingTimes[courseId] || {
      startTime: course.startTime || "",
      endTime: course.endTime || ""
    };

    setEditingTimes(prev => ({
      ...prev,
      [courseId]: {
        ...currentEditing,
        [field]: value
      }
    }));

    // Reset status on change
    if (saveStatus[courseId] === "success") {
      setSaveStatus(prev => ({ ...prev, [courseId]: "idle" }));
    }
  };

  const handleApplyPreset = (courseId: string, start: string, end: string) => {
    setEditingTimes(prev => ({
      ...prev,
      [courseId]: {
        startTime: start,
        endTime: end
      }
    }));

    // Reset status on change
    if (saveStatus[courseId] === "success") {
      setSaveStatus(prev => ({ ...prev, [courseId]: "idle" }));
    }
  };

  const handleSave = (courseId: string) => {
    const course = courses.find(c => c.id === courseId);
    if (!course) return;

    const times = editingTimes[courseId] || {
      startTime: course.startTime || "",
      endTime: course.endTime || ""
    };

    setSaveStatus(prev => ({ ...prev, [courseId]: "saving" }));

    // Simulate small saving lag for better UX animation
    setTimeout(() => {
      onEditCourse({
        ...course,
        startTime: times.startTime || undefined,
        endTime: times.endTime || undefined
      });

      setSaveStatus(prev => ({ ...prev, [courseId]: "success" }));

      // Revert status to idle after 3 seconds
      setTimeout(() => {
        setSaveStatus(prev => ({ ...prev, [courseId]: "idle" }));
      }, 3000);
    }, 400);
  };

  const handleSaveAll = () => {
    Object.keys(editingTimes).forEach(courseId => {
      const course = courses.find(c => c.id === courseId);
      if (course) {
        const times = editingTimes[courseId];
        onEditCourse({
          ...course,
          startTime: times.startTime || undefined,
          endTime: times.endTime || undefined
        });
        setSaveStatus(prev => ({ ...prev, [courseId]: "success" }));
      }
    });

    // Reset after some time
    setTimeout(() => {
      setSaveStatus({});
    }, 3000);
  };

  return (
    <div className="space-y-6">
      {/* HEADER SECTION */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 bg-white border border-slate-100 rounded-2xl p-6 shadow-2xs">
        <div>
          <h2 className="text-xl font-bold font-display text-slate-900 tracking-tight flex items-center gap-2">
            <Clock className="w-5 h-5 text-blue-600" />
            Configuração de Horários Padrão
          </h2>
          <p className="text-xs text-slate-400 mt-1 font-medium">
            Defina os horários padrão de início e término de cada disciplina para preenchimento automático simplificado ao lançar presenças.
          </p>
        </div>

        {Object.keys(editingTimes).length > 0 && (
          <button
            onClick={handleSaveAll}
            className="flex items-center justify-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold shadow-xs transition-colors cursor-pointer self-start md:self-auto"
          >
            <Save className="w-4 h-4" />
            Salvar Todas as Alterações
          </button>
        )}
      </div>

      {/* FILTER & SEARCH */}
      <div className="flex gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
          <input
            type="text"
            placeholder="Buscar por disciplina, professor ou segmento..."
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-blue-500 font-medium placeholder-slate-400 shadow-3xs"
          />
        </div>
      </div>

      {/* DISCIPLINE CARDS LIST */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <AnimatePresence mode="popLayout">
          {filteredCourses.map(course => {
            const times = editingTimes[course.id] || {
              startTime: course.startTime || "",
              endTime: course.endTime || ""
            };
            const status = saveStatus[course.id] || "idle";
            const isConfigured = !!(course.startTime && course.endTime);

            return (
              <motion.div
                key={course.id}
                layout
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.2 }}
                className="bg-white border border-slate-100 rounded-2xl p-5 shadow-3xs hover:border-slate-200 transition-all flex flex-col justify-between"
              >
                <div>
                  {/* Card Title & Status Badge */}
                  <div className="flex justify-between items-start gap-4 mb-3">
                    <div>
                      <span className="text-[9px] font-bold text-blue-600 bg-blue-50 px-2 py-0.5 rounded-md uppercase tracking-wider">
                        {course.category || "Geral"}
                      </span>
                      <h3 className="text-sm font-bold text-slate-800 font-display mt-1.5 line-clamp-1">
                        {course.name}
                      </h3>
                    </div>

                    <span className={`text-[10px] px-2 py-1 rounded-full font-semibold flex items-center gap-1 ${
                      isConfigured 
                        ? "bg-emerald-50 text-emerald-700 border border-emerald-100"
                        : "bg-amber-50 text-amber-700 border border-amber-100"
                    }`}>
                      <Clock className="w-3 h-3" />
                      {isConfigured ? `${course.startTime} - ${course.endTime}` : "Sem horário"}
                    </span>
                  </div>

                  {/* Teacher & Schedule Context info */}
                  <div className="space-y-1.5 text-[11px] text-slate-500 mb-4 bg-slate-50 p-2.5 rounded-xl border border-slate-100/60">
                    <div className="flex items-center gap-1.5">
                      <User className="w-3.5 h-3.5 text-slate-400" />
                      <span>Prof: <strong className="text-slate-600">{course.teacher}</strong></span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <CalendarDays className="w-3.5 h-3.5 text-slate-400" />
                      <span>Agenda: <strong className="text-slate-600">{course.schedule || "Flexível"}</strong></span>
                    </div>
                  </div>

                  {/* Time Config Form */}
                  <div className="space-y-3">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                      Definir Horários de Aula
                    </label>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="text-[9px] font-bold text-slate-400 uppercase block mb-1">Início</label>
                        <input
                          type="time"
                          value={times.startTime}
                          onChange={e => handleTimeChange(course.id, "startTime", e.target.value)}
                          className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg text-xs font-semibold text-slate-700 focus:outline-none focus:border-blue-500"
                        />
                      </div>
                      <div>
                        <label className="text-[9px] font-bold text-slate-400 uppercase block mb-1">Término</label>
                        <input
                          type="time"
                          value={times.endTime}
                          onChange={e => handleTimeChange(course.id, "endTime", e.target.value)}
                          className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg text-xs font-semibold text-slate-700 focus:outline-none focus:border-blue-500"
                        />
                      </div>
                    </div>

                    {/* Presets Grid */}
                    <div className="pt-2">
                      <span className="text-[9px] font-bold text-slate-400 uppercase block mb-1.5">Sugestões Rápidas:</span>
                      <div className="grid grid-cols-2 gap-1.5">
                        {PRESETS.map((preset, idx) => (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => handleApplyPreset(course.id, preset.start, preset.end)}
                            className="text-[10px] font-medium text-slate-600 bg-slate-50 hover:bg-slate-100 hover:text-blue-600 py-1 px-2 rounded-lg border border-slate-100 transition-colors text-left truncate cursor-pointer"
                            title={preset.label}
                          >
                            ⚡ {preset.label.split(" (")[0]}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Card Action footer */}
                <div className="border-t border-slate-50 mt-5 pt-4 flex items-center justify-between">
                  <div className="text-[10px] text-slate-400 flex items-center gap-1">
                    {times.startTime && times.endTime ? (
                      <span className="text-blue-600 font-medium flex items-center gap-0.5">
                        <Sparkles className="w-3 h-3" /> Horário pronto para uso
                      </span>
                    ) : (
                      <span className="flex items-center gap-0.5">
                        <AlertCircle className="w-3 h-3 text-amber-500" /> Sem horários definidos
                      </span>
                    )}
                  </div>

                  <button
                    onClick={() => handleSave(course.id)}
                    disabled={status === "saving"}
                    className={`flex items-center gap-1 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all duration-150 cursor-pointer ${
                      status === "success"
                        ? "bg-emerald-500 text-white"
                        : status === "saving"
                          ? "bg-slate-100 text-slate-400"
                          : "bg-blue-50 hover:bg-blue-100 text-blue-600"
                    }`}
                  >
                    {status === "success" ? (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        Salvo!
                      </>
                    ) : status === "saving" ? (
                      "Salvando..."
                    ) : (
                      <>
                        <Save className="w-3.5 h-3.5" />
                        Salvar
                      </>
                    )}
                  </button>
                </div>
              </motion.div>
            );
          })}
        </AnimatePresence>

        {filteredCourses.length === 0 && (
          <div className="col-span-full bg-white border border-slate-100 rounded-2xl py-12 px-4 text-center">
            <BookOpen className="w-10 h-10 text-slate-300 mx-auto mb-2" />
            <h4 className="text-sm font-bold text-slate-600">Nenhuma disciplina encontrada</h4>
            <p className="text-xs text-slate-400 mt-1">Tente outra busca ou cadastre disciplinas na aba de Cursos.</p>
          </div>
        )}
      </div>
    </div>
  );
}
