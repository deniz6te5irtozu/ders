import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Plus, User, Users } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { toast } from 'sonner';
import { api } from '@/utils/api';

export default function CounselingPage() {
  const navigate = useNavigate();
  const [students, setStudents] = useState([]);
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [meetingType, setMeetingType] = useState('student'); // 'student' or 'parent'
  const [notes, setNotes] = useState('');
  const [counselingRecords, setCounselingRecords] = useState([]);
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [viewTab, setViewTab] = useState('add');

  useEffect(() => {
    loadStudents();
  }, []);

  useEffect(() => {
    if (selectedStudent && viewTab === 'view') {
      loadCounselingRecords();
    }
  }, [selectedStudent, viewTab]);

  const loadStudents = async () => {
    try {
      const data = await api.get('/students');
      setStudents(data);
    } catch (error) {
      toast.error('Öğrenciler yüklenemedi');
    }
  };

  const loadCounselingRecords = async () => {
    if (!selectedStudent) return;
    try {
      const data = await api.get(`/counseling/${selectedStudent}`);
      setCounselingRecords(data);
    } catch (error) {
      toast.error('Kayıtlar yüklenemedi');
    }
  };

  const handleSaveCounseling = async () => {
    if (!selectedStudent || !notes) {
      toast.error('Lütfen öğrenci seçin ve not girin');
      return;
    }

    try {
      await api.post('/counseling', {
        student_id: selectedStudent,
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
      <div className="max-w-5xl mx-auto">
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
          <Button data-testid="add-counseling-btn" onClick={() => setShowAddDialog(true)}>
            <Plus className="w-5 h-5 mr-2" />
            Yeni Görüşme
          </Button>
        </div>

        {/* Tabs */}
        <Tabs value={viewTab} onValueChange={setViewTab} className="w-full">
          <TabsList className="grid w-full max-w-md grid-cols-2 mb-6">
            <TabsTrigger data-testid="add-meeting-tab" value="add">Görüşme Ekle</TabsTrigger>
            <TabsTrigger data-testid="view-meetings-tab" value="view">Görüşmeleri Gör</TabsTrigger>
          </TabsList>

          {/* Add Meeting Tab */}
          <TabsContent value="add">
            <Card className="p-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                <Card data-testid="student-meeting-card" className="p-6 cursor-pointer card-hover" onClick={() => {
                  setMeetingType('student');
                  setShowAddDialog(true);
                }}>
                  <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-teal-500 to-teal-600 flex items-center justify-center mb-4">
                    <User className="w-6 h-6 text-white" />
                  </div>
                  <h3 className="text-xl font-bold mb-2">Öğrenci Görüşmesi</h3>
                  <p className="text-sm text-gray-600">Öğrenci ile yapılan görüşme</p>
                </Card>

                <Card data-testid="parent-meeting-card" className="p-6 cursor-pointer card-hover" onClick={() => {
                  setMeetingType('parent');
                  setShowAddDialog(true);
                }}>
                  <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-purple-500 to-purple-600 flex items-center justify-center mb-4">
                    <Users className="w-6 h-6 text-white" />
                  </div>
                  <h3 className="text-xl font-bold mb-2">Veli Görüşmesi</h3>
                  <p className="text-sm text-gray-600">Veli ile yapılan görüşme</p>
                </Card>
              </div>
            </Card>
          </TabsContent>

          {/* View Meetings Tab */}
          <TabsContent value="view">
            <Card className="p-6">
              <div className="mb-6">
                <Label>Öğrenci Seçin</Label>
                <Select value={selectedStudent} onValueChange={setSelectedStudent}>
                  <SelectTrigger data-testid="view-student-select">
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

              {counselingRecords.length > 0 && (
                <div className="space-y-4">
                  <h3 className="text-lg font-semibold">Görüşme Geçmişi</h3>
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
              )}

              {selectedStudent && counselingRecords.length === 0 && (
                <div className="text-center py-12 text-gray-500">
                  Bu öğrenci için henüz görüşme kaydı bulunmamaktadır.
                </div>
              )}
            </Card>
          </TabsContent>
        </Tabs>

        {/* Add Counseling Dialog */}
        <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
          <DialogContent data-testid="add-counseling-dialog" className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>
                {meetingType === 'student' ? 'Öğrenci Görüşmesi' : 'Veli Görüşmesi'}
              </DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label>Öğrenci Seçin</Label>
                <Select value={selectedStudent} onValueChange={setSelectedStudent}>
                  <SelectTrigger data-testid="counseling-student-select">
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