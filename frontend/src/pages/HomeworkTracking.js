import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { ArrowLeft, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { toast } from 'sonner';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const HomeworkTracking = () => {
  const navigate = useNavigate();
  const [students, setStudents] = useState([]);
  const [classrooms, setClassrooms] = useState([]);
  const [homeworks, setHomeworks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [selectedHomework, setSelectedHomework] = useState(null);
  const [submissions, setSubmissions] = useState({});
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    homework_date: '',
    classroom_id: '',
    evaluation_type: 'simple',
    total_questions: ''
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [studentsRes, homeworksRes, classroomsRes] = await Promise.all([
        axios.get(`${API}/students`),
        axios.get(`${API}/homeworks`),
        axios.get(`${API}/classrooms`)
      ]);
      setStudents(studentsRes.data);
      setHomeworks(homeworksRes.data);
      setClassrooms(classroomsRes.data);
      setLoading(false);
    } catch (error) {
      console.error('Veri yüklenirken hata:', error);
      toast.error('Veriler yüklenemedi');
      setLoading(false);
    }
  };

  const fetchSubmissions = async (homeworkId) => {
    try {
      const response = await axios.get(`${API}/homework-submissions/${homeworkId}`);
      setSubmissions(prev => ({
        ...prev,
        [homeworkId]: response.data
      }));
    } catch (error) {
      console.error('Ödev durumları yüklenirken hata:', error);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!formData.title || !formData.homework_date) {
      toast.error('Lütfen başlık ve tarih girin');
      return;
    }

    if (formData.evaluation_type === 'detailed' && !formData.total_questions) {
      toast.error('Lütfen toplam soru sayısını girin');
      return;
    }

    try {
      const payload = {
        ...formData,
        total_questions: formData.evaluation_type === 'detailed' ? parseInt(formData.total_questions) : null
      };
      await axios.post(`${API}/homeworks`, payload);
      toast.success('Ödev başarıyla oluşturuldu');
      setIsDialogOpen(false);
      setFormData({
        title: '',
        description: '',
        homework_date: '',
        classroom_id: '',
        evaluation_type: 'simple',
        total_questions: ''
      });
      fetchData();
    } catch (error) {
      console.error('Ödev oluşturulurken hata:', error);
      toast.error('Ödev oluşturulamadı');
    }
  };

  const handleStatusChange = async (homeworkId, studentId, status, completedQuestions = null) => {
    try {
      await axios.post(`${API}/homework-submissions`, {
        homework_id: homeworkId,
        student_id: studentId,
        status: status,
        completed_questions: completedQuestions
      });
      toast.success('Durum güncellendi');
      fetchSubmissions(homeworkId);
    } catch (error) {
      console.error('Durum güncellenirken hata:', error);
      toast.error('Durum güncellenemedi');
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'Yaptı':
        return 'bg-emerald-100 text-emerald-700 border-emerald-300';
      case 'Yapmadı':
        return 'bg-red-100 text-red-700 border-red-300';
      case 'Gelmedi':
        return 'bg-slate-100 text-slate-700 border-slate-300';
      default:
        return 'bg-slate-50 text-slate-500 border-slate-200';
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
        <div className="flex items-center justify-between mb-8">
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
              Ödev Takibi
            </h1>
          </div>

          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button data-testid="add-homework-button" className="rounded-xl bg-gradient-to-r from-cyan-600 to-emerald-600 hover:from-cyan-700 hover:to-emerald-700">
                <Plus className="w-4 h-4 mr-2" />
                Ödev Ekle
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[500px]">
              <DialogHeader>
                <DialogTitle>Yeni Ödev Oluştur</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-4" data-testid="homework-form">
                <div>
                  <Label htmlFor="title">Ödev Başlığı</Label>
                  <Input
                    id="title"
                    value={formData.title}
                    onChange={(e) => setFormData({...formData, title: e.target.value})}
                    data-testid="homework-title-input"
                    placeholder="Örn: Matematik Sayfa 42-45"
                  />
                </div>

                <div>
                  <Label htmlFor="classroom">Sınıf (Opsiyonel)</Label>
                  <Select value={formData.classroom_id || "all"} onValueChange={(value) => setFormData({...formData, classroom_id: value === "all" ? "" : value})}>
                    <SelectTrigger data-testid="homework-classroom-select">
                      <SelectValue placeholder="Tüm sınıflara ata" />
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

                <div>
                  <Label htmlFor="evaluation_type">Değerlendirme Tipi</Label>
                  <Select value={formData.evaluation_type} onValueChange={(value) => setFormData({...formData, evaluation_type: value})}>
                    <SelectTrigger data-testid="evaluation-type-select">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="simple">Basit (Yaptı/Yapmadı)</SelectItem>
                      <SelectItem value="detailed">Detaylı (Soru Sayısı)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {formData.evaluation_type === 'detailed' && (
                  <div>
                    <Label htmlFor="total_questions">Toplam Soru Sayısı</Label>
                    <Input
                      id="total_questions"
                      type="number"
                      min="1"
                      value={formData.total_questions}
                      onChange={(e) => setFormData({...formData, total_questions: e.target.value})}
                      data-testid="total-questions-input"
                      placeholder="Örn: 20"
                    />
                  </div>
                )}

                <div>
                  <Label htmlFor="description">Açıklama (Opsiyonel)</Label>
                  <Textarea
                    id="description"
                    value={formData.description}
                    onChange={(e) => setFormData({...formData, description: e.target.value})}
                    data-testid="homework-description-input"
                    placeholder="Ödev detayları..."
                    rows={3}
                  />
                </div>

                <div>
                  <Label htmlFor="homework_date">Tarih</Label>
                  <Input
                    id="homework_date"
                    type="date"
                    value={formData.homework_date}
                    onChange={(e) => setFormData({...formData, homework_date: e.target.value})}
                    data-testid="homework-date-input"
                  />
                </div>

                <Button type="submit" className="w-full rounded-xl" data-testid="submit-homework-button">
                  Ödev Oluştur
                </Button>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        {homeworks.length === 0 ? (
          <div className="text-center py-20" data-testid="empty-homework-state">
            <div className="bg-white/80 backdrop-blur-sm rounded-2xl p-12 max-w-md mx-auto shadow-lg">
              <Plus className="w-16 h-16 text-slate-400 mx-auto mb-4" />
              <h3 className="text-xl font-semibold text-slate-700 mb-2">Henüz ödev eklenmedi</h3>
              <p className="text-slate-500">Ödev oluşturarak başlayın</p>
            </div>
          </div>
        ) : (
          <div className="bg-white/80 backdrop-blur-sm rounded-2xl shadow-xl p-6">
            <Accordion type="single" collapsible className="space-y-4" data-testid="homework-accordion">
              {homeworks.map((homework, index) => {
                const homeworkSubmissions = submissions[homework.id] || [];
                const completedCount = homeworkSubmissions.filter(s => s.status === 'Yaptı').length;
                
                return (
                  <AccordionItem
                    key={homework.id}
                    value={homework.id}
                    data-testid={`homework-item-${index}`}
                    className="bg-gradient-to-br from-cyan-50 to-blue-50 rounded-xl border border-cyan-100 overflow-hidden"
                  >
                    <AccordionTrigger
                      onClick={() => {
                        if (!submissions[homework.id]) {
                          fetchSubmissions(homework.id);
                        }
                      }}
                      className="px-6 py-4 hover:no-underline"
                      data-testid={`homework-trigger-${index}`}
                    >
                      <div className="flex items-center justify-between w-full pr-4">
                        <div className="text-left">
                          <div className="flex items-center gap-2">
                            <h3 className="text-lg font-bold text-slate-800">{homework.title}</h3>
                            <span className={`px-2 py-0.5 rounded text-xs font-medium ${
                              homework.evaluation_type === 'simple' 
                                ? 'bg-blue-100 text-blue-700' 
                                : 'bg-purple-100 text-purple-700'
                            }`}>
                              {homework.evaluation_type === 'simple' ? 'Basit' : `${homework.total_questions} Soru`}
                            </span>
                          </div>
                          <p className="text-sm text-slate-500">{homework.homework_date}</p>
                          {homework.description && (
                            <p className="text-sm text-slate-600 mt-1">{homework.description}</p>
                          )}
                        </div>
                        {homeworkSubmissions.length > 0 && homework.evaluation_type === 'simple' && (
                          <span className="text-sm font-medium text-cyan-600">
                            {completedCount}/{homeworkSubmissions.length} tamamlandı
                          </span>
                        )}
                        {homeworkSubmissions.length > 0 && homework.evaluation_type === 'detailed' && (
                          <span className="text-sm font-medium text-purple-600">
                            Ort: {Math.round(
                              homeworkSubmissions.reduce((sum, s) => sum + (s.completed_questions || 0), 0) / 
                              homeworkSubmissions.length
                            )}/{homework.total_questions}
                          </span>
                        )}
                      </div>
                    </AccordionTrigger>
                    <AccordionContent className="px-6 pb-4">
                      <div className="space-y-2 mt-2">
                        {homeworkSubmissions.map((submission, sIndex) => {
                          const currentStatus = submission?.status || null;
                          const completedQuestions = submission?.completed_questions || 0;
                          
                          return (
                            <div
                              key={submission.student_id}
                              data-testid={`homework-student-${index}-${sIndex}`}
                              className="flex items-center justify-between bg-white rounded-lg p-3 shadow-sm"
                            >
                              <span className="font-medium text-slate-800">{submission.student_name}</span>
                              
                              {homework.evaluation_type === 'simple' ? (
                                <div className="flex gap-2">
                                  {['Yaptı', 'Yapmadı', 'Gelmedi'].map((status) => (
                                    <Button
                                      key={status}
                                      size="sm"
                                      variant={currentStatus === status ? 'default' : 'outline'}
                                      onClick={() => handleStatusChange(homework.id, submission.student_id, status)}
                                      data-testid={`status-${status.replace(' ', '-').toLowerCase()}-${index}-${sIndex}`}
                                      className={`rounded-lg text-xs ${currentStatus === status ? getStatusColor(status) : ''}`}
                                    >
                                      {status}
                                    </Button>
                                  ))}
                                </div>
                              ) : (
                                <div className="flex items-center gap-3">
                                  <div className="flex items-center gap-2">
                                    <Input
                                      type="number"
                                      min="0"
                                      max={homework.total_questions}
                                      value={completedQuestions || ''}
                                      onChange={(e) => {
                                        const value = parseInt(e.target.value) || 0;
                                        if (value >= 0 && value <= homework.total_questions) {
                                          handleStatusChange(homework.id, submission.student_id, null, value);
                                        }
                                      }}
                                      className="w-20 h-9 text-center"
                                      placeholder="0"
                                      data-testid={`questions-input-${index}-${sIndex}`}
                                    />
                                    <span className="text-sm text-slate-600">/ {homework.total_questions}</span>
                                  </div>
                                  {completedQuestions > 0 && (
                                    <span className={`px-2 py-1 rounded text-xs font-medium ${
                                      completedQuestions === homework.total_questions 
                                        ? 'bg-emerald-100 text-emerald-700' 
                                        : completedQuestions >= homework.total_questions / 2 
                                        ? 'bg-yellow-100 text-yellow-700' 
                                        : 'bg-red-100 text-red-700'
                                    }`}>
                                      %{Math.round((completedQuestions / homework.total_questions) * 100)}
                                    </span>
                                  )}
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </AccordionContent>
                  </AccordionItem>
                );
              })}
            </Accordion>
          </div>
        )}
      </div>
    </div>
  );
};

export default HomeworkTracking;