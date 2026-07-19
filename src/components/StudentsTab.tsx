import React, { useState } from "react";
import { Course, Student, Session, AttendanceStatus, Institution } from "../types";
import { Plus, Search, Trash2, Edit2, User, Mail, Phone, Hash, ArrowLeft, Check, X, BookOpen, AlertCircle, Award, FileText, Printer, Copy, MapPin, Download } from "lucide-react";
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";

interface StudentsTabProps {
  students: Student[];
  courses: Course[];
  sessions: Session[];
  institution?: Institution;
  onAddStudent: (student: Omit<Student, "id">) => void;
  onEditStudent: (student: Student) => void;
  onDeleteStudent: (studentId: string) => void;
  onEnrollStudentInCourses: (studentId: string, courseIds: string[]) => void;
  selectedStudentIdParam: string | null;
  onClearParam: () => void;
}

export default function StudentsTab({
  students,
  courses,
  sessions,
  institution,
  onAddStudent,
  onEditStudent,
  onDeleteStudent,
  onEnrollStudentInCourses,
  selectedStudentIdParam,
  onClearParam
}: StudentsTabProps) {
  // Navigation states
  const [selectedStudentId, setSelectedStudentId] = useState<string | null>(selectedStudentIdParam);
  const [isAddingStudent, setIsAddingStudent] = useState(false);
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const [isEnrollingInCourses, setIsEnrollingInCourses] = useState(false);

  // Form states
  const [searchTerm, setSearchTerm] = useState("");
  
  // Student form inputs
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [registrationNumber, setRegistrationNumber] = useState("");
  const [selectedCourseIds, setSelectedCourseIds] = useState<string[]>([]);
  
  const [birthDate, setBirthDate] = useState("");
  const [age, setAge] = useState<number | undefined>(undefined);
  const [isUnderage, setIsUnderage] = useState(false);
  const [studentCpf, setStudentCpf] = useState("");
  const [guardianName, setGuardianName] = useState("");
  const [guardianCpf, setGuardianCpf] = useState("");
  const [guardianRg, setGuardianRg] = useState("");
  const [guardianPhone, setGuardianPhone] = useState("");
  const [imageRightAuthorized, setImageRightAuthorized] = useState(true);
  const [selectedTermStudent, setSelectedTermStudent] = useState<Student | null>(null);

  // Termo de Imagem customization states
  const [termNationality, setTermNationality] = useState("brasileiro(a)");
  const [termMaritalStatus, setTermMaritalStatus] = useState("solteiro(a)");
  const [termRg, setTermRg] = useState("");
  const [termCompany, setTermCompany] = useState("INSTITUIÇÃO DE ENSINO E CURSOS PROFISSIONAIS");
  const [termCnpj, setTermCnpj] = useState("00.000.000/0001-00");
  const [termCompanyAddress, setTermCompanyAddress] = useState("Avenida Principal, Nº 1000 - Centro");
  const [termDuration, setTermDuration] = useState("tempo indeterminado");
  const [termLgpdEmail, setTermLgpdEmail] = useState("contato@instituicao.com.br");
  const [termForoCity, setTermForoCity] = useState("São Paulo");
  const [termForoState, setTermForoState] = useState("SP");

  // Pre-fill term generator states from the student's registration details automatically
  React.useEffect(() => {
    if (selectedTermStudent) {
      if (selectedTermStudent.city) {
        setTermForoCity(selectedTermStudent.city);
      }
      if (selectedTermStudent.state) {
        setTermForoState(selectedTermStudent.state);
      }
      
      // Determine appropriate RG for the contract automatically
      const appropriateRg = selectedTermStudent.isUnderage 
        ? (selectedTermStudent.guardianRg || "") 
        : "";
      setTermRg(appropriateRg);
    }

    if (institution) {
      setTermCompany(institution.name || "INSTITUIÇÃO DE ENSINO E CURSOS PROFISSIONAIS");
      if (institution.cnpj) {
        setTermCnpj(institution.cnpj);
      }
      const addressParts = [
        institution.street,
        institution.number ? `Nº ${institution.number}` : "",
        institution.complement,
        institution.neighborhood,
        institution.city,
        institution.state,
        institution.cep ? `CEP ${institution.cep}` : ""
      ].filter(Boolean).join(", ");
      setTermCompanyAddress(addressParts || "Avenida Principal, Nº 1000 - Centro");
    }
  }, [selectedTermStudent, institution]);

  // Address states
  const [cep, setCep] = useState("");
  const [street, setStreet] = useState("");
  const [number, setNumber] = useState("");
  const [complement, setComplement] = useState("");
  const [neighborhood, setNeighborhood] = useState("");
  const [city, setCity] = useState("");
  const [ufState, setUfState] = useState("");
  const [loadingCep, setLoadingCep] = useState(false);

  // Auto-calculate isUnderage and age when birthDate changes
  React.useEffect(() => {
    if (birthDate) {
      const today = new Date();
      const birth = new Date(birthDate + "T00:00:00");
      let calculatedAgeValue = today.getFullYear() - birth.getFullYear();
      const m = today.getMonth() - birth.getMonth();
      if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) {
        calculatedAgeValue--;
      }
      setIsUnderage(calculatedAgeValue < 18);
      setAge(calculatedAgeValue);
    } else {
      setIsUnderage(false);
      setAge(undefined);
    }
  }, [birthDate]);

  // Auto-populate guardian fields when student is underage (automatic registration of guardian)
  React.useEffect(() => {
    if (isUnderage) {
      if (!guardianName || guardianName === "Responsável Legal" || guardianName.startsWith("Responsável de ")) {
        setGuardianName(name ? `Responsável de ${name}` : "Responsável Legal");
      }
      if (!guardianPhone) {
        setGuardianPhone(phone || "");
      }
    }
  }, [isUnderage, name, phone]);

  // Handler for automatic CEP search
  const handleCepSearch = async (cepValue: string) => {
    const cleanedCep = cepValue.replace(/\D/g, "");
    if (cleanedCep.length === 8) {
      setLoadingCep(true);
      try {
        const response = await fetch(`https://viacep.com.br/ws/${cleanedCep}/json/`);
        const data = await response.json();
        if (data.erro) {
          alert("CEP não encontrado.");
        } else {
          setStreet(data.logradouro || "");
          setNeighborhood(data.bairro || "");
          setCity(data.localidade || "");
          setUfState(data.uf || "");
        }
      } catch (error) {
        console.error("Erro ao buscar CEP:", error);
      } finally {
        setLoadingCep(false);
      }
    }
  };

  const handleCepChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    let value = e.target.value;
    // Format as 00000-000
    value = value.replace(/\D/g, "");
    if (value.length > 8) value = value.slice(0, 8);
    if (value.length > 5) {
      value = value.slice(0, 5) + "-" + value.slice(5);
    }
    setCep(value);
    
    // Auto lookup if it reaches complete length (8 digits)
    const cleaned = value.replace(/\D/g, "");
    if (cleaned.length === 8) {
      handleCepSearch(cleaned);
    }
  };

  // Search filter students
  const filteredStudents = students.filter(s => 
    s.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    s.registrationNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
    s.email.toLowerCase().includes(searchTerm.toLowerCase())
  ).sort((a, b) => a.name.localeCompare(b.name, "pt-BR", { sensitivity: "base" }));

  const activeStudentId = selectedStudentIdParam || selectedStudentId;
  const activeStudent = students.find(s => s.id === activeStudentId);

  // Enrollment selection state (inside modal)
  const [enrolledCourseIds, setEnrolledCourseIds] = useState<string[]>([]);

  const handleOpenEnrollmentModal = () => {
    if (!activeStudent) return;
    setEnrolledCourseIds(activeStudent.courseIds);
    setIsEnrollingInCourses(true);
  };

  const handleSaveEnrollment = () => {
    if (!activeStudent) return;
    onEnrollStudentInCourses(activeStudent.id, enrolledCourseIds);
    setIsEnrollingInCourses(false);
  };

  const toggleCourseSelection = (courseId: string) => {
    setEnrolledCourseIds(prev =>
      prev.includes(courseId)
        ? prev.filter(id => id !== courseId)
        : [...prev, courseId]
    );
  };

  const handleOpenAdd = () => {
    setName("");
    setEmail("");
    setPhone("");
    setBirthDate("");
    setAge(undefined);
    setIsUnderage(false);
    setStudentCpf("");
    setGuardianName("");
    setGuardianCpf("");
    setGuardianRg("");
    setGuardianPhone("");
    setImageRightAuthorized(true);
    // Address reset
    setCep("");
    setStreet("");
    setNumber("");
    setComplement("");
    setNeighborhood("");
    setCity("");
    setUfState("");
    
    // Generate a default registration number
    const nextNum = students.length + 1;
    setRegistrationNumber(`MAT-${new Date().getFullYear()}${String(nextNum).padStart(2, "0")}`);
    setSelectedCourseIds([]);
    setIsAddingStudent(true);
  };

  const handleOpenEdit = (student: Student) => {
    setName(student.name);
    setEmail(student.email);
    setPhone(student.phone);
    setRegistrationNumber(student.registrationNumber);
    setSelectedCourseIds(student.courseIds);
    setBirthDate(student.birthDate || "");
    setAge(student.age);
    setIsUnderage(student.isUnderage || false);
    setStudentCpf(student.studentCpf || "");
    setGuardianName(student.guardianName || "");
    setGuardianCpf(student.guardianCpf || "");
    setGuardianRg(student.guardianRg || "");
    setGuardianPhone(student.guardianPhone || "");
    setImageRightAuthorized(student.imageRightAuthorized !== false);
    
    // Address load
    setCep(student.cep || "");
    setStreet(student.street || "");
    setNumber(student.number || "");
    setComplement(student.complement || "");
    setNeighborhood(student.neighborhood || "");
    setCity(student.city || "");
    setUfState(student.state || "");
    
    setEditingStudent(student);
  };

  const handleSubmitStudent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !email || !registrationNumber) return;

    let finalAge = age;
    let finalIsUnderage = isUnderage;
    if (birthDate) {
      const today = new Date();
      const birth = new Date(birthDate + "T00:00:00");
      let calculatedAgeValue = today.getFullYear() - birth.getFullYear();
      const m = today.getMonth() - birth.getMonth();
      if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) {
        calculatedAgeValue--;
      }
      finalAge = calculatedAgeValue;
      finalIsUnderage = calculatedAgeValue < 18;
    }

    const studentPayload = {
      name: name.toUpperCase().trim(),
      email: email.toUpperCase().trim(),
      phone: phone.toUpperCase().trim(),
      registrationNumber: registrationNumber.toUpperCase().trim(),
      courseIds: selectedCourseIds,
      birthDate: birthDate || undefined,
      age: finalAge,
      isUnderage: finalIsUnderage,
      studentCpf: studentCpf ? studentCpf.toUpperCase().trim() : undefined,
      guardianName: finalIsUnderage && guardianName ? guardianName.toUpperCase().trim() : undefined,
      guardianCpf: finalIsUnderage && guardianCpf ? guardianCpf.toUpperCase().trim() : undefined,
      guardianRg: finalIsUnderage && guardianRg ? guardianRg.toUpperCase().trim() : undefined,
      guardianPhone: finalIsUnderage && guardianPhone ? guardianPhone.toUpperCase().trim() : undefined,
      imageRightAuthorized,
      cep: cep ? cep.toUpperCase().trim() : undefined,
      street: street ? street.toUpperCase().trim() : undefined,
      number: number ? number.toUpperCase().trim() : undefined,
      complement: complement ? complement.toUpperCase().trim() : undefined,
      neighborhood: neighborhood ? neighborhood.toUpperCase().trim() : undefined,
      city: city ? city.toUpperCase().trim() : undefined,
      state: ufState ? ufState.toUpperCase().trim() : undefined
    };

    if (editingStudent) {
      onEditStudent({
        ...editingStudent,
        ...studentPayload
      });
      setEditingStudent(null);
    } else {
      onAddStudent(studentPayload);
      setIsAddingStudent(false);
    }
  };

  const handleDelete = (studentId: string) => {
    onDeleteStudent(studentId);
    if (selectedStudentId === studentId) {
      setSelectedStudentId(null);
    }
    onClearParam();
  };

  const getTermText = (student: Student) => {
    // Address formatting
    const addressStr = student.street 
      ? `${student.street}${student.number ? `, Nº ${student.number}` : ""}${student.complement ? ` - ${student.complement}` : ""}${student.neighborhood ? `, ${student.neighborhood}` : ""}${student.city ? `, ${student.city}` : ""}${student.state ? `/${student.state}` : ""}`
      : "______________________________________________________";

    const rgStr = termRg ? termRg : "_______________________";
    const guardianRgStr = student.guardianRg || rgStr;

    let partsText = "";
    if (student.isUnderage) {
      partsText = `Autorizador (a) / Aluno (a): ${student.name}, ${termNationality}, ${termMaritalStatus}, menor de idade, inscrito(a) no CPF sob o nº ${student.studentCpf || "_______________________"}, residente e domiciliado(a) em ${addressStr}, CEP: ${student.cep || "_________-___"}, e-mail: ${student.email || "_______________________"}, telefone: ${student.phone || "_______________________"}. Neste ato representado(a) por seu responsável legal: ${student.guardianName || "_______________________"}, inscrito(a) no CPF sob o nº ${student.guardianCpf || "_______________________"}, portador(a) do RG nº ${guardianRgStr}, telefone: ${student.guardianPhone || "_______________________"}.\n\n` +
      `Instituição / Contratada: ${termCompany}, inscrita no CNPJ sob o nº ${termCnpj}, com sede na ${termCompanyAddress}, doravante denominada simplesmente INSTITUIÇÃO.`;
    } else {
      partsText = `Autorizador (a) / Aluno (a): ${student.name}, ${termNationality}, ${termMaritalStatus}, inscrito(a) no CPF sob o nº ${student.studentCpf || "_______________________"}, residente e domiciliado(a) em ${addressStr}, CEP: ${student.cep || "_________-___"}, e-mail: ${student.email || "_______________________"}, telefone: ${student.phone || "_______________________"}.\n\n` +
      `Instituição / Contratada: ${termCompany}, inscrita no CNPJ sob o nº ${termCnpj}, com sede na ${termCompanyAddress}, doravante denominada simplesmente INSTITUIÇÃO.`;
    }

    return `TERMO DE AUTORIZAÇÃO E CESSÃO DE DIREITO DE USO DE IMAGEM E VOZ

1. DAS PARTES
${partsText}

2. DO OBJETO
Por meio deste instrumento, o(a) AUTORIZADOR(A) concede à INSTITUIÇÃO, a título gratuito/oneroso, em caráter definitivo, irrevogável e irretratável, o direito de uso de sua imagem, nome, voz, depoimentos e trabalhos desenvolvidos em ambiente físico ou virtual. [1, 2, 3]

3. DA FINALIDADE E VEICULAÇÃO
A imagem captada (por meio de fotografias, filmagens, gravações de aulas ao vivo ou presenciais, transmissões e capturas de tela) será utilizada pela INSTITUIÇÃO exclusivamente para os seguintes fins: [1]
• Comercial e Institucional: Divulgação de cursos, portfólios e campanhas promocionais em redes sociais (Instagram, YouTube, Facebook, LinkedIn, TikTok, etc.), sites, catálogos, e-mails e materiais impressos. [1, 2]
• Educacional: Disponibilização de aulas gravadas e materiais didáticos aos próprios alunos da plataforma/turma em ambiente restrito ou público. [1]

4. DAS CONDIÇÕES GERAIS
• Prazo de Utilização: A presente autorização é concedida pelo prazo de ${termDuration || "tempo indeterminado"}, a contar da data de assinatura deste termo. [1, 2]
• Território: O uso da imagem é autorizado para veiculação em todo o território nacional e no exterior. [1, 2]
• Restrições de Uso: É expressamente proibido à INSTITUIÇÃO o uso das imagens para fins que violem a moral, os bons costumes ou que causem danos à honra, à imagem e à reputação do(a) AUTORIZADOR(A). [1]

5. DA PROTEÇÃO DE DADOS (LGPD)
A INSTITUIÇÃO compromete-se a tratar os dados pessoais (imagem, voz e nome) coletados nos termos da Lei nº 13.709/2018 (LGPD), garantindo sua segurança e privacidade. O(a) AUTORIZADOR(A) fica ciente de que pode solicitar a revogação desta autorização a qualquer momento, mediante solicitação formal por escrito enviada para o e-mail: ${termLgpdEmail || "lgpd@se.df.gov.br"}. [1, 2]

6. DO FORO
Para dirimir quaisquer controvérsias oriundas deste termo, as partes elegem o foro da Comarca de ${termForoCity} - ${termForoState}, renunciando a qualquer outro, por mais privilegiado que seja.`;
  };

  const handlePrintTerm = () => {
    if (!selectedTermStudent) return;
    const printWindow = window.open("", "_blank");
    if (!printWindow) {
      alert("Habilite popups no seu navegador para poder imprimir o termo.");
      return;
    }
    
    const documentText = getTermText(selectedTermStudent);
    
    printWindow.document.write(`
      <html>
        <head>
          <title>Termo de Autorização de Imagem - ${selectedTermStudent.name}</title>
          <style>
            body {
              font-family: 'Times New Roman', Times, serif, Arial;
              line-height: 1.6;
              padding: 40px;
              color: #000;
              background-color: #fff;
              max-width: 800px;
              margin: 0 auto;
            }
            .header {
              text-align: center;
              margin-bottom: 40px;
              border-bottom: 2px solid #333;
              padding-bottom: 20px;
            }
            .header h1 {
              font-size: 18px;
              margin: 0;
              text-transform: uppercase;
            }
            .header p {
              margin: 5px 0 0;
              font-size: 12px;
              letter-spacing: 1px;
              color: #555;
            }
            .title {
              text-align: center;
              font-weight: bold;
              font-size: 14px;
              margin: 30px 0;
              text-transform: uppercase;
            }
            .content {
              font-size: 12px;
              text-align: justify;
              margin-bottom: 50px;
            }
            .content p {
              margin-bottom: 15px;
              text-indent: 40px;
            }
            .signatures {
              margin-top: 80px;
              display: flex;
              justify-content: center;
              flex-direction: column;
              align-items: center;
            }
            .signature-line {
              border-top: 1px solid #000;
              width: 300px;
              text-align: center;
              padding-top: 10px;
              margin-top: 60px;
              font-size: 12px;
            }
            @media print {
              body { padding: 20px; }
            }
          </style>
        </head>
        <body onload="window.print(); window.close();">
          <div class="header">
            <h1>SISTEMA DE CONTROLE DE PRESENÇA E CURSOS</h1>
            <p>TERMO DE CONSENTIMENTO LIVRE E ESCLARECIDO</p>
          </div>
          <div class="title">
            TERMO DE AUTORIZAÇÃO E CESSÃO DE DIREITO DE USO DE IMAGEM E VOZ
          </div>
          <div class="content">
            ${documentText.split("\n\n").slice(1).map(para => `<p>${para.replace(/\n/g, '<br/>')}</p>`).join("")}
          </div>
          <div class="signatures">
            <div class="signature-line">
              <strong>${selectedTermStudent.isUnderage ? selectedTermStudent.guardianName : selectedTermStudent.name}</strong><br/>
              Autorizador / Responsável Legal
            </div>
            <div style="margin-top: 40px; text-align: center; font-size: 10px; color: #555;">
              Código de Autenticação Interno: IMG-${selectedTermStudent.registrationNumber}-${Date.now().toString().slice(-4)}
            </div>
          </div>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  const handleDownloadPdf = () => {
    if (!selectedTermStudent) return;
    
    try {
      const doc = new jsPDF({
        orientation: "portrait",
        unit: "mm",
        format: "a4"
      });

      // Define standard margins (20mm left/right, 25mm top/bottom)
      const marginLeft = 20;
      const marginRight = 20;
      const contentWidth = 210 - marginLeft - marginRight; // 170mm
      const pageHeight = 297;
      let yPosition = 25;

      // 1. Header Block
      doc.setFont("Helvetica", "bold");
      doc.setFontSize(14);
      doc.setTextColor(15, 23, 42); // slate-900
      doc.text("SISTEMA DE CONTROLE DE PRESENÇA E CURSOS", 105, yPosition, { align: "center" });
      
      yPosition += 6;
      doc.setFont("Helvetica", "bold");
      doc.setFontSize(9);
      doc.setTextColor(100, 116, 139); // slate-500
      doc.text("TERMO DE CONSENTIMENTO LIVRE E ESCLARECIDO", 105, yPosition, { align: "center" });
      
      yPosition += 5;
      // Border line
      doc.setDrawColor(226, 232, 240); // slate-200
      doc.setLineWidth(0.5);
      doc.line(marginLeft, yPosition, 210 - marginRight, yPosition);
      
      // 2. Document Title
      yPosition += 15;
      doc.setFont("Helvetica", "bold");
      doc.setFontSize(11);
      doc.setTextColor(15, 23, 42); // slate-900
      doc.text("TERMO DE AUTORIZAÇÃO E CESSÃO DE DIREITO DE USO DE IMAGEM E VOZ", 105, yPosition, { align: "center" });
      
      // 3. Document Content (Paragraphs)
      yPosition += 12;
      doc.setFont("Helvetica", "normal");
      doc.setFontSize(10);
      doc.setTextColor(51, 65, 85); // slate-700
      
      const rawText = getTermText(selectedTermStudent);
      const paragraphs = rawText.split("\n\n");
      // Skip the title if it matches the first paragraph
      const contentParagraphs = paragraphs[0].startsWith("TERMO DE AUTORIZAÇÃO") 
        ? paragraphs.slice(1) 
        : paragraphs;
      
      contentParagraphs.forEach((para) => {
        const lines = doc.splitTextToSize(para, contentWidth);
        
        lines.forEach((line: string) => {
          // Check if we need a new page
          if (yPosition > pageHeight - 35) {
            doc.addPage();
            yPosition = 25;
          }
          
          doc.text(line, marginLeft, yPosition);
          yPosition += 6.5; // Line height
        });
        
        yPosition += 4; // Paragraph gap
      });
      
      // 4. Signature Block
      if (yPosition > pageHeight - 65) {
        doc.addPage();
        yPosition = 30;
      } else {
        yPosition += 12;
      }
      
      // Draw signature line
      doc.setDrawColor(100, 116, 139); // slate-500
      doc.setLineWidth(0.5);
      doc.line(55, yPosition, 155, yPosition);
      
      yPosition += 6;
      doc.setFont("Helvetica", "bold");
      doc.setFontSize(10);
      doc.setTextColor(15, 23, 42); // slate-900
      const signer = selectedTermStudent.isUnderage ? (selectedTermStudent.guardianName || "Responsável Legal") : selectedTermStudent.name;
      doc.text(signer, 105, yPosition, { align: "center" });
      
      yPosition += 5;
      doc.setFont("Helvetica", "normal");
      doc.setFontSize(8.5);
      doc.setTextColor(100, 116, 139); // slate-500
      doc.text("Autorizador / Responsável Legal", 105, yPosition, { align: "center" });
      
      yPosition += 15;
      // Internal metadata
      doc.setFont("Courier", "normal");
      doc.setFontSize(7.5);
      doc.setTextColor(148, 163, 184); // slate-400
      const code = `IMG-${selectedTermStudent.registrationNumber}-${Date.now().toString().slice(-4)}`;
      doc.text(`Código de Autenticação Interno: ${code}`, 105, yPosition, { align: "center" });
      
      // Save/Download PDF
      const fileName = `termo_imagem_${selectedTermStudent.registrationNumber.toLowerCase().replace(/[^a-z0-9]/g, "_")}.pdf`;
      doc.save(fileName);
    } catch (error) {
      console.error("Erro ao gerar PDF:", error);
      alert("Houve um erro ao gerar o arquivo PDF. Por favor, tente novamente.");
    }
  };

  const handleCopyTerm = () => {
    if (!selectedTermStudent) return;
    const documentText = getTermText(selectedTermStudent);
    navigator.clipboard.writeText(documentText)
      .then(() => alert("Termo copiado para a área de transferência com sucesso!"))
      .catch(() => alert("Erro ao copiar o termo. Por favor, tente selecionar e copiar manualmente."));
  };

  const handleExportStudentProfilePDF = (student: Student) => {
    try {
      const studentCourses = courses.filter(c => student.courseIds.includes(c.id));
      const studentRecords = sessions.map(session => {
        const record = session.records.find(r => r.studentId === student.id);
        const course = courses.find(c => c.id === session.courseId);
        if (!record) return null;
        return {
          sessionTitle: session.title,
          sessionDate: session.date,
          courseName: course?.name || "Curso Removido",
          status: record.status,
          notes: record.notes
        };
      }).filter(Boolean) as Array<{
        sessionTitle: string;
        sessionDate: string;
        courseName: string;
        status: AttendanceStatus;
        notes?: string;
      }>;

      // Calculate attendance statistics per course
      const courseRates = studentCourses.map(course => {
        const courseSessions = sessions.filter(s => s.courseId === course.id);
        let present = 0;
        let total = 0;
        let justified = 0;

        courseSessions.forEach(s => {
          const record = s.records.find(r => r.studentId === student.id);
          if (record) {
            total++;
            if (record.status === AttendanceStatus.PRESENT) {
              present++;
            } else if (record.status === AttendanceStatus.JUSTIFIED) {
              justified++;
            }
          }
        });

        const rate = total > 0 ? Math.round(((present + justified) / total) * 100) : 100;
        return {
          name: course.name,
          category: course.category || "Geral",
          schedule: course.schedule || "Não definido",
          teacher: course.teacher || "—",
          total,
          present,
          justified,
          rate
        };
      });

      const overallTotal = courseRates.reduce((sum, item) => sum + item.total, 0);
      const overallPresent = courseRates.reduce((sum, item) => sum + item.present, 0);
      const overallJustified = courseRates.reduce((sum, item) => sum + item.justified, 0);
      const overallRate = overallTotal > 0 
        ? Math.round(((overallPresent + overallJustified) / overallTotal) * 100) 
        : 100;

      const doc = new jsPDF();
      
      // Top header banner
      doc.setFillColor(37, 99, 235); // blue-500
      doc.rect(0, 0, 210, 35, "F");
      
      doc.setTextColor(255, 255, 255);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(18);
      doc.text("FICHA CADASTRAL E HISTÓRICO DE FREQUÊNCIA", 15, 15);
      
      doc.setFont("helvetica", "normal");
      doc.setFontSize(9);
      doc.text("SISTEMA DE GESTÃO ACADÊMICA — DIÁRIO DE CLASSE", 15, 22);
      doc.text(`Emitido em: ${new Date().toLocaleDateString("pt-BR")} às ${new Date().toLocaleTimeString("pt-BR")}`, 15, 28);

      // Section 1: Dados do Aluno
      doc.setTextColor(15, 23, 42); // slate-900
      doc.setFont("helvetica", "bold");
      doc.setFontSize(11);
      doc.text("DADOS CADASTRAIS DO ALUNO", 15, 48);
      
      doc.setDrawColor(226, 232, 240); // slate-200
      doc.setLineWidth(0.5);
      doc.line(15, 51, 195, 51);

      doc.setFont("helvetica", "bold");
      doc.setFontSize(9.5);
      doc.text("Nome Completo:", 15, 58);
      doc.setFont("helvetica", "normal");
      doc.text(student.name, 45, 58);

      doc.setFont("helvetica", "bold");
      doc.text("Nº Matrícula:", 15, 64);
      doc.setFont("helvetica", "normal");
      doc.setFont("courier", "bold");
      doc.text(student.registrationNumber, 45, 64);
      doc.setFont("helvetica", "normal");

      doc.setFont("helvetica", "bold");
      doc.text("E-mail Acadêmico:", 15, 70);
      doc.setFont("helvetica", "normal");
      doc.text(student.email, 45, 70);

      doc.setFont("helvetica", "bold");
      doc.text("Telefone:", 15, 76);
      doc.setFont("helvetica", "normal");
      doc.text(student.phone || "Não informado", 45, 76);

      doc.setFont("helvetica", "bold");
      doc.text("CPF do Aluno:", 115, 58);
      doc.setFont("helvetica", "normal");
      doc.text(student.studentCpf || "S/ CPF", 145, 58);

      doc.setFont("helvetica", "bold");
      doc.text("Data Nasc.:", 115, 64);
      doc.setFont("helvetica", "normal");
      let birthText = "Não cadastrado";
      if (student.birthDate) {
        const dateStr = new Date(student.birthDate + "T00:00:00").toLocaleDateString("pt-BR");
        const today = new Date();
        const birth = new Date(student.birthDate + "T00:00:00");
        let calcAge = today.getFullYear() - birth.getFullYear();
        const m = today.getMonth() - birth.getMonth();
        if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) {
          calcAge--;
        }
        birthText = `${dateStr} (${calcAge} anos)`;
      }
      doc.text(birthText, 145, 64);

      doc.setFont("helvetica", "bold");
      doc.text("Autoriz. Imagem:", 115, 70);
      doc.setFont("helvetica", "bold");
      doc.setTextColor(student.imageRightAuthorized ? 37 : 225, student.imageRightAuthorized ? 99 : 29, student.imageRightAuthorized ? 235 : 72);
      doc.text(student.imageRightAuthorized ? "AUTORIZADO" : "NÃO AUTORIZADO", 145, 70);
      doc.setTextColor(15, 23, 42);

      doc.setFont("helvetica", "bold");
      doc.text("Freq. Geral:", 115, 76);
      doc.setFont("helvetica", "bold");
      doc.setTextColor(overallRate >= 85 ? 37 : 225, overallRate >= 85 ? 99 : 100, overallRate >= 85 ? 235 : 50);
      doc.text(`${overallRate}%`, 145, 76);
      doc.setTextColor(15, 23, 42);

      // Medical & Allergies or Guardian block if exists
      if (student.guardianName || student.foodAllergy || student.medicalNotes) {
        doc.setFont("helvetica", "bold");
        doc.setFontSize(11);
        doc.text("INFORMAÇÕES COMPLEMENTARES DE SAÚDE / TUTELA", 15, 87);
        doc.line(15, 90, 195, 90);

        doc.setFontSize(9.5);
        if (student.guardianName) {
          doc.setFont("helvetica", "bold");
          doc.text("Responsável Legal:", 15, 96);
          doc.setFont("helvetica", "normal");
          let guardDetails = student.guardianName;
          if (student.guardianCpf) guardDetails += ` (CPF: ${student.guardianCpf})`;
          if (student.guardianRg) guardDetails += ` (RG: ${student.guardianRg})`;
          if (student.guardianPhone) guardDetails += ` - Tel: ${student.guardianPhone}`;
          doc.text(guardDetails, 50, 96);
        }
        if (student.foodAllergy) {
          doc.setFont("helvetica", "bold");
          doc.text("Alergia Alimentar:", 15, 102);
          doc.setFont("helvetica", "normal");
          doc.text(student.foodAllergy, 50, 102);
        }
        if (student.medicalNotes) {
          doc.setFont("helvetica", "bold");
          doc.text("Observações Médicas:", 15, 108);
          doc.setFont("helvetica", "normal");
          doc.text(student.medicalNotes, 50, 108);
        }
      }

      // Section 2: Cursos Matriculados
      const tableStartY = student.guardianName || student.foodAllergy || student.medicalNotes ? 118 : 88;
      
      doc.setFont("helvetica", "bold");
      doc.setFontSize(11);
      doc.text("CURSOS MATRICULADOS E DESEMPENHO", 15, tableStartY);
      doc.line(15, tableStartY + 3, 195, tableStartY + 3);

      const courseHeaders = ["Nome do Curso", "Categoria", "Horário", "Professor", "Aulas", "% Presença"];
      const courseRows = courseRates.map(cr => [
        cr.name,
        cr.category,
        cr.schedule,
        cr.teacher,
        cr.total,
        `${cr.rate}%`
      ]);

      autoTable(doc, {
        startY: tableStartY + 6,
        head: [courseHeaders],
        body: courseRows,
        theme: "striped",
        headStyles: {
          fillColor: [37, 99, 235],
          textColor: [255, 255, 255],
          fontSize: 8.5,
          fontStyle: "bold"
        },
        styles: {
          fontSize: 8.5,
          cellPadding: 2,
          textColor: [51, 65, 85]
        },
        columnStyles: {
          0: { fontStyle: "bold" },
          5: { fontStyle: "bold", halign: "center" }
        }
      });

      // Section 3: Histórico de Chamadas
      const historyStartY = (doc as any).lastAutoTable.finalY + 12;
      doc.setFont("helvetica", "bold");
      doc.setFontSize(11);
      doc.text("HISTÓRICO DETALHADO DE CHAMADAS", 15, historyStartY);
      doc.line(15, historyStartY + 3, 195, historyStartY + 3);

      if (studentRecords.length === 0) {
        doc.setFont("helvetica", "italic");
        doc.setFontSize(9);
        doc.text("Nenhum registro de chamada encontrado para este aluno atualmente.", 15, historyStartY + 10);
      } else {
        const recordHeaders = ["Data", "Curso", "Tema / Conteúdo", "Status", "Justificativa / Comentário"];
        const recordRows = studentRecords
          .sort((a, b) => b.sessionDate.localeCompare(a.sessionDate))
          .map(r => [
            new Date(r.sessionDate + "T00:00:00").toLocaleDateString("pt-BR"),
            r.courseName,
            r.sessionTitle,
            r.status === "P" ? "P (Presente)" : r.status === "J" ? "J (Justificado)" : "F (Falta)",
            r.notes || "—"
          ]);

        autoTable(doc, {
          startY: historyStartY + 6,
          head: [recordHeaders],
          body: recordRows,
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
            0: { fontStyle: "bold", cellWidth: 22 },
            1: { fontStyle: "bold", cellWidth: 35 },
            2: { cellWidth: 50 },
            3: { fontStyle: "bold", cellWidth: 25 },
            4: { cellWidth: "auto" }
          }
        });
      }

      // Sponsors/Patrocinadores section
      const sponsorsList = [
        { name: institution?.sponsor1Name, logo: institution?.sponsor1Logo },
        { name: institution?.sponsor2Name, logo: institution?.sponsor2Logo },
        { name: institution?.sponsor3Name, logo: institution?.sponsor3Logo }
      ].filter(s => s.name || s.logo);

      if (sponsorsList.length > 0) {
        const lastY = (doc as any).lastAutoTable?.finalY || 180;
        let spY = lastY + 12;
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
        doc.text("PATROCINADORES E APOIADORES INSTITUCIONAIS:", 15, spY + 5);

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

      // Save PDF
      doc.save(`ficha_aluno_${student.registrationNumber}_${student.name.toLowerCase().replace(/\s+/g, "_")}.pdf`);
    } catch (e) {
      console.error("Erro ao gerar PDF do aluno:", e);
      alert("Houve um erro ao gerar o PDF da ficha do aluno.");
    }
  };

  const handleExportAllStudentsPDF = () => {
    try {
      const doc = new jsPDF({
        orientation: "landscape",
        unit: "mm",
        format: "a4"
      });

      // Header block
      doc.setFillColor(37, 99, 235); // blue-500
      doc.rect(0, 0, 297, 30, "F");

      doc.setTextColor(255, 255, 255);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(18);
      doc.text("RELATÓRIO GERAL DE ALUNOS MATRICULADOS", 15, 12);

      doc.setFont("helvetica", "normal");
      doc.setFontSize(9);
      doc.text("DIÁRIO DE CLASSE — SISTEMA DE CONTROLE DE PRESENÇA E CURSOS", 15, 20);
      doc.text(`Data de Emissão: ${new Date().toLocaleDateString("pt-BR")}  |  Total de Alunos: ${students.length}`, 15, 25);

      const tableHeaders = ["Matrícula", "Nome Completo", "E-mail Acadêmico", "Telefone", "CPF", "Cursos Envolvidos", "Dir. Imagem"];
      const tableRows = students.map(student => [
        student.registrationNumber,
        student.name,
        student.email,
        student.phone || "—",
        student.studentCpf || "—",
        student.courseIds.length,
        student.imageRightAuthorized ? "Autorizado" : "Não Autorizado"
      ]);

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
          cellPadding: 2.5,
          textColor: [51, 65, 85]
        },
        columnStyles: {
          0: { fontStyle: "bold", font: "courier" },
          1: { fontStyle: "bold" },
          5: { halign: "center" },
          6: { fontStyle: "bold" }
        }
      });

      doc.save(`relatorio_geral_alunos_${new Date().toISOString().split("T")[0]}.pdf`);
    } catch (e) {
      console.error("Erro ao exportar PDF:", e);
      alert("Houve um erro ao exportar o PDF da lista de alunos.");
    }
  };

  const toggleFormCourseSelection = (courseId: string) => {
    setSelectedCourseIds(prev =>
      prev.includes(courseId)
        ? prev.filter(id => id !== courseId)
        : [...prev, courseId]
    );
  };

  const handleBackToList = () => {
    setSelectedStudentId(null);
    onClearParam();
  };

  // Student Detail View
  if (activeStudent) {
    const studentCourses = courses.filter(c => activeStudent.courseIds.includes(c.id));
    
    // Calculate student individual attendance logs
    const studentRecords = sessions.map(session => {
      const record = session.records.find(r => r.studentId === activeStudent.id);
      const course = courses.find(c => c.id === session.courseId);
      if (!record) return null;
      return {
        sessionId: session.id,
        sessionTitle: session.title,
        sessionDate: session.date,
        courseName: course?.name || "Curso Removido",
        status: record.status,
        notes: record.notes
      };
    }).filter(Boolean) as Array<{
      sessionId: string;
      sessionTitle: string;
      sessionDate: string;
      courseName: string;
      status: AttendanceStatus;
      notes?: string;
    }>;

    // Calculate course by course attendance
    const courseRates = studentCourses.map(course => {
      const courseSessions = sessions.filter(s => s.courseId === course.id);
      let present = 0;
      let total = 0;
      let justified = 0;

      courseSessions.forEach(s => {
        const record = s.records.find(r => r.studentId === activeStudent.id);
        if (record) {
          total++;
          if (record.status === AttendanceStatus.PRESENT) {
            present++;
          } else if (record.status === AttendanceStatus.JUSTIFIED) {
            justified++;
          }
        }
      });

      const rate = total > 0 ? Math.round(((present + justified) / total) * 100) : 100;
      const absences = total - (present + justified);

      return {
        course,
        rate,
        total,
        present,
        justified,
        absences
      };
    });

    const overallTotal = courseRates.reduce((sum, item) => sum + item.total, 0);
    const overallPresent = courseRates.reduce((sum, item) => sum + item.present, 0);
    const overallJustified = courseRates.reduce((sum, item) => sum + item.justified, 0);
    const overallRate = overallTotal > 0 
      ? Math.round(((overallPresent + overallJustified) / overallTotal) * 100) 
      : 100;

    return (
      <div className="space-y-6">
        {/* Header Back Button */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <button
            onClick={handleBackToList}
            className="flex items-center gap-1.5 text-slate-500 hover:text-slate-800 text-sm font-medium transition-colors"
          >
            <ArrowLeft className="w-4 h-4" /> Voltar para os Alunos
          </button>

          <div className="flex flex-wrap gap-2 w-full sm:w-auto">
            <button
              onClick={() => handleExportStudentProfilePDF(activeStudent)}
              className="flex items-center justify-center gap-1.5 px-3 py-1.5 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 rounded-lg text-xs font-semibold transition-colors shadow-3xs w-full sm:w-auto"
            >
              <Download className="w-3.5 h-3.5 text-blue-600" /> Exportar Ficha (PDF)
            </button>
            <button
              onClick={() => handleOpenEdit(activeStudent)}
              className="flex items-center justify-center gap-1.5 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-semibold transition-colors w-full sm:w-auto"
            >
              <Edit2 className="w-3.5 h-3.5" /> Editar Aluno
            </button>
            <button
              onClick={() => handleDelete(activeStudent.id)}
              className="flex items-center justify-center gap-1.5 px-3 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-600 rounded-lg text-xs font-semibold transition-colors w-full sm:w-auto"
            >
              <Trash2 className="w-3.5 h-3.5" /> Remover Aluno
            </button>
          </div>
        </div>

        {/* Profile Card & Stats Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Profile Card */}
          <div className="bg-white border border-slate-100 rounded-2xl p-6 shadow-xs space-y-4">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 bg-blue-50 rounded-full flex items-center justify-center text-blue-600 shrink-0">
                <User className="w-7 h-7" />
              </div>
              <div className="truncate">
                <h2 className="text-xl font-bold font-display text-slate-900 truncate">{activeStudent.name}</h2>
                <p className="text-xs text-slate-400 font-mono mt-0.5">{activeStudent.registrationNumber}</p>
              </div>
            </div>

            <div className="space-y-3 pt-4 border-t border-slate-50 text-sm text-slate-600">
              <div className="flex items-center gap-2.5">
                <Mail className="w-4 h-4 text-slate-400 shrink-0" />
                <span className="truncate">{activeStudent.email}</span>
              </div>
              <div className="flex items-center gap-2.5">
                <Phone className="w-4 h-4 text-slate-400 shrink-0" />
                <span>{activeStudent.phone || "Não informado"}</span>
              </div>
              <div className="flex items-center gap-2.5">
                <BookOpen className="w-4 h-4 text-slate-400 shrink-0" />
                <span>Envolvido em {studentCourses.length} {studentCourses.length === 1 ? 'curso' : 'cursos'}</span>
              </div>
            </div>

            {/* Expanded Fields */}
            <div className="pt-4 border-t border-slate-50 space-y-3 text-xs text-slate-600">
              {activeStudent.studentCpf && (
                <div className="flex items-center justify-between">
                  <span className="text-slate-400 font-medium">CPF do Aluno:</span>
                  <span className="font-semibold text-slate-700">{activeStudent.studentCpf}</span>
                </div>
              )}

              {activeStudent.birthDate && (
                <>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400 font-medium">Nascimento:</span>
                    <span className="font-semibold text-slate-700">
                      {new Date(activeStudent.birthDate + "T00:00:00").toLocaleDateString("pt-BR")}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400 font-medium">Idade:</span>
                    <span className="font-semibold text-slate-700 flex items-center gap-1.5">
                      {activeStudent.age !== undefined ? `${activeStudent.age} anos` : (
                        (() => {
                          const today = new Date();
                          const birth = new Date(activeStudent.birthDate + "T00:00:00");
                          let calcAge = today.getFullYear() - birth.getFullYear();
                          const m = today.getMonth() - birth.getMonth();
                          if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) {
                            calcAge--;
                          }
                          return `${calcAge} anos`;
                        })()
                      )}
                      {activeStudent.isUnderage && (
                        <span className="px-1.5 py-0.5 bg-amber-100 text-amber-800 rounded text-[9px] font-bold">
                          Menor de idade
                        </span>
                      )}
                    </span>
                  </div>
                </>
              )}

              {activeStudent.isUnderage && activeStudent.guardianName && (
                <div className="p-3 bg-slate-50 rounded-xl space-y-1.5 border border-slate-100">
                  <p className="font-bold text-slate-700 text-[10px] uppercase tracking-wider">Responsável Legal</p>
                  <p className="font-semibold text-slate-800 text-xs">{activeStudent.guardianName}</p>
                  <div className="flex justify-between text-[10px] text-slate-500">
                    <span>CPF: {activeStudent.guardianCpf || "—"}</span>
                    <span>Tel: {activeStudent.guardianPhone || "—"}</span>
                  </div>
                </div>
              )}

              {activeStudent.cep && (
                <div className="p-3 bg-slate-50 rounded-xl space-y-1 border border-slate-100 text-slate-600">
                  <p className="font-bold text-slate-700 text-[10px] uppercase tracking-wider flex items-center gap-1">
                    <MapPin className="w-3 h-3 text-slate-400" /> Endereço Residencial
                  </p>
                  <p className="font-semibold text-slate-800 text-[11px] leading-tight">
                    {activeStudent.street}{activeStudent.number ? `, ${activeStudent.number}` : ""}
                  </p>
                  {activeStudent.complement && (
                    <p className="text-[10px] text-slate-500 italic">Comp: {activeStudent.complement}</p>
                  )}
                  <p className="text-[10px] text-slate-600">
                    {activeStudent.neighborhood ? `${activeStudent.neighborhood} - ` : ""}{activeStudent.city} / {activeStudent.state}
                  </p>
                  <p className="text-[9px] text-slate-400 font-mono mt-0.5">CEP: {activeStudent.cep}</p>
                </div>
              )}

              <div className="p-3 bg-blue-50/20 border border-blue-100/50 rounded-xl space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-slate-500 font-bold text-[10px] uppercase tracking-wider">Autorização de Imagem</span>
                  <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold ${
                    activeStudent.imageRightAuthorized !== false ? "bg-blue-100 text-blue-800" : "bg-rose-100 text-rose-800"
                  }`}>
                    {activeStudent.imageRightAuthorized !== false ? "Autorizado" : "Não Autorizado"}
                  </span>
                </div>
                <p className="text-[10px] text-slate-500 leading-normal">
                  Permissão gratuita para uso de imagem e voz em filmagens, fotos e mídias da instituição.
                </p>
                {activeStudent.imageRightAuthorized !== false && (
                  <button
                    onClick={() => setSelectedTermStudent(activeStudent)}
                    className="w-full mt-1.5 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-[10px] font-bold transition-colors shadow-3xs"
                  >
                    Gerar Termo de Imagem
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Core Attendance Statistics Gauge */}
          <div className="bg-white border border-slate-100 rounded-2xl p-6 shadow-xs flex flex-col justify-between">
            <h3 className="text-base font-bold text-slate-900 font-display">Frequência Geral Unificada</h3>
            
            <div className="py-4 flex flex-col items-center justify-center space-y-2">
              <div className="relative w-24 h-24 flex items-center justify-center">
                <svg className="w-full h-full transform -rotate-90">
                  <circle cx="48" cy="48" r="40" className="stroke-slate-100 fill-none" strokeWidth="6" />
                  <circle
                    cx="48"
                    cy="48"
                    r="40"
                    className={`fill-none transition-all duration-1000 ${
                      overallRate >= 85 ? "stroke-blue-500" : overallRate >= 75 ? "stroke-amber-500" : "stroke-rose-500"
                    }`}
                    strokeWidth="6"
                    strokeDasharray={2 * Math.PI * 40}
                    strokeDashoffset={2 * Math.PI * 40 * (1 - overallRate / 100)}
                    strokeLinecap="round"
                  />
                </svg>
                <div className="absolute flex flex-col items-center">
                  <span className="text-xl font-bold font-mono text-slate-900">{overallRate}%</span>
                  <span className="text-[9px] text-slate-400 font-bold uppercase">Média</span>
                </div>
              </div>
              <p className="text-xs text-slate-500 text-center font-medium">Aproveitamento acadêmico</p>
            </div>

            <div className="grid grid-cols-3 gap-1 text-center pt-3 border-t border-slate-100 text-xs">
              <div>
                <p className="text-slate-400 font-bold uppercase tracking-wider text-[9px]">Presenças</p>
                <p className="font-bold text-blue-600 font-mono mt-0.5">{overallPresent}</p>
              </div>
              <div>
                <p className="text-slate-400 font-bold uppercase tracking-wider text-[9px]">Justificadas</p>
                <p className="font-bold text-amber-500 font-mono mt-0.5">{overallJustified}</p>
              </div>
              <div>
                <p className="text-slate-400 font-bold uppercase tracking-wider text-[9px]">Faltas</p>
                <p className="font-bold text-rose-500 font-mono mt-0.5">{overallTotal - (overallPresent + overallJustified)}</p>
              </div>
            </div>
          </div>

          {/* Academic Warning Card */}
          <div className="bg-white border border-slate-100 rounded-2xl p-6 shadow-xs flex flex-col justify-between">
            <h3 className="text-base font-bold text-slate-900 font-display">Situação Escolar</h3>
            
            <div className="space-y-4 my-auto">
              {overallRate < 75 ? (
                <div className="p-4 bg-rose-50 rounded-xl border border-rose-100 flex items-start gap-3">
                  <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-xs font-bold text-rose-800">Alerta: Frequência Crítica!</p>
                    <p className="text-[11px] text-rose-700 mt-1 leading-normal">
                      O aluno está abaixo dos 75% regulamentares e corre risco imediato de reprovação por faltas.
                    </p>
                  </div>
                </div>
              ) : (
                <div className="p-4 bg-blue-50 rounded-xl border border-blue-100 flex items-start gap-3">
                  <Award className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-xs font-bold text-blue-800">Situação Regular</p>
                    <p className="text-[11px] text-blue-700 mt-1 leading-normal">
                      Excelente! O aproveitamento de presenças do aluno está dentro dos parâmetros exigidos de frequência.
                    </p>
                  </div>
                </div>
              )}
            </div>

            <div className="text-center pt-3 border-t border-slate-100">
              <button
                onClick={handleOpenEnrollmentModal}
                className="text-xs font-bold text-blue-600 hover:text-blue-700 hover:underline"
              >
                Vincular a Outros Cursos
              </button>
            </div>
          </div>
        </div>

        {/* Frequencies by Registered Course */}
        <div className="bg-white border border-slate-100 rounded-2xl p-6 shadow-xs">
          <h3 className="text-lg font-bold text-slate-900 font-display mb-4">Aproveitamento por Curso Matriculado</h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {courseRates.map(({ course, rate, total, present, justified, absences }) => (
              <div key={course.id} className="p-4 border border-slate-100 rounded-xl space-y-3 bg-slate-50/20">
                <div className="flex justify-between items-start gap-2">
                  <h4 className="font-semibold text-sm text-slate-800 truncate">{course.name}</h4>
                  <span className={`px-2 py-0.5 rounded text-xs font-bold font-mono ${
                    rate >= 85 ? "bg-blue-50 text-blue-700" : rate >= 75 ? "bg-amber-50 text-amber-700" : "bg-rose-50 text-rose-700"
                  }`}>
                    {rate}%
                  </span>
                </div>
                
                {/* Micro Progress Bar */}
                <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                  <div 
                    className={`h-full rounded-full ${
                      rate >= 85 ? "bg-blue-500" : rate >= 75 ? "bg-amber-500" : "bg-rose-500"
                    }`}
                    style={{ width: `${rate}%` }}
                  />
                </div>

                <div className="flex gap-4 text-xs text-slate-500">
                  <span>Presenças: <strong className="text-slate-700">{present}</strong></span>
                  <span>Justificadas: <strong className="text-slate-700">{justified}</strong></span>
                  <span>Faltas: <strong className="text-slate-700">{absences}</strong></span>
                  <span>Aulas totais: <strong className="text-slate-700">{total}</strong></span>
                </div>
              </div>
            ))}

            {studentCourses.length === 0 && (
              <div className="col-span-full text-center py-6 text-slate-400 text-xs">
                Este aluno não está matriculado em nenhum curso ativo.
              </div>
            )}
          </div>
        </div>

        {/* Detailed Logs list */}
        <div className="bg-white border border-slate-100 rounded-2xl p-6 shadow-xs">
          <h3 className="text-lg font-bold text-slate-900 font-display mb-4 font-display">Histórico de Presenças Detalhado</h3>
          
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100 text-xs text-slate-400 font-bold uppercase tracking-wider">
                  <th className="pb-3">Data</th>
                  <th className="pb-3">Curso</th>
                  <th className="pb-3">Tema da Aula</th>
                  <th className="pb-3 text-center">Status</th>
                  <th className="pb-3">Observações / Justificativa</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50 text-sm">
                {studentRecords.sort((a, b) => b.sessionDate.localeCompare(a.sessionDate)).map(rec => (
                  <tr key={rec.sessionId} className="hover:bg-slate-50/20">
                    <td className="py-3 font-semibold text-slate-600">
                      {new Date(rec.sessionDate + "T00:00:00").toLocaleDateString("pt-BR")}
                    </td>
                    <td className="py-3 text-slate-900 font-medium">{rec.courseName}</td>
                    <td className="py-3 text-slate-500 max-w-xs truncate">{rec.sessionTitle}</td>
                    <td className="py-3 text-center">
                      <span className={`inline-block px-2.5 py-1 text-xs font-bold rounded-full ${
                        rec.status === AttendanceStatus.PRESENT 
                          ? "bg-blue-50 text-blue-700" 
                          : rec.status === AttendanceStatus.JUSTIFIED
                          ? "bg-amber-50 text-amber-700"
                          : "bg-rose-50 text-rose-700"
                      }`}>
                        {rec.status === AttendanceStatus.PRESENT ? "Presente" : rec.status === AttendanceStatus.JUSTIFIED ? "Justificado" : "Falta"}
                      </span>
                    </td>
                    <td className="py-3 text-slate-400 italic text-xs max-w-xs truncate">
                      {rec.notes || "—"}
                    </td>
                  </tr>
                ))}

                {studentRecords.length === 0 && (
                  <tr>
                    <td colSpan={5} className="text-center py-8 text-slate-400">
                      Nenhuma presença ou falta registrada para este aluno ainda.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Modal: Enroll Student in Courses */}
        {isEnrollingInCourses && (
          <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4 z-50">
            <div className="bg-white rounded-2xl shadow-xl max-w-lg w-full max-h-[85vh] flex flex-col">
              <div className="p-6 border-b border-slate-100 flex justify-between items-center shrink-0">
                <div>
                  <h3 className="text-lg font-bold text-slate-900 font-display">Matricular em Cursos</h3>
                  <p className="text-xs text-slate-400 mt-0.5">Vincule o aluno <span className="font-semibold text-slate-700">{activeStudent.name}</span> nos seguintes cursos:</p>
                </div>
                <button onClick={() => setIsEnrollingInCourses(false)} className="text-slate-400 hover:text-slate-600">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-6 overflow-y-auto space-y-3 flex-1">
                {courses.map(course => {
                  const isSelected = enrolledCourseIds.includes(course.id);
                  return (
                    <div
                      key={course.id}
                      onClick={() => toggleCourseSelection(course.id)}
                      className={`flex items-center justify-between p-3 border rounded-xl cursor-pointer transition-all duration-150 ${
                        isSelected 
                          ? "border-blue-500 bg-blue-50/20" 
                          : "border-slate-200 hover:bg-slate-50"
                      }`}
                    >
                      <div className="space-y-0.5">
                        <p className="text-sm font-semibold text-slate-800">{course.name}</p>
                        <p className="text-xs text-slate-400">{course.teacher} • {course.schedule}</p>
                      </div>
                      <div className={`w-5 h-5 rounded-md border flex items-center justify-center transition-colors ${
                        isSelected ? "bg-blue-600 border-blue-600 text-white" : "border-slate-300"
                      }`}>
                        {isSelected && <Check className="w-3.5 h-3.5" />}
                      </div>
                    </div>
                  );
                })}

                {courses.length === 0 && (
                  <div className="text-center py-6 text-slate-400 text-sm">
                    Nenhum curso cadastrado no sistema para matricular alunos.
                  </div>
                )}
              </div>

              <div className="p-4 border-t border-slate-100 flex justify-end gap-2 shrink-0">
                <button
                  onClick={() => setIsEnrollingInCourses(false)}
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

        {/* Modal Form (Edit) */}
        {(editingStudent || isAddingStudent) && (
          <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4 z-50">
            <div className="bg-white rounded-2xl shadow-xl max-w-lg w-full max-h-[90vh] flex flex-col">
              <div className="p-6 border-b border-slate-100 flex justify-between items-center shrink-0">
                <h3 className="text-lg font-bold text-slate-900 font-display">
                  {editingStudent ? "Editar Informações do Aluno" : "Cadastrar Novo Aluno"}
                </h3>
                <button onClick={() => { setIsAddingStudent(false); setEditingStudent(null); }} className="text-slate-400 hover:text-slate-600">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleSubmitStudent} className="p-6 overflow-y-auto space-y-4 flex-1">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Nome Completo *</label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={e => setName(e.target.value)}
                    placeholder="Ex: Ana Clara Souza"
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Matrícula *</label>
                    <input
                      type="text"
                      required
                      value={registrationNumber}
                      onChange={e => setRegistrationNumber(e.target.value)}
                      placeholder="Ex: MAT-202615"
                      className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-blue-500"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Telefone</label>
                    <input
                      type="tel"
                      inputMode="numeric"
                      value={phone}
                      onChange={e => setPhone(e.target.value)}
                      placeholder="Ex: (11) 99999-8888"
                      className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-blue-500"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">E-mail Acadêmico *</label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    placeholder="Ex: ana.souza@universidade.com"
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-blue-500"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">CPF do Aluno</label>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={studentCpf}
                    onChange={e => {
                      let value = e.target.value.replace(/\D/g, "");
                      if (value.length > 11) value = value.slice(0, 11);
                      if (value.length > 9) {
                        value = value.slice(0, 3) + "." + value.slice(3, 6) + "." + value.slice(6, 9) + "-" + value.slice(9);
                      } else if (value.length > 6) {
                        value = value.slice(0, 3) + "." + value.slice(3, 6) + "." + value.slice(6);
                      } else if (value.length > 3) {
                        value = value.slice(0, 3) + "." + value.slice(3);
                      }
                      setStudentCpf(value);
                    }}
                    placeholder="Ex: 000.000.000-00"
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-blue-500"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Data de Nascimento</label>
                    <input
                      type="date"
                      value={birthDate}
                      onChange={e => setBirthDate(e.target.value)}
                      className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-blue-500"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Idade</label>
                    <input
                      type="text"
                      readOnly
                      disabled
                      value={age !== undefined ? `${age} anos` : "—"}
                      className="w-full px-3 py-2 border border-slate-200 bg-slate-50 text-slate-500 font-semibold rounded-xl text-sm focus:outline-none"
                    />
                  </div>
                  <div className="space-y-1 flex flex-col justify-end">
                    <label className="flex items-center gap-2 cursor-pointer pb-2.5 text-xs font-semibold text-slate-700">
                      <input
                        type="checkbox"
                        checked={isUnderage}
                        onChange={e => setIsUnderage(e.target.checked)}
                        className="rounded border-slate-300 text-blue-600 focus:ring-blue-500 w-4 h-4"
                      />
                      <span>Menor de Idade</span>
                    </label>
                  </div>
                </div>

                {isUnderage && (
                  <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 space-y-3">
                    <p className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                      <span className="w-2 h-2 bg-amber-500 rounded-full animate-pulse" />
                      Dados do Responsável Legal (Obrigatório)
                    </p>
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Nome Completo do Responsável *</label>
                      <input
                        type="text"
                        required={isUnderage}
                        value={guardianName}
                        onChange={e => setGuardianName(e.target.value)}
                        placeholder="Ex: Carlos de Souza"
                        className="w-full px-3 py-1.5 border border-slate-200 bg-white rounded-xl text-xs focus:outline-none focus:border-blue-500"
                      />
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      <div className="space-y-1">
                        <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">CPF *</label>
                        <input
                          type="text"
                          inputMode="numeric"
                          required={isUnderage}
                          value={guardianCpf}
                          onChange={e => {
                            let value = e.target.value.replace(/\D/g, "");
                            if (value.length > 11) value = value.slice(0, 11);
                            if (value.length > 9) {
                              value = value.slice(0, 3) + "." + value.slice(3, 6) + "." + value.slice(6, 9) + "-" + value.slice(9);
                            } else if (value.length > 6) {
                              value = value.slice(0, 3) + "." + value.slice(3, 6) + "." + value.slice(6);
                            } else if (value.length > 3) {
                              value = value.slice(0, 3) + "." + value.slice(3);
                            }
                            setGuardianCpf(value);
                          }}
                          placeholder="Ex: 000.000.000-00"
                          className="w-full px-2.5 py-1.5 border border-slate-200 bg-white rounded-xl text-[11px] focus:outline-none focus:border-blue-500"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">RG *</label>
                        <input
                          type="text"
                          inputMode="numeric"
                          required={isUnderage}
                          value={guardianRg}
                          onChange={e => setGuardianRg(e.target.value)}
                          placeholder="Ex: 0000000"
                          className="w-full px-2.5 py-1.5 border border-slate-200 bg-white rounded-xl text-[11px] focus:outline-none focus:border-blue-500"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Telefone *</label>
                        <input
                          type="tel"
                          inputMode="numeric"
                          required={isUnderage}
                          value={guardianPhone}
                          onChange={e => setGuardianPhone(e.target.value)}
                          placeholder="Ex: (11) 99999-0000"
                          className="w-full px-2.5 py-1.5 border border-slate-200 bg-white rounded-xl text-[11px] focus:outline-none focus:border-blue-500"
                        />
                      </div>
                    </div>
                  </div>
                )}

                {/* Endereço do Aluno com busca de CEP */}
                <div className="p-4 bg-slate-50/55 rounded-2xl border border-slate-100 space-y-3">
                  <p className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                    <span className="w-2 h-2 bg-blue-500 rounded-full" />
                    Endereço do Aluno (Busca Automática via CEP)
                  </p>
                  
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="sm:col-span-1 space-y-1">
                      <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">CEP</label>
                      <div className="relative">
                        <input
                          type="text"
                          inputMode="numeric"
                          value={cep}
                          onChange={handleCepChange}
                          placeholder="00000-000"
                          className="w-full px-2 py-1.5 border border-slate-200 bg-white rounded-xl text-xs focus:outline-none focus:border-blue-500"
                        />
                        {loadingCep && (
                          <div className="absolute right-2 top-2">
                            <div className="w-3.5 h-3.5 border-2 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
                          </div>
                        )}
                      </div>
                    </div>
                    <div className="sm:col-span-2 space-y-1">
                      <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Rua / Logradouro</label>
                      <input
                        type="text"
                        value={street}
                        onChange={e => setStreet(e.target.value)}
                        placeholder="Ex: Av. Paulista"
                        className="w-full px-3 py-1.5 border border-slate-200 bg-white rounded-xl text-xs focus:outline-none focus:border-blue-500"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Número</label>
                      <input
                        type="text"
                        inputMode="numeric"
                        value={number}
                        onChange={e => setNumber(e.target.value)}
                        placeholder="Ex: 1000"
                        className="w-full px-3 py-1.5 border border-slate-200 bg-white rounded-xl text-xs focus:outline-none focus:border-blue-500"
                      />
                    </div>
                    <div className="sm:col-span-2 space-y-1">
                      <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Complemento</label>
                      <input
                        type="text"
                        value={complement}
                        onChange={e => setComplement(e.target.value)}
                        placeholder="Ex: Apto 12"
                        className="w-full px-3 py-1.5 border border-slate-200 bg-white rounded-xl text-xs focus:outline-none focus:border-blue-500"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Bairro</label>
                      <input
                        type="text"
                        value={neighborhood}
                        onChange={e => setNeighborhood(e.target.value)}
                        placeholder="Ex: Bela Vista"
                        className="w-full px-3 py-1.5 border border-slate-200 bg-white rounded-xl text-xs focus:outline-none focus:border-blue-500"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Cidade</label>
                      <input
                        type="text"
                        value={city}
                        onChange={e => setCity(e.target.value)}
                        placeholder="Ex: São Paulo"
                        className="w-full px-3 py-1.5 border border-slate-200 bg-white rounded-xl text-xs focus:outline-none focus:border-blue-500"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Estado (UF)</label>
                      <input
                        type="text"
                        value={ufState}
                        onChange={e => setUfState(e.target.value)}
                        placeholder="Ex: SP"
                        className="w-full px-3 py-1.5 border border-slate-200 bg-white rounded-xl text-xs focus:outline-none focus:border-blue-500"
                      />
                    </div>
                  </div>
                </div>

                <div className="p-3 bg-blue-50/30 rounded-xl border border-blue-100/50 flex items-start gap-2.5">
                  <input
                    type="checkbox"
                    id="image-consent-edit-modal"
                    checked={imageRightAuthorized}
                    onChange={e => setImageRightAuthorized(e.target.checked)}
                    className="rounded border-blue-300 text-blue-600 focus:ring-blue-500 w-4 h-4 mt-0.5"
                  />
                  <label htmlFor="image-consent-edit-modal" className="text-xs text-slate-600 cursor-pointer leading-relaxed">
                    <strong>Autorização de Imagem:</strong> Autorizo gratuitamente a instituição a utilizar minha imagem/voz (ou do menor) em todas as plataformas, filmagens, fotografias e mídias institucionais.
                  </label>
                </div>

                <div className="space-y-1 pt-2">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2 block">Matricular em Cursos Iniciais (Opcional)</label>
                  <div className="max-h-[160px] overflow-y-auto border border-slate-100 rounded-xl p-3 space-y-2">
                    {courses.map(course => {
                      const isSelected = selectedCourseIds.includes(course.id);
                      return (
                        <div
                          key={course.id}
                          onClick={() => toggleFormCourseSelection(course.id)}
                          className="flex items-center gap-2 cursor-pointer py-1"
                        >
                          <div className={`w-4 h-4 rounded border flex items-center justify-center ${
                            isSelected ? "bg-blue-600 border-blue-600 text-white" : "border-slate-300"
                          }`}>
                            {isSelected && <Check className="w-3 h-3" />}
                          </div>
                          <span className="text-xs text-slate-700 font-semibold truncate">{course.name}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="p-4 border-t border-slate-100 flex justify-end gap-2 pt-4 shrink-0">
                  <button
                    type="button"
                    onClick={() => { setIsAddingStudent(false); setEditingStudent(null); }}
                    className="px-4 py-2 border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-xl text-xs font-semibold transition-colors"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold transition-colors"
                  >
                    Salvar Informações
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

      </div>
    );
  }

  // General List View
  return (
    <div className="space-y-6">
      {/* Header with quick creation button */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold font-display tracking-tight text-slate-900">
            Controle de Alunos
          </h2>
          <p className="text-slate-500 text-xs mt-0.5">
            Cadastre novos discentes, consulte frequência acumulada e altere dados de contato.
          </p>
        </div>
        <div className="flex flex-col sm:flex-row gap-2 shrink-0 w-full sm:w-auto">
          <button
            onClick={handleExportAllStudentsPDF}
            className="flex items-center justify-center gap-1.5 px-3.5 py-2 bg-white hover:bg-slate-50 text-slate-700 rounded-xl text-xs font-semibold transition-colors border border-slate-200 shadow-3xs w-full sm:w-auto"
            title="Exportar Relatório Geral de Alunos em PDF"
          >
            <Download className="w-4 h-4 text-blue-600" />
            <span>Exportar PDF Geral</span>
          </button>
          <button
            onClick={handleOpenAdd}
            className="flex items-center justify-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl shadow-sm text-xs font-semibold transition-colors w-full sm:w-auto"
          >
            <Plus className="w-4 h-4" />
            Cadastrar Aluno
          </button>
        </div>
      </div>

      {/* Search Bar */}
      <div className="flex bg-white border border-slate-100 rounded-2xl p-4 shadow-2xs">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder="Buscar alunos por nome, matrícula ou e-mail..."
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-4 py-2 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
          />
        </div>
      </div>

      {/* Student List Grid or Table */}
      <div className="bg-white border border-slate-100 rounded-2xl shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-100 text-xs text-slate-400 font-bold uppercase tracking-wider bg-slate-50/50">
                <th className="px-6 py-4">Matrícula</th>
                <th className="px-6 py-4">Nome do Aluno</th>
                <th className="px-6 py-4">Nascimento / Idade</th>
                <th className="px-6 py-4">E-mail acadêmico</th>
                <th className="px-6 py-4">Telefone</th>
                <th className="px-6 py-4 text-center">Cursos</th>
                <th className="px-6 py-4 text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50 text-sm">
              {filteredStudents.map(student => (
                <tr key={student.id} className="hover:bg-slate-50/40 transition-colors group">
                  <td className="px-6 py-4 font-mono font-bold text-slate-500 text-xs">
                    {student.registrationNumber}
                  </td>
                  <td className="px-6 py-4">
                    <div 
                      onClick={() => setSelectedStudentId(student.id)}
                      className="font-semibold text-slate-800 hover:text-blue-700 cursor-pointer transition-colors"
                    >
                      {student.name}
                    </div>
                  </td>
                  <td className="px-6 py-4 text-slate-700 text-xs font-semibold">
                    {student.birthDate ? (
                      <span className="flex flex-col gap-0.5">
                        <span className="text-slate-900 font-medium">
                          {student.age !== undefined ? `${student.age} anos` : (
                            (() => {
                              const today = new Date();
                              const birth = new Date(student.birthDate + "T00:00:00");
                              let calcAge = today.getFullYear() - birth.getFullYear();
                              const m = today.getMonth() - birth.getMonth();
                              if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) {
                                calcAge--;
                              }
                              return `${calcAge} anos`;
                            })()
                          )}
                        </span>
                        <span className="text-[10px] text-slate-400">
                          {new Date(student.birthDate + "T00:00:00").toLocaleDateString("pt-BR")}
                        </span>
                        {student.isUnderage && (
                          <span className="inline-block mt-1 w-fit px-1.5 py-0.5 bg-amber-50 text-amber-800 border border-amber-200/50 rounded text-[9px] font-bold">
                            Menor (Responsável Obrigatório)
                          </span>
                        )}
                      </span>
                    ) : (
                      <span className="text-slate-400 italic">—</span>
                    )}
                  </td>
                  <td className="px-6 py-4 text-slate-500 text-xs">
                    {student.email}
                  </td>
                  <td className="px-6 py-4 text-slate-500 text-xs">
                    {student.phone || "—"}
                  </td>
                  <td className="px-6 py-4 text-center">
                    <span className="inline-flex items-center px-2 py-0.5 bg-slate-100 text-slate-700 rounded-md text-xs font-semibold">
                      {student.courseIds.length}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-right">
                    <div className="inline-flex gap-2">
                      <button
                        onClick={() => setSelectedStudentId(student.id)}
                        className="px-2.5 py-1 text-xs font-bold text-blue-600 hover:text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-md transition-colors"
                      >
                        Frequência
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedTermStudent(student);
                        }}
                        className="px-2.5 py-1 text-xs font-bold text-blue-600 hover:text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-md transition-colors flex items-center gap-1 shadow-3xs"
                        title="Gerar Termo de Autorização de Imagem e Voz"
                      >
                        <FileText className="w-3 h-3" />
                        <span>Termo</span>
                      </button>
                      <button
                        onClick={() => handleOpenEdit(student)}
                        className="p-1 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100"
                        title="Editar"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => handleDelete(student.id)}
                        className="p-1 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50"
                        title="Excluir"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}

              {filteredStudents.length === 0 && (
                <tr>
                  <td colSpan={6} className="text-center py-12 text-slate-400">
                    <User className="w-12 h-12 mx-auto text-slate-300 mb-2" />
                    <p className="font-bold text-slate-600 text-sm">Nenhum aluno encontrado</p>
                    <p className="text-xs text-slate-400 mt-1">Refine a busca ou clique em 'Cadastrar Aluno' para iniciar.</p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Form (Add / Edit) */}
      {(isAddingStudent || editingStudent) && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl shadow-xl max-w-lg w-full max-h-[90vh] flex flex-col">
            <div className="p-6 border-b border-slate-100 flex justify-between items-center shrink-0">
              <h3 className="text-lg font-bold text-slate-900 font-display">
                {editingStudent ? "Editar Informações do Aluno" : "Cadastrar Novo Aluno"}
              </h3>
              <button onClick={() => { setIsAddingStudent(false); setEditingStudent(null); }} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitStudent} className="p-6 overflow-y-auto space-y-4 flex-1">
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Nome Completo *</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={e => setName(e.target.value)}
                  placeholder="Ex: Ana Clara Souza"
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Matrícula *</label>
                  <input
                    type="text"
                    required
                    value={registrationNumber}
                    onChange={e => setRegistrationNumber(e.target.value)}
                    placeholder="Ex: MAT-202615"
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Telefone</label>
                  <input
                    type="tel"
                    inputMode="numeric"
                    value={phone}
                    onChange={e => setPhone(e.target.value)}
                    placeholder="Ex: (11) 99999-8888"
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">E-mail Corporativo/Acadêmico *</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  placeholder="Ex: ana.souza@universidade.com"
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-blue-500"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">CPF do Aluno</label>
                <input
                  type="text"
                  inputMode="numeric"
                  value={studentCpf}
                  onChange={e => {
                    let value = e.target.value.replace(/\D/g, "");
                    if (value.length > 11) value = value.slice(0, 11);
                    if (value.length > 9) {
                      value = value.slice(0, 3) + "." + value.slice(3, 6) + "." + value.slice(6, 9) + "-" + value.slice(9);
                    } else if (value.length > 6) {
                      value = value.slice(0, 3) + "." + value.slice(3, 6) + "." + value.slice(6);
                    } else if (value.length > 3) {
                      value = value.slice(0, 3) + "." + value.slice(3);
                    }
                    setStudentCpf(value);
                  }}
                  placeholder="Ex: 000.000.000-00"
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-blue-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Data de Nascimento</label>
                  <input
                    type="date"
                    value={birthDate}
                    onChange={e => setBirthDate(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Idade</label>
                  <input
                    type="text"
                    readOnly
                    disabled
                    value={age !== undefined ? `${age} anos` : "—"}
                    className="w-full px-3 py-2 border border-slate-200 bg-slate-50 text-slate-500 font-semibold rounded-xl text-sm focus:outline-none"
                  />
                </div>
                <div className="space-y-1 flex flex-col justify-end">
                  <label className="flex items-center gap-2 cursor-pointer pb-2.5 text-xs font-semibold text-slate-700">
                    <input
                      type="checkbox"
                      checked={isUnderage}
                      onChange={e => setIsUnderage(e.target.checked)}
                      className="rounded border-slate-300 text-blue-600 focus:ring-blue-500 w-4 h-4"
                    />
                    <span>Menor de Idade</span>
                  </label>
                </div>
              </div>

              {isUnderage && (
                <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 space-y-3">
                  <p className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                    <span className="w-2 h-2 bg-amber-500 rounded-full animate-pulse" />
                    Dados do Responsável Legal (Obrigatório)
                  </p>
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Nome Completo do Responsável *</label>
                    <input
                      type="text"
                      required={isUnderage}
                      value={guardianName}
                      onChange={e => setGuardianName(e.target.value)}
                      placeholder="Ex: Carlos de Souza"
                      className="w-full px-3 py-1.5 border border-slate-200 bg-white rounded-xl text-xs focus:outline-none focus:border-blue-500"
                    />
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">CPF *</label>
                      <input
                        type="text"
                        inputMode="numeric"
                        required={isUnderage}
                        value={guardianCpf}
                        onChange={e => {
                          let value = e.target.value.replace(/\D/g, "");
                          if (value.length > 11) value = value.slice(0, 11);
                          if (value.length > 9) {
                            value = value.slice(0, 3) + "." + value.slice(3, 6) + "." + value.slice(6, 9) + "-" + value.slice(9);
                          } else if (value.length > 6) {
                            value = value.slice(0, 3) + "." + value.slice(3, 6) + "." + value.slice(6);
                          } else if (value.length > 3) {
                            value = value.slice(0, 3) + "." + value.slice(3);
                          }
                          setGuardianCpf(value);
                        }}
                        placeholder="Ex: 000.000.000-00"
                        className="w-full px-2.5 py-1.5 border border-slate-200 bg-white rounded-xl text-[11px] focus:outline-none focus:border-blue-500"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">RG *</label>
                      <input
                        type="text"
                        inputMode="numeric"
                        required={isUnderage}
                        value={guardianRg}
                        onChange={e => setGuardianRg(e.target.value)}
                        placeholder="Ex: 0000000"
                        className="w-full px-2.5 py-1.5 border border-slate-200 bg-white rounded-xl text-[11px] focus:outline-none focus:border-blue-500"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Telefone *</label>
                      <input
                        type="tel"
                        inputMode="numeric"
                        required={isUnderage}
                        value={guardianPhone}
                        onChange={e => setGuardianPhone(e.target.value)}
                        placeholder="Ex: (11) 99999-0000"
                        className="w-full px-2.5 py-1.5 border border-slate-200 bg-white rounded-xl text-[11px] focus:outline-none focus:border-blue-500"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* Endereço do Aluno com busca de CEP */}
              <div className="p-4 bg-slate-50/55 rounded-2xl border border-slate-100 space-y-3">
                <p className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                  <span className="w-2 h-2 bg-blue-500 rounded-full" />
                  Endereço do Aluno (Busca Automática via CEP)
                </p>
                
                <div className="grid grid-cols-3 gap-3">
                  <div className="col-span-1 space-y-1">
                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">CEP</label>
                    <div className="relative">
                      <input
                        type="text"
                        inputMode="numeric"
                        value={cep}
                        onChange={handleCepChange}
                        placeholder="00000-000"
                        className="w-full px-2 py-1.5 border border-slate-200 bg-white rounded-xl text-xs focus:outline-none focus:border-blue-500"
                      />
                      {loadingCep && (
                        <div className="absolute right-2 top-2">
                          <div className="w-3.5 h-3.5 border-2 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="col-span-2 space-y-1">
                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Rua / Logradouro</label>
                    <input
                      type="text"
                      value={street}
                      onChange={e => setStreet(e.target.value)}
                      placeholder="Ex: Av. Paulista"
                      className="w-full px-3 py-1.5 border border-slate-200 bg-white rounded-xl text-xs focus:outline-none focus:border-blue-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Número</label>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={number}
                      onChange={e => setNumber(e.target.value)}
                      placeholder="Ex: 1000"
                      className="w-full px-3 py-1.5 border border-slate-200 bg-white rounded-xl text-xs focus:outline-none focus:border-blue-500"
                    />
                  </div>
                  <div className="col-span-2 space-y-1">
                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Complemento</label>
                    <input
                      type="text"
                      value={complement}
                      onChange={e => setComplement(e.target.value)}
                      placeholder="Ex: Apto 12"
                      className="w-full px-3 py-1.5 border border-slate-200 bg-white rounded-xl text-xs focus:outline-none focus:border-blue-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Bairro</label>
                    <input
                      type="text"
                      value={neighborhood}
                      onChange={e => setNeighborhood(e.target.value)}
                      placeholder="Ex: Bela Vista"
                      className="w-full px-3 py-1.5 border border-slate-200 bg-white rounded-xl text-xs focus:outline-none focus:border-blue-500"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Cidade</label>
                    <input
                      type="text"
                      value={city}
                      onChange={e => setCity(e.target.value)}
                      placeholder="Ex: São Paulo"
                      className="w-full px-3 py-1.5 border border-slate-200 bg-white rounded-xl text-xs focus:outline-none focus:border-blue-500"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Estado (UF)</label>
                    <input
                      type="text"
                      value={ufState}
                      onChange={e => setUfState(e.target.value)}
                      placeholder="Ex: SP"
                      className="w-full px-3 py-1.5 border border-slate-200 bg-white rounded-xl text-xs focus:outline-none focus:border-blue-500"
                    />
                  </div>
                </div>
              </div>

              <div className="p-3 bg-blue-50/30 rounded-xl border border-blue-100/50 flex items-start gap-2.5">
                <input
                  type="checkbox"
                  id="image-consent-add-modal"
                  checked={imageRightAuthorized}
                  onChange={e => setImageRightAuthorized(e.target.checked)}
                  className="rounded border-blue-300 text-blue-600 focus:ring-blue-500 w-4 h-4 mt-0.5"
                />
                <label htmlFor="image-consent-add-modal" className="text-xs text-slate-600 cursor-pointer leading-relaxed">
                  <strong>Autorização de Imagem:</strong> Autorizo gratuitamente a instituição a utilizar minha imagem/voz (or do menor) em todas as plataformas, filmagens, fotografias e mídias institucionais.
                </label>
              </div>

              <div className="space-y-1 pt-2">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2 block">Matricular em Cursos Iniciais (Opcional)</label>
                <div className="max-h-[160px] overflow-y-auto border border-slate-100 rounded-xl p-3 space-y-2">
                  {courses.map(course => {
                    const isSelected = selectedCourseIds.includes(course.id);
                    return (
                      <div
                        key={course.id}
                        onClick={() => toggleFormCourseSelection(course.id)}
                        className="flex items-center gap-2 cursor-pointer py-1"
                      >
                        <div className={`w-4 h-4 rounded border flex items-center justify-center ${
                          isSelected ? "bg-blue-600 border-blue-600 text-white" : "border-slate-300"
                        }`}>
                          {isSelected && <Check className="w-3 h-3" />}
                        </div>
                        <span className="text-xs text-slate-700 font-semibold truncate">{course.name}</span>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="p-4 border-t border-slate-100 flex justify-end gap-2 pt-4 shrink-0">
                <button
                  type="button"
                  onClick={() => { setIsAddingStudent(false); setEditingStudent(null); }}
                  className="px-4 py-2 border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-xl text-xs font-semibold transition-colors"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold transition-colors"
                >
                  {editingStudent ? "Salvar Informações" : "Cadastrar Aluno"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {selectedTermStudent && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl shadow-xl max-w-5xl w-full max-h-[90vh] flex flex-col">
            <div className="p-5 border-b border-slate-100 flex justify-between items-center shrink-0 bg-slate-50/50">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-blue-50 rounded-lg text-blue-600">
                  <FileText className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900 font-display">
                    Gerador de Termo de Imagem e Voz
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Contrato com base jurídica atualizada de acordo com a LGPD
                  </p>
                </div>
              </div>
              <button 
                onClick={() => setSelectedTermStudent(null)} 
                className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-400 hover:text-slate-600 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Split screen content */}
            <div className="flex-1 flex flex-col md:flex-row overflow-hidden bg-slate-50/50">
              {/* Left Column: Form Editor */}
              <div className="w-full md:w-5/12 p-5 border-r border-slate-100 overflow-y-auto bg-white space-y-4">
                <div className="border-b border-slate-100 pb-3">
                  <h4 className="text-xs font-extrabold text-slate-800 uppercase tracking-wider">
                    Editar Dados do Contrato
                  </h4>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Preencha os campos abaixo para atualizar o documento dinamicamente.
                  </p>
                </div>

                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Nacionalidade</label>
                      <input
                        type="text"
                        value={termNationality}
                        onChange={e => setTermNationality(e.target.value)}
                        placeholder="Ex: brasileiro(a)"
                        className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg text-xs focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Estado Civil</label>
                      <input
                        type="text"
                        value={termMaritalStatus}
                        onChange={e => setTermMaritalStatus(e.target.value)}
                        placeholder="Ex: solteiro(a)"
                        className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg text-xs focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all"
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                      RG {selectedTermStudent.isUnderage ? "do Responsável" : "do Aluno"}
                    </label>
                    <input
                      type="text"
                      value={termRg}
                      onChange={e => setTermRg(e.target.value)}
                      placeholder="Digite o RG para preencher o campo"
                      className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg text-xs focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Instituição / Razão Social</label>
                    <input
                      type="text"
                      value={termCompany}
                      onChange={e => setTermCompany(e.target.value)}
                      placeholder="Nome completo da instituição"
                      className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg text-xs focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">CNPJ Instituição</label>
                      <input
                        type="text"
                        value={termCnpj}
                        onChange={e => setTermCnpj(e.target.value)}
                        placeholder="CNPJ"
                        className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg text-xs focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Prazo de Uso</label>
                      <input
                        type="text"
                        value={termDuration}
                        onChange={e => setTermDuration(e.target.value)}
                        placeholder="Ex: tempo indeterminado"
                        className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg text-xs focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all"
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Endereço da Sede</label>
                    <input
                      type="text"
                      value={termCompanyAddress}
                      onChange={e => setTermCompanyAddress(e.target.value)}
                      placeholder="Endereço físico"
                      className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg text-xs focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">E-mail de Contato LGPD</label>
                    <input
                      type="email"
                      value={termLgpdEmail}
                      onChange={e => setTermLgpdEmail(e.target.value)}
                      placeholder="Encarregado de dados"
                      className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg text-xs focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Cidade do Foro</label>
                      <input
                        type="text"
                        value={termForoCity}
                        onChange={e => setTermForoCity(e.target.value)}
                        className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg text-xs focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">UF do Foro</label>
                      <input
                        type="text"
                        value={termForoState}
                        onChange={e => setTermForoState(e.target.value)}
                        className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg text-xs focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all"
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Right Column: Immersive Document Preview */}
              <div className="w-full md:w-7/12 p-6 overflow-y-auto flex-1 bg-slate-100/60 flex justify-center">
                <div className="bg-white border border-slate-200 rounded-xl p-8 shadow-sm font-serif text-[11px] text-slate-800 leading-relaxed text-justify max-w-prose w-full my-auto">
                  <div className="text-center mb-6 border-b-2 border-slate-800 pb-4">
                    <h4 className="font-bold text-xs uppercase tracking-wide">SISTEMA DE CONTROLE DE PRESENÇA E CURSOS</h4>
                    <p className="text-[9px] text-slate-500 tracking-wider mt-1 uppercase">Termo de Consentimento Livre e Esclarecido</p>
                  </div>
                  
                  <h5 className="text-center font-bold text-[11px] uppercase my-4 tracking-wide text-slate-900">
                    TERMO DE AUTORIZAÇÃO E CESSÃO DE DIREITO DE USO DE IMAGEM E VOZ
                  </h5>
                  
                  {getTermText(selectedTermStudent).split("\n\n").slice(1).map((para, idx) => (
                    <p key={idx} className="mb-3 text-slate-700 leading-relaxed whitespace-pre-wrap">
                      {para}
                    </p>
                  ))}
                  
                  <div className="mt-8 flex flex-col items-center">
                    <div className="border-t border-slate-400 w-64 text-center pt-2 mt-4 text-[10px] text-slate-600">
                      <strong>{selectedTermStudent.isUnderage ? (selectedTermStudent.guardianName || "Responsável Legal") : selectedTermStudent.name}</strong><br/>
                      Autorizador / Responsável Legal
                    </div>
                    <div className="mt-4 text-[9px] text-slate-400 text-center">
                      Código de Autenticação Interno: IMG-{selectedTermStudent.registrationNumber}-{Date.now().toString().slice(-4)}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="p-4 border-t border-slate-150 flex justify-between items-center bg-slate-50 shrink-0">
              <button
                onClick={handleCopyTerm}
                className="flex items-center gap-1.5 px-4 py-2 border border-slate-200 hover:bg-white text-slate-700 rounded-xl text-xs font-semibold transition-colors shadow-3xs"
              >
                <Copy className="w-4 h-4 text-slate-500" /> Copiar Texto
              </button>
              
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedTermStudent(null)}
                  className="px-4 py-2 border border-slate-200 hover:bg-white text-slate-700 rounded-xl text-xs font-semibold transition-colors shadow-3xs"
                >
                  Fechar
                </button>
                <button
                  type="button"
                  onClick={handlePrintTerm}
                  className="flex items-center gap-1.5 px-3.5 py-2 border border-slate-200 hover:bg-white text-slate-700 rounded-xl text-xs font-semibold transition-colors shadow-3xs"
                  title="Abrir diálogo de impressão do navegador"
                >
                  <Printer className="w-4 h-4 text-slate-400" /> Imprimir
                </button>
                <button
                  type="button"
                  onClick={handleDownloadPdf}
                  className="flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition-colors shadow-sm"
                >
                  <Download className="w-4 h-4" /> Baixar PDF
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
