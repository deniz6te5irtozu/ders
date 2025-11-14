import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Plus, User, Users as UsersIcon, MessageSquare } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { toast } from 'sonner';
import { api } from '@/utils/api';

export default function CounselingPage() {
  const navigate = useNavigate();
  const [classes, setClasses] = useState([]);
  const [selectedClass, setSelectedClass] = useState(null);
  const [selectedSection, setSelectedSection] = useState(null);
  const [students, setStudents] = useState([]);
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [meetingType, setMeetingType] = useState('student');
  const [notes, setNotes] = useState('');
  const [counselingRecords, setCounselingRecords] = useState([]);
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [viewMode, setViewMode] = useState('add'); // 'add' or 'view'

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

  const handleClassClick = async (className, section) => {
    setSelectedClass(className);
    setSelectedSection(section);
    try {
      const studentsData = await api.get(`/students?class_name=${className}&section=${section}`);
      setStudents(studentsData);
    } catch (error) {
      toast.error('Öğrenciler yüklenemedi');
    }
  };

  const loadCounselingRecords = async (studentId) => {
    try {
      const data = await api.get(`/counseling/${studentId}`);
      setCounselingRecords(data);
    } catch (error) {
      toast.error('Kayıtlar yüklenemedi');
    }
  };

  const handleOpenAddDialog = (student, type) => {
    setSelectedStudent(student);
    setMeetingType(type);
    setNotes('');
    setShowAddDialog(true);
  };

  const handleSaveCounseling = async () => {
    if (!selectedStudent || !notes) {
      toast.error('Lütfen not girin');
      return;
    }

    try {
      await api.post('/counseling', {
        student_id: selectedStudent.id,
        meeting_type: meetingType,
        notes: notes
      });
      toast.success('Görüşme kaydedildi');
      setNotes('');
      setShowAddDialog(false);
    } catch (error) {
      toast.error('Görüşme kaydedilemedi');
    }
  };

  const handleViewRecords = async (student) => {
    setSelectedStudent(student);
    await loadCounselingRecords(student.id);
    setViewMode('view');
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

  return (
    <div data-testid="counseling-page" className="min-h-screen p-6 sm:p-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-4">
            <Button data-testid="back-btn" variant="outline" size="icon" onClick={() => navigate('/')}>
              <ArrowLeft className="w-5 h-5" />
            </Button>
            <div>
              <h1 className="text-3xl sm:text-4xl font-bold gradient-text">Rehberlik</h1>
              <p className="text-gray-600 mt-1">Öğrenci ve veli görüşmeleri</p>
            </div>
          </div>
          {selectedClass && viewMode === 'add' && (
            <Button variant="outline" onClick={() => {
              setSelectedClass(null);
              setSelectedSection(null);
              setStudents([]);
            }}>
              Sınıflara Dön
            </Button>
          )}
          {viewMode === 'view' && (
            <Button variant="outline" onClick={() => {
              setViewMode('add');
              setSelectedStudent(null);
              setCounselingRecords([]);
            }}>
              Listeye Dön
            </Button>
          )}
        </div>

        {/* Class List or Student List */}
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
                  <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-green-500 to-green-600 flex items-center justify-center mb-4">
                    <MessageSquare className="w-6 h-6 text-white" />
                  </div>
                  <h3 className="text-2xl font-bold">{cls.name}/{cls.section}</h3>
                  <p className="text-sm text-gray-600 mt-2">Görüşmeleri görüntüle</p>
                </Card>
              ))}
            </div>
          </div>
        ) : viewMode === 'add' ? (
          <div>
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl font-bold">{selectedClass}/{selectedSection} Sınıfı Öğrencileri</h3>
            </div>

            {students.length > 0 ? (
              <div className="grid grid-cols-1 gap-4">
                {students.map((student) => (
                  <Card key={student.id} className="p-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <h4 className="text-lg font-bold mb-1">{student.full_name}</h4>
                        <p className="text-sm text-gray-600">{student.school_number}</p>
                      </div>
                      <div className="flex gap-2">
                        <Button 
                          data-testid={`student-meeting-${student.id}`}
                          size="sm"
                          className="bg-gradient-to-r from-teal-500 to-teal-600"
                          onClick={() => handleOpenAddDialog(student, 'student')}
                        >
                          <User className="w-4 h-4 mr-2" />
                          Öğrenci Görüşmesi
                        </Button>
                        <Button 
                          data-testid={`parent-meeting-${student.id}`}
                          size="sm"
                          className="bg-gradient-to-r from-purple-500 to-purple-600"
                          onClick={() => handleOpenAddDialog(student, 'parent')}
                        >
                          <UsersIcon className="w-4 h-4 mr-2" />
                          Veli Görüşmesi
                        </Button>
                        <Button 
                          data-testid={`view-records-${student.id}`}
                          size="sm"
                          variant="outline"
                          onClick={() => handleViewRecords(student)}
                        >
                          <MessageSquare className="w-4 h-4 mr-2" />
                          Kayıtlar
                        </Button>
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
            ) : (
              <Card className="p-12 text-center">
                <p className="text-gray-500">Bu sınıfta öğrenci bulunmamaktadır.</p>
              </Card>
            )}
          </div>
        ) : (
          <div>
            <div className="mb-6">
              <h3 className="text-xl font-bold mb-2">{selectedStudent?.full_name}</h3>
              <p className="text-gray-600">{selectedClass}/{selectedSection} - {selectedStudent?.school_number}</p>
            </div>

            {counselingRecords.length > 0 ? (
              <div className="space-y-4">
                {counselingRecords.map((record, index) => (
                  <Card key={record.id} data-testid={`counseling-record-${index}`} className="p-4 border-l-4" style={{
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
              <Card className="p-12 text-center">
                <p className="text-gray-500">Bu öğrenci için henüz görüşme kaydı bulunmamaktadır.</p>
              </Card>
            )}
          </div>
        )}

        {/* Add Counseling Dialog */}
        <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
          <DialogContent data-testid="add-counseling-dialog" className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>
                {meetingType === 'student' ? 'Öğrenci Görüşmesi' : 'Veli Görüşmesi'}
              </DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div className="p-4 bg-gray-50 rounded-lg">
                <p className="font-semibold">{selectedStudent?.full_name}</p>
                <p className="text-sm text-gray-600">{selectedClass}/{selectedSection} - {selectedStudent?.school_number}</p>
              </div>
              <div>
                <Label>Görüşme Notları</Label>
                <Textarea
                  data-testid="counseling-notes-textarea"
                  placeholder="Görüşme detaylarını buraya yazın..."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  rows={8}
                />
              </div>
              <Button data-testid="save-counseling-btn" className="w-full" onClick={handleSaveCounseling}>
                Kaydet
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}
