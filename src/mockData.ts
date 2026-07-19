import { Course, Student, Session, AttendanceStatus, Teacher } from "./types";

export const INITIAL_TEACHERS: Teacher[] = [
  {
    id: "t1",
    name: "Prof. Ricardo Silva",
    email: "ricardo.silva@escola.com",
    phone: "(11) 98111-1111",
    subject: "Desenvolvimento Web",
    status: "Ativo"
  },
  {
    id: "t2",
    name: "Profa. Sarah Jenkins",
    email: "sarah.jenkins@escola.com",
    phone: "(11) 98222-2222",
    subject: "Inglês para Negócios",
    status: "Ativo"
  },
  {
    id: "t3",
    name: "Profa. Amanda Costa",
    email: "amanda.costa@escola.com",
    phone: "(11) 98333-3333",
    subject: "UX/UI Design",
    status: "Ativo"
  },
  {
    id: "t4",
    name: "Prof. Marcos Pontes",
    email: "marcos.pontes@escola.com",
    phone: "(11) 98444-4444",
    subject: "Inteligência Artificial",
    status: "Ativo"
  }
];

export const INITIAL_COURSES: Course[] = [
  {
    id: "c1",
    name: "Desenvolvimento Web Fullstack",
    description: "Formação completa em HTML, CSS, JavaScript, React, Node.js e banco de dados.",
    schedule: "Segundas e Quartas, 19:00 - 22:00",
    teacher: "Prof. Ricardo Silva",
    startDate: "2026-03-02",
    endDate: "2026-08-15",
    category: "Tecnologia"
  },
  {
    id: "c2",
    name: "Inglês para Negócios",
    description: "Aprimoramento de comunicação profissional, reuniões, apresentações e termos corporativos.",
    schedule: "Terças e Quintas, 18:30 - 20:00",
    teacher: "Profa. Sarah Jenkins",
    startDate: "2026-03-10",
    endDate: "2026-07-28",
    category: "Idiomas"
  },
  {
    id: "c3",
    name: "Design de Experiência do Usuário (UX/UI)",
    description: "Fundamentos de pesquisa de usuário, prototipação em Figma e testes de usabilidade.",
    schedule: "Sábados, 09:00 - 13:00",
    teacher: "Profa. Amanda Costa",
    startDate: "2026-03-07",
    endDate: "2026-07-18",
    category: "Design"
  },
  {
    id: "c4",
    name: "Introdução à Inteligência Artificial",
    description: "Conceitos de Machine Learning, LLMs, engenharia de prompt e ética em IA.",
    schedule: "Quartas e Sextas, 19:30 - 21:00",
    teacher: "Prof. Marcos Pontes",
    startDate: "2026-04-01",
    endDate: "2026-06-30",
    category: "Tecnologia"
  }
];

export const INITIAL_STUDENTS: Student[] = [
  {
    id: "s1",
    name: "Ana Beatriz Souza",
    email: "ana.souza@email.com",
    registrationNumber: "MAT-202601",
    phone: "(11) 98765-4321",
    courseIds: ["c1", "c3"],
    birthDate: "2002-05-14",
    isUnderage: false,
    imageRightAuthorized: true
  },
  {
    id: "s2",
    name: "Bruno Lima Ferreira",
    email: "bruno.lima@email.com",
    registrationNumber: "MAT-202602",
    phone: "(11) 97654-3210",
    courseIds: ["c1", "c2"],
    birthDate: "1998-11-23",
    isUnderage: false,
    imageRightAuthorized: true
  },
  {
    id: "s3",
    name: "Carlos Eduardo Santos",
    email: "carlos.santos@email.com",
    registrationNumber: "MAT-202603",
    phone: "(21) 99888-7766",
    courseIds: ["c1", "c4"],
    birthDate: "2001-08-30",
    isUnderage: false,
    imageRightAuthorized: false
  },
  {
    id: "s4",
    name: "Daniela Maria Oliveira",
    email: "daniela.oliveira@email.com",
    registrationNumber: "MAT-202604",
    phone: "(31) 99555-4433",
    courseIds: ["c2", "c3"],
    birthDate: "2005-02-12",
    isUnderage: false,
    imageRightAuthorized: true
  },
  {
    id: "s5",
    name: "Eduardo Ribeiro Pereira",
    email: "eduardo.pereira@email.com",
    registrationNumber: "MAT-202605",
    phone: "(11) 98877-6655",
    courseIds: ["c1", "c2", "c4"],
    birthDate: "1995-07-07",
    isUnderage: false,
    imageRightAuthorized: true
  },
  {
    id: "s6",
    name: "Fernanda Lima de Melo",
    email: "fernanda.melo@email.com",
    registrationNumber: "MAT-202606",
    phone: "(81) 99111-2222",
    courseIds: ["c2", "c3", "c4"],
    birthDate: "2003-10-18",
    isUnderage: false,
    imageRightAuthorized: true
  },
  {
    id: "s7",
    name: "Gabriel Barbosa Silva",
    email: "gabriel.silva@email.com",
    registrationNumber: "MAT-202607",
    phone: "(11) 97111-3333",
    courseIds: ["c1", "c3"],
    birthDate: "2010-06-15",
    isUnderage: true,
    guardianName: "Marcos Barbosa Silva",
    guardianCpf: "321.654.987-00",
    guardianPhone: "(11) 97111-4444",
    imageRightAuthorized: true
  },
  {
    id: "s8",
    name: "Helena Castro Alves",
    email: "helena.alves@email.com",
    registrationNumber: "MAT-202608",
    phone: "(19) 98222-4444",
    courseIds: ["c2", "c4"],
    birthDate: "2011-09-22",
    isUnderage: true,
    guardianName: "Patrícia Castro Alves",
    guardianCpf: "123.456.789-11",
    guardianPhone: "(19) 98222-5555",
    imageRightAuthorized: true
  }
];

