import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, User, Phone, Users as UsersIcon, BookOpen, FileText, Award, MessageSquare } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { toast } from 'sonner';
import { api } from '@/utils/api';

export default function StudentDetailPage() {
  const navigate = useNavigate();
  const { studentId } = useParams();
  const [student, setStudent] = useState(null);
  const [grade, setGrade] = useState(null);
  const [plusminus, setPlusminus] = useState(null);
  const [homeworkEvals, setHomeworkEvals] = useState([]);
  const [counseling, setCounseling] = useState([]);
  const [homework, setHomework] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadStudentData();
  }, [studentId]);

  const loadStudentData = async () => {
    try {
      setLoading(true);
      
      // Student info
      const studentData = await api.get(`/students/${studentId}`);
      setStudent(studentData);
      
      // Grade
      const gradeData = await api.get(`/grades/${studentId}`);
      setGrade(gradeData);
      
      // Plus/Minus
      const pmData = await api.get(`/plusminus/${studentId}`);
      setPlusminus(pmData);
      
      // Homework evaluations
      const hwData = await api.get(`/homework?class_name=${studentData.class_name}&section=${studentData.section}`);
      setHomework(hwData);
      
      // Get evaluations for all homework
      const evalPromises = hwData.map(hw => 
        api.get(`/homework-evaluation/${hw.id}`)
      );
      const allEvals = await Promise.all(evalPromises);
      const studentEvals = allEvals.flat().filter(evaluation => evaluation.student_id === studentId);
      setHomeworkEvals(studentEvals);
      
      // Counseling
      const counselData = await api.get(`/counseling/${studentId}`);
      setCounseling(counselData);
      
      setLoading(false);
    } catch (error) {
      toast.error('Öğrenci bilgileri yüklenemedi');
      setLoading(false);
    }
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('tr-TR', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getHomeworkTitle = (hwId) => {
    const hw = homework.find(h => h.id === hwId);
    return hw ? hw.title : 'Ödev';
  };

  const getStatusLabel = (status) => {
    switch(status) {
      case 'completed': return 'Yaptı';
      case 'partial': return 'Yarım Yaptı';
      case 'not-done': return 'Yapmadı';
      case 'absent': return 'Gelmedi';
      default: return '-';
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-teal-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Yükleniyor...</p>
        </div>
      </div>
    );
  }

  if (!student) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <p className="text-gray-600">Öğrenci bulunamadı</p>
          <Button className="mt-4" onClick={() => navigate('/')}>Ana Sayfaya Dön</Button>
        </div>
      </div>
    );
  }

  return (
    <div data-testid="student-detail-page" className="min-h-screen p-6 sm:p-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex items-center gap-4 mb-8">
          <Button data-testid="back-btn" variant="outline" size="icon" onClick={() => navigate(-1)}>
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <div>
            <h1 className="text-3xl sm:text-4xl font-bold gradient-text">Öğrenci Detayları</h1>
            <p className="text-gray-600 mt-1">{student.full_name}</p>
          </div>
        </div>

        {/* Student Info Card */}
        <Card className="p-6 mb-8 glass-morphism">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <div className="space-y-4">
              <h3 className="text-lg font-bold flex items-center gap-2">
                <User className="w-5 h-5 text-teal-600" />
                Öğrenci Bilgileri
              </h3>
              <div>
                <p className="text-sm text-gray-600">Ad Soyad</p>
                <p className="font-semibold text-lg">{student.full_name}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Okul Numarası</p>
                <p className="font-semibold">{student.school_number}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Sınıf</p>
                <p className="font-semibold">{student.class_name}/{student.section}</p>
              </div>
              {student.phone && (
                <div>
                  <p className="text-sm text-gray-600">Telefon</p>
                  <p className="font-semibold flex items-center gap-2">
                    <Phone className="w-4 h-4" />
                    {student.phone}
                  </p>
                </div>
              )}
            </div>

            <div className="space-y-4">
              <h3 className="text-lg font-bold flex items-center gap-2">
                <UsersIcon className="w-5 h-5 text-purple-600" />
                Veli Bilgileri
              </h3>
              {student.parent_name ? (
                <>
                  <div>
                    <p className="text-sm text-gray-600">Veli Adı</p>
                    <p className="font-semibold">{student.parent_name}</p>
                  </div>
                  {student.parent_phone && (
                    <div>
                      <p className="text-sm text-gray-600">Veli Telefonu</p>
                      <p className="font-semibold flex items-center gap-2">
                        <Phone className="w-4 h-4" />
                        {student.parent_phone}
                      </p>
                    </div>
                  )}
                  {student.parent_job && (
                    <div>
                      <p className="text-sm text-gray-600">Meslek</p>
                      <p className="font-semibold">{student.parent_job}</p>
                    </div>
                  )}
                </>
              ) : (
                <p className="text-gray-500">Veli bilgisi girilmemiş</p>
              )}
            </div>

            <div className="space-y-4">
              <h3 className="text-lg font-bold flex items-center gap-2">
                <Award className="w-5 h-5 text-orange-600" />
                Özet
              </h3>
              <div className="grid grid-cols-2 gap-4">
                <div className="p-3 bg-gradient-to-br from-teal-50 to-teal-100 rounded-lg">
                  <p className="text-xs text-gray-600">Not Ortalaması</p>
                  <p className="text-2xl font-bold text-teal-600">
                    {grade?.average ? grade.average.toFixed(2) : '0.00'}
                  </p>
                </div>
                <div className="p-3 bg-gradient-to-br from-orange-50 to-orange-100 rounded-lg">
                  <p className="text-xs text-gray-600">Artı/Eksi</p>
                  <p className="text-2xl font-bold text-orange-600">
                    {plusminus ? (plusminus.plus - plusminus.minus) : 0}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </Card>

        {/* Details Tabs */}
        <Tabs defaultValue="grades" className="w-full">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger data-testid="grades-tab" value="grades">
              <BookOpen className="w-4 h-4 mr-2" />
              Notlar
            </TabsTrigger>
            <TabsTrigger data-testid="homework-tab" value="homework">
              <FileText className="w-4 h-4 mr-2" />
              Ödevler
            </TabsTrigger>
            <TabsTrigger data-testid="plusminus-tab" value="plusminus">
              <Award className="w-4 h-4 mr-2" />
              Artı/Eksi
            </TabsTrigger>
            <TabsTrigger data-testid="counseling-tab" value="counseling">
              <MessageSquare className="w-4 h-4 mr-2" />
              Görüşmeler
            </TabsTrigger>
          </TabsList>

          {/* Grades Tab */}
          <TabsContent value="grades">
            <Card className="p-6">
              <h3 className="text-xl font-bold mb-4">Not Durumu</h3>
              {grade ? (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                    <div className="p-4 border rounded-lg">
                      <p className="text-sm text-gray-600 mb-1">Yazılı 1</p>
                      <p className="text-2xl font-bold text-teal-600">{grade.exam1 || '-'}</p>
                    </div>
                    <div className="p-4 border rounded-lg">
                      <p className="text-sm text-gray-600 mb-1">Yazılı 2</p>
                      <p className="text-2xl font-bold text-teal-600">{grade.exam2 || '-'}</p>
                    </div>
                    <div className="p-4 border rounded-lg">
                      <p className="text-sm text-gray-600 mb-1">Yazılı 3</p>
                      <p className="text-2xl font-bold text-teal-600">{grade.exam3 || '-'}</p>
                    </div>
                    <div className="p-4 border rounded-lg">
                      <p className="text-sm text-gray-600 mb-1">Performans 1</p>
                      <p className="text-2xl font-bold text-purple-600">{grade.performance1 || '-'}</p>
                    </div>
                    <div className="p-4 border rounded-lg">
                      <p className="text-sm text-gray-600 mb-1">Performans 2</p>
                      <p className="text-2xl font-bold text-purple-600">{grade.performance2 || '-'}</p>
                    </div>
                    <div className="p-4 border rounded-lg">
                      <p className="text-sm text-gray-600 mb-1">Performans 3</p>
                      <p className="text-2xl font-bold text-purple-600">{grade.performance3 || '-'}</p>
                    </div>
                  </div>
                  <div className="p-6 bg-gradient-to-r from-orange-50 to-orange-100 rounded-xl">
                    <p className="text-sm text-gray-600 mb-2">ORTALAMA</p>
                    <p className="text-4xl font-bold text-orange-600">{grade.average.toFixed(2)}</p>
                  </div>
                </div>
              ) : (
                <p className="text-gray-500">Henüz not girilmemiş</p>
              )}
            </Card>
          </TabsContent>

          {/* Homework Tab */}
          <TabsContent value="homework">
            <Card className="p-6">
              <h3 className="text-xl font-bold mb-4">Ödev Değerlendirmeleri</h3>
              {homeworkEvals.length > 0 ? (
                <div className="space-y-3">
                  {homeworkEvals.map((hwEval, index) => (
                    <div key={index} className="p-4 border rounded-lg flex items-center justify-between">
                      <div>
                        <p className="font-semibold">{getHomeworkTitle(hwEval.homework_id)}</p>
                        {hwEval.status && (
                          <p className="text-sm text-gray-600">{getStatusLabel(hwEval.status)}</p>
                        )}
                      </div>
                      {hwEval.percentage !== undefined && (
                        <div className="text-right">
                          <p className="text-2xl font-bold text-teal-600">{hwEval.percentage.toFixed(1)}%</p>
                          <p className="text-xs text-gray-600">{hwEval.questions_answered} soru</p>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-gray-500">Henüz ödev değerlendirmesi yapılmamış</p>
              )}
            </Card>
          </TabsContent>

          {/* Plus/Minus Tab */}
          <TabsContent value="plusminus">
            <Card className="p-6">
              <h3 className="text-xl font-bold mb-4">Artı/Eksi Durumu</h3>
              {plusminus ? (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <div className="p-6 bg-gradient-to-br from-green-50 to-green-100 rounded-xl text-center">
                    <p className="text-sm text-gray-600 mb-2">Artı</p>
                    <p className="text-5xl font-bold text-green-600">{plusminus.plus}</p>
                  </div>
                  <div className="p-6 bg-gradient-to-br from-red-50 to-red-100 rounded-xl text-center">
                    <p className="text-sm text-gray-600 mb-2">Eksi</p>
                    <p className="text-5xl font-bold text-red-600">{plusminus.minus}</p>
                  </div>
                  <div className="p-6 bg-gradient-to-br from-orange-50 to-orange-100 rounded-xl text-center">
                    <p className="text-sm text-gray-600 mb-2">Toplam</p>
                    <p className="text-5xl font-bold text-orange-600">{plusminus.plus - plusminus.minus}</p>
                  </div>
                </div>
              ) : (
                <p className="text-gray-500">Artı/Eksi verisi yok</p>
              )}
            </Card>
          </TabsContent>

          {/* Counseling Tab */}
          <TabsContent value="counseling">
            <Card className="p-6">
              <h3 className="text-xl font-bold mb-4">Görüşme Geçmişi</h3>
              {counseling.length > 0 ? (
                <div className="space-y-4">
                  {counseling.map((record, index) => (
                    <Card key={index} className="p-4 border-l-4" style={{
                      borderLeftColor: record.meeting_type === 'student' ? '#14b8a6' : '#8b5cf6'
                    }}>
                      <div className="flex items-center justify-between mb-2">
                        <span className={`badge ${record.meeting_type === 'student' ? 'badge-info' : 'badge-warning'}`}>
                          {record.meeting_type === 'student' ? 'Öğrenci Görüşmesi' : 'Veli Görüşmesi'}
                        </span>
                        <span className="text-xs text-gray-500">{formatDate(record.created_at)}</span>
                      </div>
                      <p className="text-gray-700 whitespace-pre-wrap">{record.notes}</p>
                    </Card>
                  ))}
                </div>
              ) : (
                <p className="text-gray-500">Henüz görüşme kaydı bulunmamaktadır</p>
              )}
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
