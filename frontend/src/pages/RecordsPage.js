import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { ArrowLeft, Plus, Edit, Upload, X, Users, User } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { toast } from 'sonner';
import { api } from '@/utils/api';

export default function RecordsPage() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('add');
  const [recordType, setRecordType] = useState('class'); // 'class' or 'student'
  const [showClassDialog, setShowClassDialog] = useState(false);
  const [showStudentDialog, setShowStudentDialog] = useState(false);
  const [showExcelDialog, setShowExcelDialog] = useState(false);
  const [showEditDialog, setShowEditDialog] = useState(false);
  const [selectedClassForDelete, setSelectedClassForDelete] = useState(null);
  const [deleteMode, setDeleteMode] = useState(null); // 'class' or 'student'
  
  const [classes, setClasses] = useState([]);
  const [students, setStudents] = useState([]);
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [excelFile, setExcelFile] = useState(null);
  
  const [classForm, setClassForm] = useState({ name: '', section: '' });
  const [studentForm, setStudentForm] = useState({
    school_number: '',
    full_name: '',
    class_name: '',
    section: '',
    phone: '',
    parent_name: '',
    parent_phone: '',
    parent_job: ''
  });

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

  const handleAddClass = async () => {
    if (!classForm.name || !classForm.section) {
      toast.error('Lütfen tüm alanları doldurun');
      return;
    }
    try {
      await api.post('/classes', classForm);
      toast.success('Sınıf eklendi');
      setShowClassDialog(false);
      setClassForm({ name: '', section: '' });
      loadClasses();
    } catch (error) {
      toast.error('Sınıf eklenemedi');
    }
  };

  const handleAddStudent = async () => {
    if (!studentForm.school_number || !studentForm.full_name || !studentForm.class_name || !studentForm.section) {
      toast.error('Lütfen zorunlu alanları doldurun');
      return;
    }
    try {
      await api.post('/students', studentForm);
      toast.success('Öğrenci eklendi');
      setShowStudentDialog(false);
      setStudentForm({
        school_number: '',
        full_name: '',
        class_name: '',
        section: '',
        phone: '',
        parent_name: '',
        parent_phone: '',
        parent_job: ''
      });
      loadStudents();
    } catch (error) {
      toast.error('Öğrenci eklenemedi');
    }
  };

  const handleUpdateStudent = async () => {
    try {
      await api.put(`/students/${selectedStudent.id}`, studentForm);
      toast.success('Öğrenci güncellendi');
      setShowEditDialog(false);
      setSelectedStudent(null);
      loadStudents();
    } catch (error) {
      toast.error('Öğrenci güncellenemedi');
    }
  };

  const handleExcelUpload = async () => {
    if (!excelFile) {
      toast.error('Lütfen bir dosya seçin');
      return;
    }
    try {
      const formData = new FormData();
      formData.append('file', excelFile);
      await api.uploadFile('/students/import-excel', formData);
      toast.success('Excel dosyası başarıyla yüklendi');
      setShowExcelDialog(false);
      setExcelFile(null);
      loadStudents();
    } catch (error) {
      toast.error('Excel dosyası yüklenemedi');
    }
  };

  const openEditDialog = (student) => {
    setSelectedStudent(student);
    setStudentForm({
      school_number: student.school_number,
      full_name: student.full_name,
      class_name: student.class_name,
      section: student.section,
      phone: student.phone || '',
      parent_name: student.parent_name || '',
      parent_phone: student.parent_phone || '',
      parent_job: student.parent_job || ''
    });
    setShowEditDialog(true);
  };

  const handleDeleteStudent = async (studentId, studentName) => {
    if (window.confirm(`${studentName} adlı öğrenciyi silmek istediğinizden emin misiniz?\n\nAŞAĞIDAKİ TÜM BİLGİLER SİLİNECEKTİR:\n• Öğrenci temel bilgileri\n• Tüm ders notları\n• Tüm ödev değerlendirmeleri\n• Tüm artı/eksi puanları\n• Tüm görüşme kayıtları\n\nBu işlem geri alınamaz!`)) {
      try {
        await api.delete(`/students/${studentId}`);
        toast.success('Öğrenci ve tüm kayıtları silindi');
        
        // Listeyi güncelle
        await loadStudents();
        
        // Eğer sınıf seçiliyse, o sınıfın öğrencilerini de güncelle
        if (selectedClassForDelete) {
          const updatedStudents = students.filter(s => s.id !== studentId);
          const filtered = updatedStudents.filter(
            s => s.class_name === selectedClassForDelete.name && s.section === selectedClassForDelete.section
          );
          setSelectedClassForDelete({
            ...selectedClassForDelete,
            students: filtered
          });
        }
      } catch (error) {
        toast.error('Öğrenci silinemedi');
      }
    }
  };

  const handleDeleteClass = async (className, section) => {
    const classStudents = students.filter(s => s.class_name === className && s.section === section);
    const studentCount = classStudents.length;
    
    if (window.confirm(`${className}/${section} sınıfını silmek istediğinizden emin misiniz?\n\nSİLİNECEK VERİLER:\n• Sınıf kaydı\n• ${studentCount} öğrenci\n• Tüm öğrencilerin notları\n• Tüm öğrencilerin ödev değerlendirmeleri\n• Tüm öğrencilerin artı/eksi puanları\n• Tüm öğrencilerin görüşme kayıtları\n\nBu işlem geri alınamaz!`)) {
      try {
        // Önce tüm öğrencileri sil
        for (const student of classStudents) {
          await api.delete(`/students/${student.id}`);
        }
        
        // Sonra sınıfı sil
        const classToDelete = classes.find(c => c.name === className && c.section === section);
        if (classToDelete) {
          await api.delete(`/classes/${classToDelete.id}`);
        }
        
        toast.success(`${className}/${section} sınıfı ve ${studentCount} öğrenci silindi`);
        
        // Listeleri güncelle
        await loadClasses();
        await loadStudents();
        setSelectedClassForDelete(null);
        setDeleteMode(null);
      } catch (error) {
        toast.error('Sınıf silinemedi');
      }
    }
  };

  return (
    <div data-testid="records-page" className="min-h-screen p-6 sm:p-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex items-center gap-4 mb-8">
          <Button data-testid="back-btn" variant="outline" size="icon" onClick={() => navigate('/')}>
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <div>
            <h1 className="text-3xl sm:text-4xl font-bold gradient-text">Kayıt İşlemleri</h1>
            <p className="text-gray-600 mt-1">Öğrenci ve sınıf kayıtlarını yönetin</p>
          </div>
        </div>

        {/* Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full max-w-2xl grid-cols-3 mb-6">
            <TabsTrigger data-testid="yeni-kayit-ekle-tab" value="add">Yeni Kayıt Ekle</TabsTrigger>
            <TabsTrigger data-testid="kayit-duzenle-tab" value="edit">Kayıt Düzenle</TabsTrigger>
            <TabsTrigger data-testid="kayit-sil-tab" value="delete">Kayıt Sil</TabsTrigger>
          </TabsList>

          {/* Add Tab */}
          <TabsContent value="add">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <Card data-testid="sinif-ekle-card" className="p-6 card-hover cursor-pointer" onClick={() => {
                setRecordType('class');
                setShowClassDialog(true);
              }}>
                <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-teal-500 to-teal-600 flex items-center justify-center mb-4">
                  <Plus className="w-6 h-6 text-white" />
                </div>
                <h3 className="text-xl font-bold mb-2">Sınıf Ekle</h3>
                <p className="text-sm text-gray-600">Yeni sınıf ve şube ekleyin</p>
              </Card>

              <Card data-testid="ogrenci-ekle-card" className="p-6 card-hover cursor-pointer" onClick={() => {
                setRecordType('student');
                setShowStudentDialog(true);
              }}>
                <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-purple-500 to-purple-600 flex items-center justify-center mb-4">
                  <Plus className="w-6 h-6 text-white" />
                </div>
                <h3 className="text-xl font-bold mb-2">Öğrenci Ekle</h3>
                <p className="text-sm text-gray-600">Yeni öğrenci kaydı oluşturun</p>
              </Card>

              <Card data-testid="excelden-aktar-card" className="p-6 card-hover cursor-pointer" onClick={() => setShowExcelDialog(true)}>
                <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-orange-500 to-orange-600 flex items-center justify-center mb-4">
                  <Upload className="w-6 h-6 text-white" />
                </div>
                <h3 className="text-xl font-bold mb-2">Excel'den Aktar</h3>
                <p className="text-sm text-gray-600">Toplu öğrenci kaydı yapın</p>
              </Card>
            </div>
          </TabsContent>

          {/* Edit Tab */}
          <TabsContent value="edit">
            <Card className="p-6">
              <h3 className="text-xl font-bold mb-4">Öğrenci Listesi</h3>
              <div className="space-y-2 max-h-[600px] overflow-y-auto">
                {students.map((student) => (
                  <div
                    key={student.id}
                    data-testid={`student-${student.id}`}
                    className="flex items-center justify-between p-4 bg-white rounded-lg border hover:border-teal-500 transition-colors"
                  >
                    <div>
                      <Link 
                        to={`/student/${student.id}`}
                        className="font-semibold text-teal-600 hover:text-teal-700 hover:underline cursor-pointer"
                      >
                        {student.full_name}
                      </Link>
                      <p className="text-sm text-gray-600">{student.class_name}/{student.section} - {student.school_number}</p>
                    </div>
                    <div className="flex gap-2">
                      <Button data-testid={`edit-student-${student.id}`} size="sm" onClick={() => openEditDialog(student)}>
                        <Edit className="w-4 h-4 mr-2" />
                        Düzenle
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          </TabsContent>

          {/* Delete Tab */}
          <TabsContent value="delete">
            <Card className="p-6">
              <h3 className="text-xl font-bold mb-4">Kayıt Silme</h3>
              <p className="text-sm text-gray-600 mb-6">Sınıf veya öğrenci bazlı silme işlemi yapabilirsiniz. Silinen kayıtlar geri getirilemez.</p>
              
              {!deleteMode ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <Card 
                    data-testid="delete-class-option"
                    className="p-8 cursor-pointer card-hover border-2 hover:border-red-500"
                    onClick={() => setDeleteMode('class')}
                  >
                    <div className="text-center">
                      <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-gradient-to-br from-red-500 to-red-600 flex items-center justify-center">
                        <Users className="w-8 h-8 text-white" />
                      </div>
                      <h4 className="text-2xl font-bold mb-2">Sınıf Sil</h4>
                      <p className="text-gray-600">Tüm sınıfı ve içindeki öğrencileri sil</p>
                    </div>
                  </Card>

                  <Card 
                    data-testid="delete-student-option"
                    className="p-8 cursor-pointer card-hover border-2 hover:border-orange-500"
                    onClick={() => setDeleteMode('student')}
                  >
                    <div className="text-center">
                      <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-gradient-to-br from-orange-500 to-orange-600 flex items-center justify-center">
                        <User className="w-8 h-8 text-white" />
                      </div>
                      <h4 className="text-2xl font-bold mb-2">Öğrenci Sil</h4>
                      <p className="text-gray-600">Sınıftan tek bir öğrenciyi sil</p>
                    </div>
                  </Card>
                </div>
              ) : deleteMode === 'class' ? (
                <div>
                  <div className="flex items-center justify-between mb-6">
                    <h4 className="text-lg font-bold">Silinecek Sınıfı Seçin</h4>
                    <Button variant="outline" size="sm" onClick={() => {
                      setDeleteMode(null);
                      setSelectedClassForDelete(null);
                    }}>
                      Geri
                    </Button>
                  </div>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                    {[...new Set(classes.map(c => `${c.name}/${c.section}`))].map((classKey) => {
                      const [className, section] = classKey.split('/');
                      const classStudents = students.filter(s => s.class_name === className && s.section === section);
                      return (
                        <Card 
                          key={classKey}
                          data-testid={`delete-whole-class-${className}-${section}`}
                          className="p-6 cursor-pointer card-hover border-2 hover:border-red-500"
                          onClick={() => handleDeleteClass(className, section)}
                        >
                          <div className="text-center">
                            <h4 className="text-3xl font-bold mb-2">{className}/{section}</h4>
                            <p className="text-sm text-gray-600 mb-2">{classStudents.length} öğrenci</p>
                            <p className="text-xs text-red-600 font-semibold">Tüm sınıfı sil</p>
                          </div>
                        </Card>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <div>
                  <div className="flex items-center justify-between mb-6">
                    <h4 className="text-lg font-bold">Sınıf Seçin</h4>
                    <Button variant="outline" size="sm" onClick={() => {
                      setDeleteMode(null);
                      setSelectedClassForDelete(null);
                    }}>
                      Geri
                    </Button>
                  </div>
                  
                  {!selectedClassForDelete ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                      {[...new Set(classes.map(c => `${c.name}/${c.section}`))].map((classKey) => {
                        const [className, section] = classKey.split('/');
                        const classStudents = students.filter(s => s.class_name === className && s.section === section);
                        return (
                          <Card 
                            key={classKey}
                            data-testid={`delete-student-class-${className}-${section}`}
                            className="p-6 cursor-pointer card-hover border-2 hover:border-orange-500"
                            onClick={() => {
                              const filtered = students.filter(s => s.class_name === className && s.section === section);
                              setSelectedClassForDelete({ name: className, section: section, students: filtered });
                            }}
                          >
                            <div className="text-center">
                              <h4 className="text-3xl font-bold mb-2">{className}/{section}</h4>
                              <p className="text-sm text-gray-600">{classStudents.length} öğrenci</p>
                            </div>
                          </Card>
                        );
                      })}
                    </div>
                  ) : (
                    <Card className="p-6 bg-orange-50 border-orange-200">
                      <div className="flex items-center justify-between mb-4">
                        <h4 className="text-lg font-bold">{selectedClassForDelete.name}/{selectedClassForDelete.section} Sınıfı</h4>
                        <Button variant="outline" size="sm" onClick={() => setSelectedClassForDelete(null)}>
                          Kapat
                        </Button>
                      </div>
                      <div className="space-y-2 max-h-[400px] overflow-y-auto">
                        {selectedClassForDelete.students.map((student) => (
                          <div
                            key={student.id}
                            data-testid={`delete-row-${student.id}`}
                            className="flex items-center justify-between p-4 bg-white rounded-lg border"
                          >
                            <div>
                              <p className="font-semibold">{student.full_name}</p>
                              <p className="text-sm text-gray-600">{student.school_number}</p>
                            </div>
                            <Button 
                              data-testid={`confirm-delete-${student.id}`}
                              size="sm" 
                              className="bg-red-500 hover:bg-red-600 text-white"
                              onClick={() => handleDeleteStudent(student.id, student.full_name)}
                            >
                              <X className="w-4 h-4 mr-2" />
                              Sil
                            </Button>
                          </div>
                        ))}
                      </div>
                    </Card>
                  )}
                </div>
              )}
            </Card>
          </TabsContent>
        </Tabs>

        {/* Class Dialog */}
        <Dialog open={showClassDialog} onOpenChange={setShowClassDialog}>
          <DialogContent data-testid="class-dialog">
            <DialogHeader>
              <DialogTitle>Yeni Sınıf Ekle</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label>Sınıf</Label>
                <Input data-testid="class-name-input" placeholder="Örn: 9" value={classForm.name} onChange={(e) => setClassForm({...classForm, name: e.target.value})} />
              </div>
              <div>
                <Label>Şube</Label>
                <Input data-testid="class-section-input" placeholder="Örn: A" value={classForm.section} onChange={(e) => setClassForm({...classForm, section: e.target.value})} />
              </div>
              <Button data-testid="save-class-btn" className="w-full" onClick={handleAddClass}>Kaydet</Button>
            </div>
          </DialogContent>
        </Dialog>

        {/* Student Dialog */}
        <Dialog open={showStudentDialog} onOpenChange={setShowStudentDialog}>
          <DialogContent data-testid="student-dialog" className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Yeni Öğrenci Ekle</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Okul Numarası *</Label>
                  <Input data-testid="school-number-input" value={studentForm.school_number} onChange={(e) => setStudentForm({...studentForm, school_number: e.target.value})} />
                </div>
                <div>
                  <Label>Ad Soyad *</Label>
                  <Input data-testid="full-name-input" value={studentForm.full_name} onChange={(e) => setStudentForm({...studentForm, full_name: e.target.value})} />
                </div>
                <div>
                  <Label>Sınıf *</Label>
                  <Input data-testid="student-class-input" value={studentForm.class_name} onChange={(e) => setStudentForm({...studentForm, class_name: e.target.value})} />
                </div>
                <div>
                  <Label>Şube *</Label>
                  <Input data-testid="student-section-input" value={studentForm.section} onChange={(e) => setStudentForm({...studentForm, section: e.target.value})} />
                </div>
                <div>
                  <Label>Telefon</Label>
                  <Input data-testid="student-phone-input" value={studentForm.phone} onChange={(e) => setStudentForm({...studentForm, phone: e.target.value})} />
                </div>
                <div>
                  <Label>Veli Adı</Label>
                  <Input data-testid="parent-name-input" value={studentForm.parent_name} onChange={(e) => setStudentForm({...studentForm, parent_name: e.target.value})} />
                </div>
                <div>
                  <Label>Veli Telefonu</Label>
                  <Input data-testid="parent-phone-input" value={studentForm.parent_phone} onChange={(e) => setStudentForm({...studentForm, parent_phone: e.target.value})} />
                </div>
                <div>
                  <Label>Veli Mesleği</Label>
                  <Input data-testid="parent-job-input" value={studentForm.parent_job} onChange={(e) => setStudentForm({...studentForm, parent_job: e.target.value})} />
                </div>
              </div>
              <Button data-testid="save-student-btn" className="w-full" onClick={handleAddStudent}>Kaydet</Button>
            </div>
          </DialogContent>
        </Dialog>

        {/* Excel Upload Dialog */}
        <Dialog open={showExcelDialog} onOpenChange={setShowExcelDialog}>
          <DialogContent data-testid="excel-dialog">
            <DialogHeader>
              <DialogTitle>Excel'den Aktar</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label>Excel Dosyası</Label>
                <Input data-testid="excel-file-input" type="file" accept=".xlsx,.xls" onChange={(e) => setExcelFile(e.target.files[0])} />
                <p className="text-xs text-gray-500 mt-2">
                  Format: Sınıf | Okul No | Ad Soyad | Şube | Telefon | Veli Adı | Veli Tel | Meslek
                </p>
              </div>
              <Button data-testid="upload-excel-btn" className="w-full" onClick={handleExcelUpload}>Yükle</Button>
            </div>
          </DialogContent>
        </Dialog>

        {/* Edit Student Dialog */}
        <Dialog open={showEditDialog} onOpenChange={setShowEditDialog}>
          <DialogContent data-testid="edit-student-dialog" className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Öğrenci Düzenle</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Okul Numarası</Label>
                  <Input data-testid="edit-school-number" value={studentForm.school_number} onChange={(e) => setStudentForm({...studentForm, school_number: e.target.value})} />
                </div>
                <div>
                  <Label>Ad Soyad</Label>
                  <Input data-testid="edit-full-name" value={studentForm.full_name} onChange={(e) => setStudentForm({...studentForm, full_name: e.target.value})} />
                </div>
                <div>
                  <Label>Sınıf</Label>
                  <Input data-testid="edit-class-name" value={studentForm.class_name} onChange={(e) => setStudentForm({...studentForm, class_name: e.target.value})} />
                </div>
                <div>
                  <Label>Şube</Label>
                  <Input data-testid="edit-section" value={studentForm.section} onChange={(e) => setStudentForm({...studentForm, section: e.target.value})} />
                </div>
                <div>
                  <Label>Telefon</Label>
                  <Input data-testid="edit-phone" value={studentForm.phone} onChange={(e) => setStudentForm({...studentForm, phone: e.target.value})} />
                </div>
                <div>
                  <Label>Veli Adı</Label>
                  <Input data-testid="edit-parent-name" value={studentForm.parent_name} onChange={(e) => setStudentForm({...studentForm, parent_name: e.target.value})} />
                </div>
                <div>
                  <Label>Veli Telefonu</Label>
                  <Input data-testid="edit-parent-phone" value={studentForm.parent_phone} onChange={(e) => setStudentForm({...studentForm, parent_phone: e.target.value})} />
                </div>
                <div>
                  <Label>Veli Mesleği</Label>
                  <Input data-testid="edit-parent-job" value={studentForm.parent_job} onChange={(e) => setStudentForm({...studentForm, parent_job: e.target.value})} />
                </div>
              </div>
              <Button data-testid="update-student-btn" className="w-full" onClick={handleUpdateStudent}>Güncelle</Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}