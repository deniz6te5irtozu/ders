import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { ArrowLeft, Upload, Plus, Minus, Shuffle, User, UserPlus, School } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { toast } from 'sonner';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const ClassList = () => {
  const navigate = useNavigate();
  const [students, setStudents] = useState([]);
  const [classrooms, setClassrooms] = useState([]);
  const [selectedClassroom, setSelectedClassroom] = useState('all');
  const [scores, setScores] = useState({});
  const [loading, setLoading] = useState(true);
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [isAddClassroomOpen, setIsAddClassroomOpen] = useState(false);
  const [isRandomStudentOpen, setIsRandomStudentOpen] = useState(false);
  const [randomStudent, setRandomStudent] = useState(null);
  const [classroomName, setClassroomName] = useState('');
  const [formData, setFormData] = useState({
    name: '',
    school_number: '',
    classroom_id: '',
    tc_no: '',
    birth_date: '',
    parent_name: '',
    parent_occupation: '',
    parent_phone: ''
  });
  const [editingStudent, setEditingStudent] = useState(null);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);

  useEffect(() => {
    fetchClassrooms();
    fetchStudents();
    fetchScores();
  }, []);

  useEffect(() => {
    fetchStudents();
    fetchScores();
  }, [selectedClassroom]);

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
      const url = selectedClassroom === 'all' 
        ? `${API}/students` 
        : `${API}/students?classroom_id=${selectedClassroom}`;
      const response = await axios.get(url);
      setStudents(response.data);
      setLoading(false);
    } catch (error) {
      console.error('Öğrenciler yüklenirken hata:', error);
      toast.error('Öğrenciler yüklenemedi');
      setLoading(false);
    }
  };

  const fetchScores = async () => {
    try {
      const response = await axios.get(`${API}/plus-minus`);
      const scoresMap = {};
      response.data.forEach(item => {
        scoresMap[item.student_id] = item;
      });
      setScores(scoresMap);
    } catch (error) {
      console.error('Puanlar yüklenirken hata:', error);
    }
  };

  const handleFileUpload = async (event) => {
    const file = event.target.files[0];
    if (!file) return;

    const formData = new FormData();
    formData.append('file', file);

    try {
      await axios.post(`${API}/students/upload`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      toast.success('Excel dosyası başarıyla yüklendi');
      fetchStudents();
    } catch (error) {
      console.error('Excel yükleme hatası:', error);
      toast.error('Excel dosyası yüklenirken hata oluştu');
    }
  };

  const handlePlusMinus = async (studentId, value) => {
    try {
      await axios.post(`${API}/plus-minus`, {
        student_id: studentId,
        value: value
      });
      toast.success(value > 0 ? 'Artı eklendi' : 'Eksi eklendi');
      fetchScores();
    } catch (error) {
      console.error('Puan eklenirken hata:', error);
      toast.error('İşlem başarısız');
    }
  };

  const handleRandomPick = async () => {
    if (students.length === 0) {
      toast.error('Öğrenci bulunamadı');
      return;
    }

    try {
      const response = await axios.get(`${API}/students/random/pick`);
      setRandomStudent(response.data);
      setIsRandomStudentOpen(true);
      
      // Fetch current score for the random student
      const scoreResponse = await axios.get(`${API}/plus-minus/${response.data.id}`);
      setRandomStudent({
        ...response.data,
        score: scoreResponse.data
      });
    } catch (error) {
      console.error('Rastgele seçim hatası:', error);
      toast.error('Öğrenci seçilemedi');
    }
  };

  const handleRandomStudentPlusMinus = async (value) => {
    if (!randomStudent) return;
    
    try {
      await axios.post(`${API}/plus-minus`, {
        student_id: randomStudent.id,
        value: value
      });
      toast.success(value > 0 ? 'Artı eklendi' : 'Eksi eklendi');
      
      // Update score
      const scoreResponse = await axios.get(`${API}/plus-minus/${randomStudent.id}`);
      setRandomStudent({
        ...randomStudent,
        score: scoreResponse.data
      });
      
      // Refresh main list
      fetchScores();
    } catch (error) {
      console.error('Puan eklenirken hata:', error);
      toast.error('İşlem başarısız');
    }
  };

  const handleAddStudent = async (e) => {
    e.preventDefault();
    
    if (!formData.name) {
      toast.error('Öğrenci adı zorunludur');
      return;
    }

    try {
      await axios.post(`${API}/students`, formData);
      toast.success('Öğrenci başarıyla eklendi');
      setIsAddDialogOpen(false);
      setFormData({
        name: '',
        school_number: '',
        classroom_id: '',
        tc_no: '',
        birth_date: '',
        parent_name: '',
        parent_occupation: '',
        parent_phone: ''
      });
      fetchStudents();
    } catch (error) {
      console.error('Öğrenci eklenirken hata:', error);
      toast.error('Öğrenci eklenemedi');
    }
  };

  const handleAddClassroom = async (e) => {
    e.preventDefault();
    
    if (!classroomName) {
      toast.error('Sınıf adı zorunludur');
      return;
    }

    try {
      await axios.post(`${API}/classrooms`, { name: classroomName });
      toast.success('Sınıf başarıyla eklendi');
      setIsAddClassroomOpen(false);
      setClassroomName('');
      fetchClassrooms();
    } catch (error) {
      console.error('Sınıf eklenirken hata:', error);
      toast.error('Sınıf eklenemedi');
    }
  };

  const handleEditStudent = (student) => {
    setEditingStudent(student);
    setFormData({
      name: student.name,
      school_number: student.school_number || '',
      classroom_id: student.classroom_id || '',
      tc_no: student.tc_no || '',
      birth_date: student.birth_date || '',
      parent_name: student.parent_name || '',
      parent_occupation: student.parent_occupation || '',
      parent_phone: student.parent_phone || ''
    });
    setIsEditDialogOpen(true);
  };

  const handleUpdateStudent = async (e) => {
    e.preventDefault();
    
    if (!formData.name) {
      toast.error('Öğrenci adı zorunludur');
      return;
    }

    try {
      await axios.put(`${API}/students/${editingStudent.id}`, formData);
      toast.success('Öğrenci başarıyla güncellendi');
      setIsEditDialogOpen(false);
      setEditingStudent(null);
      setFormData({
        name: '',
        school_number: '',
        classroom_id: '',
        tc_no: '',
        birth_date: '',
        parent_name: '',
        parent_occupation: '',
        parent_phone: ''
      });
      fetchStudents();
    } catch (error) {
      console.error('Öğrenci güncellenirken hata:', error);
      toast.error('Öğrenci güncellenemedi');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-xl">Yükleniyor...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-cyan-50 via-blue-50 to-emerald-50">
      <div className="app-container py-8">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-4">
            <Button
              onClick={() => navigate('/')}
              variant="outline"
              data-testid="back-button"
              className="rounded-xl"
            >
              <ArrowLeft className="w-4 h-4 mr-2" />
              Ana Sayfa
            </Button>
            <h1 className="text-4xl lg:text-5xl font-bold" style={{
              background: 'linear-gradient(135deg, #0891b2 0%, #059669 100%)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              backgroundClip: 'text'
            }}>
              Sınıf Listesi
            </h1>
          </div>

          <div className="flex gap-3">
            <Dialog open={isAddClassroomOpen} onOpenChange={setIsAddClassroomOpen}>
              <DialogTrigger asChild>
                <Button
                  data-testid="add-classroom-button"
                  className="rounded-xl bg-gradient-to-r from-violet-600 to-purple-600 hover:from-violet-700 hover:to-purple-700"
                >
                  <School className="w-4 h-4 mr-2" />
                  Sınıf Ekle
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-[400px]">
                <DialogHeader>
                  <DialogTitle>Yeni Sınıf Ekle</DialogTitle>
                </DialogHeader>
                <form onSubmit={handleAddClassroom} className="space-y-4" data-testid="add-classroom-form">
                  <div>
                    <Label htmlFor="classroom_name">Sınıf Adı</Label>
                    <Input
                      id="classroom_name"
                      value={classroomName}
                      onChange={(e) => setClassroomName(e.target.value)}
                      data-testid="classroom-name-input"
                      placeholder="Örn: 5-A, 6-B"
                      required
                    />
                  </div>
                  <Button type="submit" className="w-full rounded-xl" data-testid="submit-classroom-button">
                    Sınıf Ekle
                  </Button>
                </form>
              </DialogContent>
            </Dialog>
            <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
              <DialogTrigger asChild>
                <Button
                  data-testid="add-student-button"
                  className="rounded-xl bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-700 hover:to-cyan-700"
                >
                  <UserPlus className="w-4 h-4 mr-2" />
                  Öğrenci Ekle
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-[500px]">
                <DialogHeader>
                  <DialogTitle>Yeni Öğrenci Ekle</DialogTitle>
                </DialogHeader>
                <form onSubmit={handleAddStudent} className="space-y-4" data-testid="add-student-form">
                  <div>
                    <Label htmlFor="name">Öğrenci Adı *</Label>
                    <Input
                      id="name"
                      value={formData.name}
                      onChange={(e) => setFormData({...formData, name: e.target.value})}
                      data-testid="student-name-input"
                      placeholder="Öğrenci adını girin"
                      required
                    />
                  </div>

                  <div>
                    <Label htmlFor="school_number">Okul Numarası</Label>
                    <Input
                      id="school_number"
                      value={formData.school_number}
                      onChange={(e) => setFormData({...formData, school_number: e.target.value})}
                      data-testid="school-number-input"
                      placeholder="Örn: 1001"
                    />
                  </div>

                  <div>
                    <Label htmlFor="classroom">Sınıf</Label>
                    <Select value={formData.classroom_id} onValueChange={(value) => setFormData({...formData, classroom_id: value})}>
                      <SelectTrigger data-testid="classroom-select">
                        <SelectValue placeholder="Sınıf seçin (opsiyonel)" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="">Sınıfsız</SelectItem>
                        {classrooms.map((classroom) => (
                          <SelectItem key={classroom.id} value={classroom.id}>
                            {classroom.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <Label htmlFor="tc_no">TC Kimlik No</Label>
                    <Input
                      id="tc_no"
                      value={formData.tc_no}
                      onChange={(e) => setFormData({...formData, tc_no: e.target.value})}
                      data-testid="student-tc-input"
                      placeholder="TC No"
                    />
                  </div>

                  <div>
                    <Label htmlFor="birth_date">Doğum Tarihi</Label>
                    <Input
                      id="birth_date"
                      type="date"
                      value={formData.birth_date}
                      onChange={(e) => setFormData({...formData, birth_date: e.target.value})}
                      data-testid="student-birth-date-input"
                    />
                  </div>

                  <div>
                    <Label htmlFor="parent_name">Veli Adı</Label>
                    <Input
                      id="parent_name"
                      value={formData.parent_name}
                      onChange={(e) => setFormData({...formData, parent_name: e.target.value})}
                      data-testid="parent-name-input"
                      placeholder="Veli adı"
                    />
                  </div>

                  <div>
                    <Label htmlFor="parent_occupation">Veli Mesleği</Label>
                    <Input
                      id="parent_occupation"
                      value={formData.parent_occupation}
                      onChange={(e) => setFormData({...formData, parent_occupation: e.target.value})}
                      data-testid="parent-occupation-input"
                      placeholder="Veli mesleği"
                    />
                  </div>

                  <div>
                    <Label htmlFor="parent_phone">Veli Telefonu</Label>
                    <Input
                      id="parent_phone"
                      value={formData.parent_phone}
                      onChange={(e) => setFormData({...formData, parent_phone: e.target.value})}
                      data-testid="parent-phone-input"
                      placeholder="Veli telefon numarası"
                    />
                  </div>

                  <Button type="submit" className="w-full rounded-xl" data-testid="submit-student-button">
                    Öğrenci Ekle
                  </Button>
                </form>
              </DialogContent>
            </Dialog>

            <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
              <DialogContent className="sm:max-w-[500px]">
                <DialogHeader>
                  <DialogTitle>Öğrenci Düzenle</DialogTitle>
                </DialogHeader>
                <form onSubmit={handleUpdateStudent} className="space-y-4" data-testid="edit-student-form">
                  <div>
                    <Label htmlFor="edit_name">Öğrenci Adı *</Label>
                    <Input
                      id="edit_name"
                      value={formData.name}
                      onChange={(e) => setFormData({...formData, name: e.target.value})}
                      data-testid="edit-student-name-input"
                      placeholder="Öğrenci adını girin"
                      required
                    />
                  </div>

                  <div>
                    <Label htmlFor="edit_school_number">Okul Numarası</Label>
                    <Input
                      id="edit_school_number"
                      value={formData.school_number}
                      onChange={(e) => setFormData({...formData, school_number: e.target.value})}
                      data-testid="edit-school-number-input"
                      placeholder="Örn: 1001"
                    />
                  </div>

                  <div>
                    <Label htmlFor="edit_classroom">Sınıf</Label>
                    <Select value={formData.classroom_id || "none"} onValueChange={(value) => setFormData({...formData, classroom_id: value === "none" ? "" : value})}>
                      <SelectTrigger data-testid="edit-classroom-select">
                        <SelectValue placeholder="Sınıf seçin (opsiyonel)" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">Sınıfsız</SelectItem>
                        {classrooms.map((classroom) => (
                          <SelectItem key={classroom.id} value={classroom.id}>
                            {classroom.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <Label htmlFor="edit_tc_no">TC Kimlik No</Label>
                    <Input
                      id="edit_tc_no"
                      value={formData.tc_no}
                      onChange={(e) => setFormData({...formData, tc_no: e.target.value})}
                      data-testid="edit-tc-input"
                      placeholder="TC No"
                    />
                  </div>

                  <div>
                    <Label htmlFor="edit_birth_date">Doğum Tarihi</Label>
                    <Input
                      id="edit_birth_date"
                      type="date"
                      value={formData.birth_date}
                      onChange={(e) => setFormData({...formData, birth_date: e.target.value})}
                      data-testid="edit-birth-date-input"
                    />
                  </div>

                  <div>
                    <Label htmlFor="edit_parent_name">Veli Adı</Label>
                    <Input
                      id="edit_parent_name"
                      value={formData.parent_name}
                      onChange={(e) => setFormData({...formData, parent_name: e.target.value})}
                      data-testid="edit-parent-name-input"
                      placeholder="Veli adı"
                    />
                  </div>

                  <div>
                    <Label htmlFor="edit_parent_occupation">Veli Mesleği</Label>
                    <Input
                      id="edit_parent_occupation"
                      value={formData.parent_occupation}
                      onChange={(e) => setFormData({...formData, parent_occupation: e.target.value})}
                      data-testid="edit-parent-occupation-input"
                      placeholder="Veli mesleği"
                    />
                  </div>

                  <div>
                    <Label htmlFor="edit_parent_phone">Veli Telefonu</Label>
                    <Input
                      id="edit_parent_phone"
                      value={formData.parent_phone}
                      onChange={(e) => setFormData({...formData, parent_phone: e.target.value})}
                      data-testid="edit-parent-phone-input"
                      placeholder="Veli telefon numarası"
                    />
                  </div>

                  <Button type="submit" className="w-full rounded-xl" data-testid="update-student-button">
                    Güncelle
                  </Button>
                </form>
              </DialogContent>
            </Dialog>

            <Dialog open={isRandomStudentOpen} onOpenChange={setIsRandomStudentOpen}>
              <DialogTrigger asChild>
                <Button
                  onClick={handleRandomPick}
                  data-testid="random-pick-button"
                  className="rounded-xl bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600"
                >
                  <Shuffle className="w-4 h-4 mr-2" />
                  Rastgele Seç
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-[500px]">
                <DialogHeader>
                  <DialogTitle>Rastgele Seçilen Öğrenci</DialogTitle>
                </DialogHeader>
                {randomStudent && (
                  <div className="space-y-6">
                    <div className="text-center py-6 bg-gradient-to-br from-purple-50 to-pink-50 rounded-xl">
                      <div className="w-20 h-20 rounded-full bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center mx-auto mb-4">
                        <User className="w-10 h-10 text-white" />
                      </div>
                      <h3 className="text-3xl font-bold text-slate-800 mb-2">{randomStudent.name}</h3>
                      <div className="flex items-center justify-center gap-4 mt-4">
                        <div className="text-center">
                          <div className="text-sm text-slate-500">Artı</div>
                          <div className="text-2xl font-bold text-emerald-600">
                            {randomStudent.score?.plus_count || 0}
                          </div>
                        </div>
                        <div className="w-px h-12 bg-slate-300"></div>
                        <div className="text-center">
                          <div className="text-sm text-slate-500">Eksi</div>
                          <div className="text-2xl font-bold text-red-600">
                            {randomStudent.score?.minus_count || 0}
                          </div>
                        </div>
                        <div className="w-px h-12 bg-slate-300"></div>
                        <div className="text-center">
                          <div className="text-sm text-slate-500">Toplam</div>
                          <div className={`text-2xl font-bold ${
                            (randomStudent.score?.total || 0) > 0 ? 'text-emerald-600' : 
                            (randomStudent.score?.total || 0) < 0 ? 'text-red-600' : 
                            'text-slate-600'
                          }`}>
                            {randomStudent.score?.total > 0 ? '+' : ''}{randomStudent.score?.total || 0}
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="flex gap-3">
                      <Button
                        onClick={() => handleRandomStudentPlusMinus(1)}
                        data-testid="random-student-plus"
                        className="flex-1 rounded-xl bg-emerald-500 hover:bg-emerald-600 h-16 text-lg"
                      >
                        <Plus className="w-6 h-6 mr-2" />
                        Artı Ver
                      </Button>
                      <Button
                        onClick={() => handleRandomStudentPlusMinus(-1)}
                        data-testid="random-student-minus"
                        className="flex-1 rounded-xl bg-red-500 hover:bg-red-600 h-16 text-lg"
                      >
                        <Minus className="w-6 h-6 mr-2" />
                        Eksi Ver
                      </Button>
                    </div>

                    <Button
                      onClick={() => navigate(`/student/${randomStudent.id}`)}
                      variant="outline"
                      className="w-full rounded-xl"
                      data-testid="random-student-detail"
                    >
                      <User className="w-4 h-4 mr-2" />
                      Öğrenci Detayına Git
                    </Button>
                  </div>
                )}
              </DialogContent>
            </Dialog>
            
            <label htmlFor="file-upload">
              <Button
                as="span"
                data-testid="upload-excel-button"
                className="rounded-xl bg-gradient-to-r from-cyan-600 to-emerald-600 hover:from-cyan-700 hover:to-emerald-700 cursor-pointer"
              >
                <Upload className="w-4 h-4 mr-2" />
                Excel Yükle
              </Button>
            </label>
            <input
              id="file-upload"
              type="file"
              accept=".xlsx,.xls"
              onChange={handleFileUpload}
              className="hidden"
              data-testid="file-upload-input"
            />
          </div>
        </div>

        {/* Classroom Tabs */}
        <div className="mb-6">
          <Tabs value={selectedClassroom} onValueChange={setSelectedClassroom} className="w-full">
            <TabsList className="bg-white/80 backdrop-blur-sm p-1 h-auto flex-wrap">
              <TabsTrigger 
                value="all" 
                data-testid="tab-all"
                className="rounded-lg px-4 py-2"
              >
                Tüm Öğrenciler ({students.length})
              </TabsTrigger>
              {classrooms.map((classroom) => {
                const classroomStudents = students.filter(s => s.classroom_id === classroom.id);
                return (
                  <TabsTrigger 
                    key={classroom.id} 
                    value={classroom.id}
                    data-testid={`tab-${classroom.id}`}
                    className="rounded-lg px-4 py-2"
                  >
                    {classroom.name} ({selectedClassroom === classroom.id ? students.length : classroomStudents.length})
                  </TabsTrigger>
                );
              })}
            </TabsList>
          </Tabs>
        </div>

        {students.length === 0 ? (
          <div className="text-center py-20" data-testid="empty-state">
            <div className="bg-white/80 backdrop-blur-sm rounded-2xl p-12 max-w-md mx-auto shadow-lg">
              <Upload className="w-16 h-16 text-slate-400 mx-auto mb-4" />
              <h3 className="text-xl font-semibold text-slate-700 mb-2">Henüz öğrenci eklenmedi</h3>
              <p className="text-slate-500 mb-6">Excel dosyası yükleyerek başlayın</p>
              <label htmlFor="file-upload-empty">
                <Button
                  as="span"
                  className="rounded-xl bg-gradient-to-r from-cyan-600 to-emerald-600 cursor-pointer"
                >
                  <Upload className="w-4 h-4 mr-2" />
                  Excel Dosyası Seç
                </Button>
              </label>
              <input
                id="file-upload-empty"
                type="file"
                accept=".xlsx,.xls"
                onChange={handleFileUpload}
                className="hidden"
              />
            </div>
          </div>
        ) : (
          <div className="bg-white/80 backdrop-blur-sm rounded-2xl shadow-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full" data-testid="students-table">
                <thead className="bg-gradient-to-r from-cyan-600 to-emerald-600 text-white">
                  <tr>
                    <th className="px-4 py-4 text-center font-semibold">Okul No</th>
                    <th className="px-6 py-4 text-left font-semibold">Öğrenci Adı</th>
                    <th className="px-4 py-4 text-center font-semibold">Artı</th>
                    <th className="px-4 py-4 text-center font-semibold">Eksi</th>
                    <th className="px-4 py-4 text-center font-semibold">Toplam</th>
                    <th className="px-6 py-4 text-center font-semibold">İşlemler</th>
                    <th className="px-4 py-4 text-center font-semibold">Düzenle</th>
                    <th className="px-4 py-4 text-center font-semibold">Detay</th>
                  </tr>
                </thead>
                <tbody>
                  {students.map((student, index) => {
                    const score = scores[student.id] || { plus_count: 0, minus_count: 0, total: 0 };
                    return (
                      <tr
                        key={student.id}
                        data-testid={`student-row-${index}`}
                        className="border-b border-slate-200 hover:bg-cyan-50/50 transition-colors"
                      >
                        <td className="px-4 py-4 text-center font-semibold text-slate-600">
                          {student.school_number || '-'}
                        </td>
                        <td className="px-6 py-4 font-medium text-slate-800">{student.name}</td>
                        <td className="px-6 py-4 text-center">
                          <span className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-emerald-100 text-emerald-700 font-semibold">
                            {score.plus_count}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-center">
                          <span className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-red-100 text-red-700 font-semibold">
                            {score.minus_count}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-center">
                          <span className={`inline-flex items-center justify-center w-12 h-12 rounded-full font-bold text-lg ${
                            score.total > 0 ? 'bg-emerald-100 text-emerald-700' : 
                            score.total < 0 ? 'bg-red-100 text-red-700' : 
                            'bg-slate-100 text-slate-700'
                          }`}>
                            {score.total > 0 ? '+' : ''}{score.total}
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center justify-center gap-2">
                            <Button
                              size="sm"
                              onClick={() => handlePlusMinus(student.id, 1)}
                              data-testid={`plus-button-${index}`}
                              className="rounded-lg bg-emerald-500 hover:bg-emerald-600 w-10 h-10 p-0"
                            >
                              <Plus className="w-4 h-4" />
                            </Button>
                            <Button
                              size="sm"
                              onClick={() => handlePlusMinus(student.id, -1)}
                              data-testid={`minus-button-${index}`}
                              className="rounded-lg bg-red-500 hover:bg-red-600 w-10 h-10 p-0"
                            >
                              <Minus className="w-4 h-4" />
                            </Button>
                          </div>
                        </td>
                        <td className="px-4 py-4 text-center">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleEditStudent(student)}
                            data-testid={`edit-button-${index}`}
                            className="rounded-lg border-blue-300 text-blue-600 hover:bg-blue-50"
                          >
                            Düzenle
                          </Button>
                        </td>
                        <td className="px-4 py-4 text-center">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => navigate(`/student/${student.id}`)}
                            data-testid={`view-detail-button-${index}`}
                            className="rounded-lg"
                          >
                            <User className="w-4 h-4 mr-2" />
                            Görüntüle
                          </Button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default ClassList;