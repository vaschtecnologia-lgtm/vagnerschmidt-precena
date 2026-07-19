export interface Course {
  id: string;
  name: string;
  description: string;
  schedule: string;
  teacher: string;
  startDate: string;
  endDate: string;
  category?: string;
  logo?: string; // base64 string for course-specific logo
  sponsor1Name?: string;
  sponsor1Logo?: string; // base64 string
  sponsor2Name?: string;
  sponsor2Logo?: string; // base64 string
  sponsor3Name?: string;
  sponsor3Logo?: string; // base64 string
  startTime?: string; // default start time (e.g. "19:00")
  endTime?: string; // default end time (e.g. "22:00")
}

export interface Student {
  id: string;
  name: string;
  email: string;
  registrationNumber: string;
  phone: string;
  courseIds: string[]; // List of course IDs the student is enrolled in
  birthDate?: string;
  age?: number;
  isUnderage?: boolean;
  studentCpf?: string;
  guardianName?: string;
  guardianCpf?: string;
  guardianRg?: string;
  guardianPhone?: string;
  imageRightAuthorized?: boolean;
  cep?: string;
  street?: string;
  number?: string;
  complement?: string;
  neighborhood?: string;
  city?: string;
  state?: string;
  foodAllergy?: string;
  medicalNotes?: string;
}

export interface Institution {
  name: string;
  cnpj?: string;
  cep: string;
  street: string;
  number: string;
  complement?: string;
  neighborhood: string;
  city: string;
  state: string;
  logo?: string; // base64 string
  sponsor1Name?: string;
  sponsor1Logo?: string; // base64 string
  sponsor2Name?: string;
  sponsor2Logo?: string; // base64 string
  sponsor3Name?: string;
  sponsor3Logo?: string; // base64 string
}

export interface Teacher {
  id: string;
  name: string;
  email: string;
  phone: string;
  subject: string; // Main subject / specialty
  status: "Ativo" | "Inativo";
}

export enum AttendanceStatus {
  PRESENT = "P",
  ABSENT = "F",
  JUSTIFIED = "J"
}

export interface AttendanceRecord {
  studentId: string;
  status: AttendanceStatus;
  notes?: string;
}

export interface Session {
  id: string;
  courseId: string;
  date: string; // YYYY-MM-DD
  title: string; // Theme/Topic of the class
  records: AttendanceRecord[];
  startTime?: string; // actual/recorded start time
  endTime?: string; // actual/recorded end time
}

export interface SystemOperator {
  id: string;
  name: string;
  username: string;
  email: string;
  role: "Administrador" | "Secretário" | "Operador" | "Coordenador";
  status: "Ativo" | "Inativo";
}

export interface MockData {
  courses: Course[];
  students: Student[];
  sessions: Session[];
  teachers: Teacher[];
}

export interface ActivityLog {
  id: string;
  timestamp: string; // ISO String
  operatorName: string;
  operatorUsername: string;
  action: string; // Exclusão, Cadastro, Edição, etc.
  details: string;
}