// Seed some sessions with attendance records for analytics
export const INITIAL_SESSIONS: Session[] = [
  // Course 1 (Web Fullstack) Sessions
  {
    id: "sess_c1_1",
    courseId: "c1",
    date: "2026-06-01",
    title: "Aula 01: Introdução ao React e Componentização",
    records: [
      { studentId: "s1", status: AttendanceStatus.PRESENT },
      { studentId: "s2", status: AttendanceStatus.PRESENT },
      { studentId: "s3", status: AttendanceStatus.PRESENT },
      { studentId: "s5", status: AttendanceStatus.ABSENT, notes: "Não avisou" },
      { studentId: "s7", status: AttendanceStatus.PRESENT }
    ]
  },
  {
    id: "sess_c1_2",
    courseId: "c1",
    date: "2026-06-08",
    title: "Aula 02: React Hooks (useState e useEffect)",
    records: [
      { studentId: "s1", status: AttendanceStatus.PRESENT },
      { studentId: "s2", status: AttendanceStatus.JUSTIFIED, notes: "Consulta médica" },
      { studentId: "s3", status: AttendanceStatus.PRESENT },
      { studentId: "s5", status: AttendanceStatus.PRESENT },
      { studentId: "s7", status: AttendanceStatus.PRESENT }
    ]
  },
  {
    id: "sess_c1_3",
    courseId: "c1",
    date: "2026-06-15",
    title: "Aula 03: Gerenciamento de Estado com Context API",
    records: [
      { studentId: "s1", status: AttendanceStatus.PRESENT },
      { studentId: "s2", status: AttendanceStatus.ABSENT, notes: "Sem justificativa" },
      { studentId: "s3", status: AttendanceStatus.PRESENT },
      { studentId: "s5", status: AttendanceStatus.PRESENT },
      { studentId: "s7", status: AttendanceStatus.PRESENT }
    ]
  },
  {
    id: "sess_c1_4",
    courseId: "c1",
    date: "2026-06-22",
    title: "Aula 04: Integração com APIs externas",
    records: [
      { studentId: "s1", status: AttendanceStatus.PRESENT },
      { studentId: "s2", status: AttendanceStatus.PRESENT },
      { studentId: "s3", status: AttendanceStatus.ABSENT, notes: "Trabalho extra" },
      { studentId: "s5", status: AttendanceStatus.PRESENT },
      { studentId: "s7", status: AttendanceStatus.PRESENT }
    ]
  },

  // Course 2 (Inglês para Negócios) Sessions
  {
    id: "sess_c2_1",
    courseId: "c2",
    date: "2026-06-02",
    title: "Session 01: Professional Greetings & Email Writing",
    records: [
      { studentId: "s2", status: AttendanceStatus.PRESENT },
      { studentId: "s4", status: AttendanceStatus.PRESENT },
      { studentId: "s5", status: AttendanceStatus.PRESENT },
      { studentId: "s6", status: AttendanceStatus.PRESENT },
      { studentId: "s8", status: AttendanceStatus.PRESENT }
    ]
  },
  {
    id: "sess_c2_2",
    courseId: "c2",
    date: "2026-06-09",
    title: "Session 02: Leading Meetings and Negotiations",
    records: [
      { studentId: "s2", status: AttendanceStatus.PRESENT },
      { studentId: "s4", status: AttendanceStatus.ABSENT },
      { studentId: "s5", status: AttendanceStatus.PRESENT },
      { studentId: "s6", status: AttendanceStatus.PRESENT },
      { studentId: "s8", status: AttendanceStatus.JUSTIFIED, notes: "Viagem corporativa" }
    ]
  },
  {
    id: "sess_c2_3",
    courseId: "c2",
    date: "2026-06-16",
    title: "Session 03: Elevator Pitch Practice",
    records: [
      { studentId: "s2", status: AttendanceStatus.PRESENT },
      { studentId: "s4", status: AttendanceStatus.PRESENT },
      { studentId: "s5", status: AttendanceStatus.ABSENT, notes: "Falta injustificada" },
      { studentId: "s6", status: AttendanceStatus.PRESENT },
      { studentId: "s8", status: AttendanceStatus.PRESENT }
    ]
  }
];
