import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { ArrowLeft, Download, FileText, Users, User } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { toast } from 'sonner';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const Reports = () => {
  const navigate = useNavigate();
  const [classrooms, setClassrooms] = useState([]);
  const [students, setStudents] = useState([]);
  const [selectedClassroom, setSelectedClassroom] = useState('');
  const [selectedStudent, setSelectedStudent] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchClassrooms();
    fetchStudents();
  }, []);

  const fetchClassrooms = async () => {
    try {
      const response = await axios.get(`${API}/classrooms`);
      setClassrooms(response.data);
    } catch (error) {
      console.error('Sınıflar yüklenirken hata:', error);
    }
  };

  const fetchStudents = async () => {
    try {
      const response = await axios.get(`${API}/students`);
      setStudents(response.data);
    } catch (error) {
      console.error('Öğrenciler yüklenirken hata:', error);
    }
  };

  const downloadPDF = async (endpoint, filename) => {
    setLoading(true);
    try {
      const response = await axios.get(endpoint, {
        responseType: 'blob'
      });
      
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', filename);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      
      toast.success('PDF başarıyla indirildi');
    } catch (error) {
      console.error('PDF indirilirken hata:', error);
      toast.error('PDF indirilemedi');
    } finally {
      setLoading(false);
    }
  };

  const handlePlusMinusReport = () => {
    const classroom = classrooms.find(c => c.id === selectedClassroom);
    const classroomName = classroom ? classroom.name : 'Tum_Siniflar';
    const endpoint = (selectedClassroom && selectedClassroom !== 'all')
      ? `${API}/reports/plus-minus?classroom_id=${selectedClassroom}`
      : `${API}/reports/plus-minus`;
    downloadPDF(endpoint, `arti_eksi_${classroomName}.pdf`);
  };

  const handleGradesReport = () => {
    const classroom = classrooms.find(c => c.id === selectedClassroom);
    const classroomName = classroom ? classroom.name : 'Tum_Siniflar';
    const endpoint = (selectedClassroom && selectedClassroom !== 'all')
      ? `${API}/reports/grades?classroom_id=${selectedClassroom}`
      : `${API}/reports/grades`;
    downloadPDF(endpoint, `not_listesi_${classroomName}.pdf`);
  };

  const handleStudentDetailReport = () => {
    if (!selectedStudent) {
      toast.error('Lütfen bir öğrenci seçin');
      return;
    }
    const student = students.find(s => s.id === selectedStudent);
    const studentName = student ? student.name.replace(/\s+/g, '_') : 'ogrenci';
    downloadPDF(
      `${API}/reports/student-detail?student_id=${selectedStudent}`,
      `ogrenci_detay_${studentName}.pdf`
    );
  };

  const handleCounselingReport = () => {
    const classroom = classrooms.find(c => c.id === selectedClassroom);
    const classroomName = classroom ? classroom.name : 'Tum_Siniflar';
    const endpoint = (selectedClassroom && selectedClassroom !== 'all')
      ? `${API}/reports/counseling?classroom_id=${selectedClassroom}`
      : `${API}/reports/counseling`;
    downloadPDF(endpoint, `gorusme_kayitlari_${classroomName}.pdf`);
  };

  // Excel download handlers
  const handlePlusMinusExcel = () => {
    const classroom = classrooms.find(c => c.id === selectedClassroom);
    const classroomName = classroom ? classroom.name : 'Tum_Siniflar';
    const endpoint = (selectedClassroom && selectedClassroom !== 'all')
      ? `${API}/reports/excel/plus-minus?classroom_id=${selectedClassroom}`
      : `${API}/reports/excel/plus-minus`;
    downloadPDF(endpoint, `arti_eksi_${classroomName}.xlsx`);
  };

  const handleGradesExcel = () => {
    const classroom = classrooms.find(c => c.id === selectedClassroom);
    const classroomName = classroom ? classroom.name : 'Tum_Siniflar';
    const endpoint = (selectedClassroom && selectedClassroom !== 'all')
      ? `${API}/reports/excel/grades?classroom_id=${selectedClassroom}`
      : `${API}/reports/excel/grades`;
    downloadPDF(endpoint, `not_listesi_${classroomName}.xlsx`);
  };

  const handleCounselingExcel = () => {
    const classroom = classrooms.find(c => c.id === selectedClassroom);
    const classroomName = classroom ? classroom.name : 'Tum_Siniflar';
    const endpoint = (selectedClassroom && selectedClassroom !== 'all')
      ? `${API}/reports/excel/counseling?classroom_id=${selectedClassroom}`
      : `${API}/reports/excel/counseling`;
    downloadPDF(endpoint, `gorusme_kayitlari_${classroomName}.xlsx`);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-cyan-50 via-blue-50 to-emerald-50">
      <div className="app-container py-8">
        <div className="flex items-center gap-4 mb-8">
          <Button
            onClick={() => navigate('/')}
            variant="outline"
            data-testid="back-button"
            className="rounded-xl"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Ana Sayfa
          </Button>
          <div>
            <h1 className="text-4xl lg:text-5xl font-bold" style={{
              background: 'linear-gradient(135deg, #0891b2 0%, #059669 100%)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              backgroundClip: 'text'
            }}>
              PDF Çıktı
            </h1>
            <p className="text-slate-500 text-sm mt-1">Raporları PDF olarak indirin</p>
          </div>
        </div>

        <Tabs defaultValue="class" className="w-full">
          <TabsList className="grid w-full grid-cols-2 mb-6 bg-white/80 backdrop-blur-sm">
            <TabsTrigger value="class" data-testid="class-reports-tab">
              <Users className="w-4 h-4 mr-2" />
              Sınıf Bazlı Raporlar
            </TabsTrigger>
            <TabsTrigger value="student" data-testid="student-reports-tab">
              <User className="w-4 h-4 mr-2" />
              Öğrenci Bazlı Rapor
            </TabsTrigger>
          </TabsList>

          <TabsContent value="class">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {/* Plus/Minus Report Card */}
              <div className="bg-white/80 backdrop-blur-sm rounded-2xl p-8 shadow-xl border border-white/50">
                <div className="flex items-center gap-4 mb-6">
                  <div className="w-16 h-16 rounded-xl bg-gradient-to-br from-cyan-500 to-blue-500 flex items-center justify-center">
                    <FileText className="w-8 h-8 text-white" />
                  </div>
                  <div>
                    <h3 className="text-2xl font-bold text-slate-800">Artı/Eksi Listesi</h3>
                    <p className="text-slate-500 text-sm">Öğrenci puan durumları</p>
                  </div>
                </div>

                <div className="space-y-4">
                  <div>
                    <Label htmlFor="classroom-plus-minus">Sınıf Seçin</Label>
                    <Select value={selectedClassroom || "all"} onValueChange={setSelectedClassroom}>
                      <SelectTrigger data-testid="classroom-select-plus-minus">
                        <SelectValue placeholder="Tüm Sınıflar" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">Tüm Sınıflar</SelectItem>
                        {classrooms.map((classroom) => (
                          <SelectItem key={classroom.id} value={classroom.id}>
                            {classroom.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="flex gap-2">
                    <Button
                      onClick={handlePlusMinusReport}
                      disabled={loading}
                      data-testid="download-plus-minus-pdf"
                      className="flex-1 rounded-xl bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-700 hover:to-blue-700"
                    >
                      <Download className="w-4 h-4 mr-2" />
                      PDF
                    </Button>
                    <Button
                      onClick={handlePlusMinusExcel}
                      disabled={loading}
                      data-testid="download-plus-minus-excel"
                      className="flex-1 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700"
                    >
                      <Download className="w-4 h-4 mr-2" />
                      Excel
                    </Button>
                  </div>
                </div>
              </div>

              {/* Grades Report Card */}
              <div className="bg-white/80 backdrop-blur-sm rounded-2xl p-8 shadow-xl border border-white/50">
                <div className="flex items-center gap-4 mb-6">
                  <div className="w-16 h-16 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-500 flex items-center justify-center">
                    <FileText className="w-8 h-8 text-white" />
                  </div>
                  <div>
                    <h3 className="text-2xl font-bold text-slate-800">Not Listesi</h3>
                    <p className="text-slate-500 text-sm">Öğrenci notları ve ortalamaları</p>
                  </div>
                </div>

                <div className="space-y-4">
                  <div>
                    <Label htmlFor="classroom-grades">Sınıf Seçin</Label>
                    <Select value={selectedClassroom || "all"} onValueChange={setSelectedClassroom}>
                      <SelectTrigger data-testid="classroom-select-grades">
                        <SelectValue placeholder="Tüm Sınıflar" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">Tüm Sınıflar</SelectItem>
                        {classrooms.map((classroom) => (
                          <SelectItem key={classroom.id} value={classroom.id}>
                            {classroom.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="flex gap-2">
                    <Button
                      onClick={handleGradesReport}
                      disabled={loading}
                      data-testid="download-grades-pdf"
                      className="flex-1 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700"
                    >
                      <Download className="w-4 h-4 mr-2" />
                      PDF
                    </Button>
                    <Button
                      onClick={handleGradesExcel}
                      disabled={loading}
                      data-testid="download-grades-excel"
                      className="flex-1 rounded-xl bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700"
                    >
                      <Download className="w-4 h-4 mr-2" />
                      Excel
                    </Button>
                  </div>
                </div>
              </div>

              {/* Counseling Report Card */}
              <div className="bg-white/80 backdrop-blur-sm rounded-2xl p-8 shadow-xl border border-white/50">
                <div className="flex items-center gap-4 mb-6">
                  <div className="w-16 h-16 rounded-xl bg-gradient-to-br from-blue-500 to-purple-500 flex items-center justify-center">
                    <FileText className="w-8 h-8 text-white" />
                  </div>
                  <div>
                    <h3 className="text-2xl font-bold text-slate-800">Görüşme Kayıtları</h3>
                    <p className="text-slate-500 text-sm">Öğrenci ve veli görüşmeleri</p>
                  </div>
                </div>

                <div className="space-y-4">
                  <div>
                    <Label htmlFor="classroom-counseling">Sınıf Seçin</Label>
                    <Select value={selectedClassroom || "all"} onValueChange={setSelectedClassroom}>
                      <SelectTrigger data-testid="classroom-select-counseling">
                        <SelectValue placeholder="Tüm Sınıflar" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">Tüm Sınıflar</SelectItem>
                        {classrooms.map((classroom) => (
                          <SelectItem key={classroom.id} value={classroom.id}>
                            {classroom.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="flex gap-2">
                    <Button
                      onClick={handleCounselingReport}
                      disabled={loading}
                      data-testid="download-counseling-pdf"
                      className="flex-1 rounded-xl bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700"
                    >
                      <Download className="w-4 h-4 mr-2" />
                      PDF
                    </Button>
                    <Button
                      onClick={handleCounselingExcel}
                      disabled={loading}
                      data-testid="download-counseling-excel"
                      className="flex-1 rounded-xl bg-gradient-to-r from-orange-600 to-red-600 hover:from-orange-700 hover:to-red-700"
                    >
                      <Download className="w-4 h-4 mr-2" />
                      Excel
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="student">
            <div className="max-w-2xl mx-auto">
              <div className="bg-white/80 backdrop-blur-sm rounded-2xl p-8 shadow-xl border border-white/50">
                <div className="flex items-center gap-4 mb-6">
                  <div className="w-16 h-16 rounded-xl bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center">
                    <User className="w-8 h-8 text-white" />
                  </div>
                  <div>
                    <h3 className="text-2xl font-bold text-slate-800">Öğrenci Detay Raporu</h3>
                    <p className="text-slate-500 text-sm">Öğrenci ve veli görüşme notları</p>
                  </div>
                </div>

                <div className="space-y-4">
                  <div>
                    <Label htmlFor="student-select">Öğrenci Seçin</Label>
                    <Select value={selectedStudent} onValueChange={setSelectedStudent}>
                      <SelectTrigger data-testid="student-select-report">
                        <SelectValue placeholder="Öğrenci seçin" />
                      </SelectTrigger>
                      <SelectContent>
                        {students.map((student) => (
                          <SelectItem key={student.id} value={student.id}>
                            {student.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="bg-blue-50 border border-blue-200 rounded-xl p-4">
                    <p className="text-sm text-blue-800">
                      <strong>Not:</strong> Bu rapor öğrenci görüşmeleri ve veli görüşmeleri olmak üzere iki sütun halinde görüşme notlarını içerir.
                    </p>
                  </div>

                  <Button
                    onClick={handleStudentDetailReport}
                    disabled={loading || !selectedStudent}
                    data-testid="download-student-detail-button"
                    className="w-full rounded-xl bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700"
                  >
                    <Download className="w-4 h-4 mr-2" />
                    {loading ? 'İndiriliyor...' : 'PDF İndir'}
                  </Button>
                </div>
              </div>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
};

export default Reports;
