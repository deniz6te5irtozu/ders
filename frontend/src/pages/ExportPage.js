import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, FileText, Download } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import { api } from '@/utils/api';
import jsPDF from 'jspdf';
import 'jspdf-autotable';
import * as XLSX from 'xlsx';

export default function ExportPage() {
  const navigate = useNavigate();
  const [exportType, setExportType] = useState('class'); // 'class' or 'student'
  const [fileFormat, setFileFormat] = useState('pdf'); // 'pdf' or 'excel'
  const [classes, setClasses] = useState([]);
  const [students, setStudents] = useState([]);
  const [selectedClass, setSelectedClass] = useState(null);
  const [selectedSection, setSelectedSection] = useState(null);
  const [selectedStudent, setSelectedStudent] = useState(null);

  useEffect(() => {
    loadClasses();
    loadStudents();
  }, []);

  const loadClasses = async () => {
    try {
      const data = await api.get('/classes');
      setClasses(data);
    } catch (error) {
      toast.error('Sınıflar yüklenemedi');
    }
  };

  const loadStudents = async () => {
    try {
      const data = await api.get('/students');
      setStudents(data);
    } catch (error) {
      toast.error('Öğrenciler yüklenemedi');
    }
  };

  const exportClassData = async () => {
    if (!selectedClass || !selectedSection) {
      toast.error('Lütfen sınıf ve şube seçin');
      return;
    }

    try {
      const data = await api.post('/export/class-data', null, {
        params: { class_name: selectedClass, section: selectedSection }
      });
      const url = `${process.env.REACT_APP_BACKEND_URL}/api/export/class-data?class_name=${selectedClass}&section=${selectedSection}`;
      const response = await fetch(url, { method: 'POST' });
      const classData = await response.json();

      if (fileFormat === 'pdf') {
        generateClassPDF(classData);
      } else {
        generateClassExcel(classData);
      }
      toast.success('Çıktı oluşturuldu');
    } catch (error) {
      toast.error('Veri alınamadı');
    }
  };

  const exportStudentData = async () => {
    if (!selectedStudent) {
      toast.error('Lütfen öğrenci seçin');
      return;
    }

    try {
      const url = `${process.env.REACT_APP_BACKEND_URL}/api/export/student-data?student_id=${selectedStudent}`;
      const response = await fetch(url, { method: 'POST' });
      const studentData = await response.json();

      if (fileFormat === 'pdf') {
        generateStudentPDF(studentData);
      } else {
        generateStudentExcel(studentData);
      }
      toast.success('Çıktı oluşturuldu');
    } catch (error) {
      toast.error('Veri alınamadı');
    }
  };

  const generateClassPDF = (data) => {
    const doc = new jsPDF();
    doc.text(`${selectedClass}/${selectedSection} Sinif Raporu`, 14, 15);
    
    const tableData = data.map(item => [
      item.student.full_name,
      item.student.school_number,
      item.grade?.average?.toFixed(2) || '0.00',
      item.plusminus?.plus || 0,
      item.plusminus?.minus || 0,
      (item.plusminus?.plus || 0) - (item.plusminus?.minus || 0)
    ]);

    doc.autoTable({
      head: [['Ad Soyad', 'Okul No', 'Ortalama', 'Arti', 'Eksi', 'Toplam']],
      body: tableData,
      startY: 25
    });

    doc.save(`${selectedClass}_${selectedSection}_rapor.pdf`);
  };

  const generateClassExcel = (data) => {
    const excelData = data.map(item => ({
      'Ad Soyad': item.student.full_name,
      'Okul No': item.student.school_number,
      'Sinif': item.student.class_name,
      'Sube': item.student.section,
      'Ortalama': item.grade?.average?.toFixed(2) || '0.00',
      'Arti': item.plusminus?.plus || 0,
      'Eksi': item.plusminus?.minus || 0,
      'Toplam': (item.plusminus?.plus || 0) - (item.plusminus?.minus || 0)
    }));

    const ws = XLSX.utils.json_to_sheet(excelData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Sinif Raporu');
    XLSX.writeFile(wb, `${selectedClass}_${selectedSection}_rapor.xlsx`);
  };

  const generateStudentPDF = (data) => {
    const doc = new jsPDF();
    const student = data.student;
    
    doc.setFontSize(16);
    doc.text('Ogrenci Raporu', 14, 15);
    
    doc.setFontSize(12);
    doc.text(`Ad Soyad: ${student.full_name}`, 14, 30);
    doc.text(`Okul No: ${student.school_number}`, 14, 40);
    doc.text(`Sinif: ${student.class_name}/${student.section}`, 14, 50);
    doc.text(`Telefon: ${student.phone || '-'}`, 14, 60);
    doc.text(`Veli: ${student.parent_name || '-'}`, 14, 70);
    doc.text(`Veli Tel: ${student.parent_phone || '-'}`, 14, 80);
    
    if (data.grade) {
      doc.text('Notlar:', 14, 95);
      doc.text(`Ortalama: ${data.grade.average?.toFixed(2) || '0.00'}`, 14, 105);
    }
    
    if (data.plusminus) {
      doc.text('Arti/Eksi:', 14, 120);
      doc.text(`Arti: ${data.plusminus.plus || 0}`, 14, 130);
      doc.text(`Eksi: ${data.plusminus.minus || 0}`, 14, 140);
    }

    doc.save(`${student.full_name}_rapor.pdf`);
  };

  const generateStudentExcel = (data) => {
    const student = data.student;
    const excelData = [{
      'Ad Soyad': student.full_name,
      'Okul No': student.school_number,
      'Sinif': student.class_name,
      'Sube': student.section,
      'Telefon': student.phone || '-',
      'Veli Adi': student.parent_name || '-',
      'Veli Tel': student.parent_phone || '-',
      'Ortalama': data.grade?.average?.toFixed(2) || '0.00',
      'Arti': data.plusminus?.plus || 0,
      'Eksi': data.plusminus?.minus || 0
    }];

    const ws = XLSX.utils.json_to_sheet(excelData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Ogrenci Raporu');
    XLSX.writeFile(wb, `${student.full_name}_rapor.xlsx`);
  };

  const uniqueClasses = [...new Set(classes.map(c => c.name))];
  const sectionsForClass = classes.filter(c => c.name === selectedClass).map(c => c.section);

  return (
    <div data-testid="export-page" className="min-h-screen p-6 sm:p-8">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="flex items-center gap-4 mb-8">
          <Button data-testid="back-btn" variant="outline" size="icon" onClick={() => navigate('/')}>
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <div>
            <h1 className="text-3xl sm:text-4xl font-bold gradient-text">Yazdır</h1>
            <p className="text-gray-600 mt-1">PDF ve Excel çıktıları alın</p>
          </div>
        </div>

        <Card className="p-6 space-y-6">
          {/* Export Type */}
          <div>
            <Label className="text-base font-semibold mb-3 block">Çıktı Türü</Label>
            <RadioGroup value={exportType} onValueChange={setExportType}>
              <div className="flex items-center space-x-2">
                <RadioGroupItem data-testid="class-export-radio" value="class" id="class" />
                <Label htmlFor="class">Sınıf Bazlı</Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem data-testid="student-export-radio" value="student" id="student" />
                <Label htmlFor="student">Öğrenci Bazlı</Label>
              </div>
            </RadioGroup>
          </div>

          {/* File Format */}
          <div>
            <Label className="text-base font-semibold mb-3 block">Dosya Formatı</Label>
            <RadioGroup value={fileFormat} onValueChange={setFileFormat}>
              <div className="flex items-center space-x-2">
                <RadioGroupItem data-testid="pdf-format-radio" value="pdf" id="pdf" />
                <Label htmlFor="pdf">PDF</Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem data-testid="excel-format-radio" value="excel" id="excel" />
                <Label htmlFor="excel">Excel</Label>
              </div>
            </RadioGroup>
          </div>

          {/* Class Based Export */}
          {exportType === 'class' && (
            <div className="space-y-4">
              <div>
                <Label>Sınıf Seçin</Label>
                <Select value={selectedClass} onValueChange={setSelectedClass}>
                  <SelectTrigger data-testid="export-class-select">
                    <SelectValue placeholder="Sınıf seçin" />
                  </SelectTrigger>
                  <SelectContent>
                    {uniqueClasses.map((className) => (
                      <SelectItem key={className} value={className}>{className}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Şube Seçin</Label>
                <Select value={selectedSection} onValueChange={setSelectedSection} disabled={!selectedClass}>
                  <SelectTrigger data-testid="export-section-select">
                    <SelectValue placeholder="Şube seçin" />
                  </SelectTrigger>
                  <SelectContent>
                    {sectionsForClass.map((section) => (
                      <SelectItem key={section} value={section}>{section}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <Button data-testid="export-class-btn" className="w-full" onClick={exportClassData}>
                <Download className="w-5 h-5 mr-2" />
                Sınıf Raporunu İndir
              </Button>
            </div>
          )}

          {/* Student Based Export */}
          {exportType === 'student' && (
            <div className="space-y-4">
              <div>
                <Label>Öğrenci Seçin</Label>
                <Select value={selectedStudent} onValueChange={setSelectedStudent}>
                  <SelectTrigger data-testid="export-student-select">
                    <SelectValue placeholder="Öğrenci seçin" />
                  </SelectTrigger>
                  <SelectContent>
                    {students.map((student) => (
                      <SelectItem key={student.id} value={student.id}>
                        {student.full_name} - {student.class_name}/{student.section}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <Button data-testid="export-student-btn" className="w-full" onClick={exportStudentData}>
                <Download className="w-5 h-5 mr-2" />
                Öğrenci Raporunu İndir
              </Button>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}