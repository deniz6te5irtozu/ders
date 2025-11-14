import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Plus, BookOpen } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { toast } from 'sonner';
import { api } from '@/utils/api';

export default function HomeworkPage() {
  const navigate = useNavigate();
  const [classes, setClasses] = useState([]);
  const [selectedClass, setSelectedClass] = useState(null);
  const [selectedSection, setSelectedSection] = useState(null);
  const [classHomework, setClassHomework] = useState([]);
  const [students, setStudents] = useState([]);
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [showEvaluateDialog, setShowEvaluateDialog] = useState(false);
  const [selectedHomework, setSelectedHomework] = useState(null);
  const [evaluations, setEvaluations] = useState({});
  
  const [homeworkForm, setHomeworkForm] = useState({
    title: '',
    description: '',
    total_questions: 0,
    evaluation_type: 'simple'
  });

  useEffect(() => {
    loadClasses();
  }, []);

  const loadClasses = async () => {
    try {
      const data = await api.get('/classes');
      setClasses(data);
    } catch (error) {
      toast.error('Sınıflar yüklenemedi');
    }
  };

  const loadClassHomework = async (className, section) => {
    try {
      const data = await api.get(`/homework?class_name=${className}&section=${section}`);
      setClassHomework(data);
    } catch (error) {
      toast.error('Ödevler yüklenemedi');
    }
  };

  const handleClassClick = (className, section) => {
    setSelectedClass(className);
    setSelectedSection(section);
    loadClassHomework(className, section);
  };

  const handleAddHomework = async () => {
    if (!homeworkForm.title) {
      toast.error('Lütfen ödev başlığı girin');
      return;
    }
    try {
      await api.post('/homework', {
        ...homeworkForm,
        class_name: selectedClass,
        section: selectedSection
      });
      toast.success('Ödev eklendi');
      setShowAddDialog(false);
      setHomeworkForm({
        title: '',
        description: '',
        total_questions: 0,
        evaluation_type: 'simple'
      });
      loadClassHomework(selectedClass, selectedSection);
    } catch (error) {
      toast.error('Ödev eklenemedi');
    }
  };

  const openEvaluateDialog = async (hw) => {
    setSelectedHomework(hw);
    try {
      const studentsData = await api.get(`/students?class_name=${hw.class_name}&section=${hw.section}`);
      setStudents(studentsData);
      
      const evalsData = await api.get(`/homework-evaluation/${hw.id}`);
      const evalsMap = {};
      evalsData.forEach(e => {
        evalsMap[e.student_id] = e;
      });
      setEvaluations(evalsMap);
      setShowEvaluateDialog(true);
    } catch (error) {
      toast.error('Öğrenciler yüklenemedi');
    }
  };

  const handleEvaluate = async (studentId, field, value) => {
    try {
      const evalData = {
        homework_id: selectedHomework.id,
        student_id: studentId,
        ...(evaluations[studentId] || {}),
        [field]: value
      };
      
      await api.post('/homework-evaluation', evalData);
      
      const evalsData = await api.get(`/homework-evaluation/${selectedHomework.id}`);
      const evalsMap = {};
      evalsData.forEach(e => {
        evalsMap[e.student_id] = e;
      });
      setEvaluations(evalsMap);
    } catch (error) {
      toast.error('Değerlendirme kaydedilemedi');
    }
  };

  const getStatusColor = (status) => {
    switch(status) {
      case 'completed': return 'bg-green-500';
      case 'partial': return 'bg-yellow-500';
      case 'not-done': return 'bg-red-500';
      case 'absent': return 'bg-blue-500';
      default: return 'bg-gray-300';
    }
  };

  const getStatusLabel = (status) => {
    switch(status) {
      case 'completed': return 'Yaptı';
      case 'partial': return 'Yarım Yaptı';
      case 'not-done': return 'Yapmadı';
      case 'absent': return 'Gelmedi';
      default: return 'Değerlendir';
    }
  };

  return (
    <div data-testid="homework-page" className="min-h-screen p-6 sm:p-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-4">
            <Button data-testid="back-btn" variant="outline" size="icon" onClick={() => navigate('/')}>
              <ArrowLeft className="w-5 h-5" />
            </Button>
            <div>
              <h1 className="text-3xl sm:text-4xl font-bold gradient-text">Ödev Ekle</h1>
              <p className="text-gray-600 mt-1">Sınıf ödevlerini yönetin</p>
            </div>
          </div>
          {selectedClass && (
            <Button data-testid="add-homework-btn" onClick={() => setShowAddDialog(true)}>
              <Plus className="w-5 h-5 mr-2" />
              {selectedClass}/{selectedSection} için Ödev Ekle
            </Button>
          )}
        </div>

        {/* Class List or Homework List */}
        {!selectedClass ? (
          <div>
            <h3 className="text-xl font-bold mb-4">Sınıflar</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {classes.map((cls) => (
                <Card 
                  key={`${cls.name}-${cls.section}`} 
                  data-testid={`class-card-${cls.name}-${cls.section}`}
                  className="p-6 card-hover cursor-pointer"
                  onClick={() => handleClassClick(cls.name, cls.section)}
                >
                  <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-teal-500 to-teal-600 flex items-center justify-center mb-4">
                    <BookOpen className="w-6 h-6 text-white" />
                  </div>
                  <h3 className="text-2xl font-bold">{cls.name}/{cls.section}</h3>
                  <p className="text-sm text-gray-600 mt-2">Ödevleri görüntüle</p>
                </Card>
              ))}
            </div>
          </div>
        ) : (
          <div>
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl font-bold">{selectedClass}/{selectedSection} Sınıfı Ödevleri</h3>
              <Button variant="outline" onClick={() => {
                setSelectedClass(null);
                setSelectedSection(null);
              }}>
                Sınıflara Dön
              </Button>
            </div>

            {classHomework.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {classHomework.map((hw) => (
                  <Card key={hw.id} data-testid={`homework-${hw.id}`} className="p-6 card-hover">
                    <h3 className="text-xl font-bold mb-2">{hw.title}</h3>
                    <p className="text-sm text-gray-600 mb-4">{hw.description}</p>
                    <div className="flex items-center justify-between mb-4">
                      <span className="text-xs text-gray-500">
                        {hw.evaluation_type === 'simple' ? 'Basit' : 'Detaylı'}
                      </span>
                    </div>
                    {hw.evaluation_type === 'detailed' && (
                      <p className="text-sm text-gray-600 mb-4">Toplam Soru: {hw.total_questions}</p>
                    )}
                    <Button data-testid={`evaluate-homework-${hw.id}`} className="w-full" onClick={() => openEvaluateDialog(hw)}>
                      Değerlendir
                    </Button>
                  </Card>
                ))}
              </div>
            ) : (
              <Card className="p-12 text-center">
                <p className="text-gray-500 mb-4">Bu sınıf için henüz ödev eklenmedi.</p>
                <Button onClick={() => setShowAddDialog(true)}>
                  <Plus className="w-5 h-5 mr-2" />
                  İlk Ödevi Ekle
                </Button>
              </Card>
            )}
          </div>
        )}

        {/* Add Homework Dialog */}
        <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
          <DialogContent data-testid="add-homework-dialog" className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>{selectedClass}/{selectedSection} için Yeni Ödev</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label>Ödev Başlığı</Label>
                <Input data-testid="homework-title-input" value={homeworkForm.title} onChange={(e) => setHomeworkForm({...homeworkForm, title: e.target.value})} />
              </div>
              <div>
                <Label>Açıklama</Label>
                <Textarea data-testid="homework-description-input" value={homeworkForm.description} onChange={(e) => setHomeworkForm({...homeworkForm, description: e.target.value})} />
              </div>
              <div>
                <Label>Değerlendirme Türü</Label>
                <RadioGroup value={homeworkForm.evaluation_type} onValueChange={(val) => setHomeworkForm({...homeworkForm, evaluation_type: val})}>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem data-testid="simple-eval-radio" value="simple" id="simple" />
                    <Label htmlFor="simple">Basit (Yaptı/Yapmadı/Yarım/Gelmedi)</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem data-testid="detailed-eval-radio" value="detailed" id="detailed" />
                    <Label htmlFor="detailed">Detaylı (Soru Sayısı)</Label>
                  </div>
                </RadioGroup>
              </div>
              {homeworkForm.evaluation_type === 'detailed' && (
                <div>
                  <Label>Toplam Soru Sayısı</Label>
                  <Input data-testid="total-questions-input" type="number" value={homeworkForm.total_questions} onChange={(e) => setHomeworkForm({...homeworkForm, total_questions: parseInt(e.target.value) || 0})} />
                </div>
              )}
              <Button data-testid="save-homework-btn" className="w-full" onClick={handleAddHomework}>Kaydet</Button>
            </div>
          </DialogContent>
        </Dialog>

        {/* Evaluate Homework Dialog */}
        <Dialog open={showEvaluateDialog} onOpenChange={setShowEvaluateDialog}>
          <DialogContent data-testid="evaluate-homework-dialog" className="max-w-4xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>{selectedHomework?.title} - Değerlendirme</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              {students.map((student) => {
                const evaluation = evaluations[student.id] || {};
                return (
                  <div key={student.id} data-testid={`student-eval-${student.id}`} className="p-4 border rounded-lg">
                    <div className="flex items-center justify-between mb-3">
                      <span className="font-semibold">{student.full_name}</span>
                    </div>
                    
                    {selectedHomework?.evaluation_type === 'simple' ? (
                      <div className="flex gap-2">
                        {['completed', 'partial', 'not-done', 'absent'].map((status) => (
                          <Button
                            key={status}
                            data-testid={`status-${status}-${student.id}`}
                            size="sm"
                            variant={evaluation.status === status ? 'default' : 'outline'}
                            className={evaluation.status === status ? getStatusColor(status) + ' text-white' : ''}
                            onClick={() => handleEvaluate(student.id, 'status', status)}
                          >
                            {getStatusLabel(status)}
                          </Button>
                        ))}
                      </div>
                    ) : (
                      <div className="flex items-center gap-4">
                        <div className="flex-1">
                          <Label className="text-xs">Yanılanan Soru Sayısı</Label>
                          <Input
                            data-testid={`questions-answered-${student.id}`}
                            type="number"
                            value={evaluation.questions_answered || 0}
                            onChange={(e) => handleEvaluate(student.id, 'questions_answered', parseInt(e.target.value) || 0)}
                            max={selectedHomework?.total_questions}
                          />
                        </div>
                        <div>
                          <Label className="text-xs">Yüzde</Label>
                          <div className="text-2xl font-bold text-teal-600">
                            {evaluation.percentage ? evaluation.percentage.toFixed(1) : 0}%
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}
