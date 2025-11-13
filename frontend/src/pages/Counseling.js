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
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { toast } from 'sonner';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const Counseling = () => {
  const navigate = useNavigate();
  const [students, setStudents] = useState([]);
  const [counselingRecords, setCounselingRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [formData, setFormData] = useState({
    student_id: '',
    counseling_type: 'Öğrenci',
    counseling_date: '',
    notes: ''
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [studentsRes, counselingRes] = await Promise.all([
        axios.get(`${API}/students`),
        axios.get(`${API}/counseling`)
      ]);
      setStudents(studentsRes.data);
      setCounselingRecords(counselingRes.data);
      setLoading(false);
    } catch (error) {
      console.error('Veri yüklenirken hata:', error);
      toast.error('Veriler yüklenemedi');
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!formData.student_id || !formData.counseling_date || !formData.notes) {
      toast.error('Lütfen tüm alanları doldurun');
      return;
    }

    try {
      await axios.post(`${API}/counseling`, formData);
      toast.success('Görüşme notu başarıyla eklendi');
      setIsDialogOpen(false);
      setFormData({
        student_id: '',
        counseling_type: 'Öğrenci',
        counseling_date: '',
        notes: ''
      });
      fetchData();
    } catch (error) {
      console.error('Not eklenirken hata:', error);
      toast.error('Not eklenemedi');
    }
  };

  const studentCounseling = counselingRecords.filter(c => c.counseling_type === 'Öğrenci');
  const parentCounseling = counselingRecords.filter(c => c.counseling_type === 'Veli');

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
              Rehberlik
            </h1>
          </div>

          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button data-testid="add-counseling-button" className="rounded-xl bg-gradient-to-r from-cyan-600 to-emerald-600 hover:from-cyan-700 hover:to-emerald-700">
                <Plus className="w-4 h-4 mr-2" />
                Görüşme Ekle
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[600px]">
              <DialogHeader>
                <DialogTitle>Yeni Görüşme Notu</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-4" data-testid="counseling-form">
                <div>
                  <Label htmlFor="student">Öğrenci</Label>
                  <Select value={formData.student_id} onValueChange={(value) => setFormData({...formData, student_id: value})}>
                    <SelectTrigger data-testid="student-select">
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

                <div>
                  <Label htmlFor="counseling_type">Görüşme Tipi</Label>
                  <Select value={formData.counseling_type} onValueChange={(value) => setFormData({...formData, counseling_type: value})}>
                    <SelectTrigger data-testid="counseling-type-select">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Öğrenci">Öğrenci Görüşmesi</SelectItem>
                      <SelectItem value="Veli">Veli Görüşmesi</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="counseling_date">Tarih</Label>
                  <Input
                    id="counseling_date"
                    type="date"
                    value={formData.counseling_date}
                    onChange={(e) => setFormData({...formData, counseling_date: e.target.value})}
                    data-testid="counseling-date-input"
                  />
                </div>

                <div>
                  <Label htmlFor="notes">Görüşme Notları</Label>
                  <Textarea
                    id="notes"
                    value={formData.notes}
                    onChange={(e) => setFormData({...formData, notes: e.target.value})}
                    data-testid="counseling-notes-input"
                    placeholder="Görüşme detaylarını yazın..."
                    rows={6}
                  />
                </div>

                <Button type="submit" className="w-full rounded-xl" data-testid="submit-counseling-button">
                  Kaydet
                </Button>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        <div className="bg-white/80 backdrop-blur-sm rounded-2xl shadow-xl p-6">
          <Tabs defaultValue="student" className="w-full" data-testid="counseling-tabs">
            <TabsList className="grid w-full grid-cols-2 mb-6">
              <TabsTrigger value="student" data-testid="student-tab">Öğrenci Görüşmeleri ({studentCounseling.length})</TabsTrigger>
              <TabsTrigger value="parent" data-testid="parent-tab">Veli Görüşmeleri ({parentCounseling.length})</TabsTrigger>
            </TabsList>
            
            <TabsContent value="student">
              <div className="space-y-4">
                {studentCounseling.length === 0 ? (
                  <div className="text-center py-12 text-slate-500" data-testid="empty-student-counseling">
                    Henüz öğrenci görüşmesi eklenmedi
                  </div>
                ) : (
                  studentCounseling.map((record, index) => {
                    const student = students.find(s => s.id === record.student_id);
                    return (
                      <div
                        key={record.id}
                        data-testid={`counseling-record-${index}`}
                        className="bg-gradient-to-br from-cyan-50 to-blue-50 rounded-xl p-6 border border-cyan-100"
                      >
                        <div className="flex items-start justify-between mb-3">
                          <div>
                            <h3 className="text-lg font-bold text-slate-800">{student?.name || 'Bilinmeyen Öğrenci'}</h3>
                            <p className="text-sm text-slate-500">{record.counseling_date}</p>
                          </div>
                          <span className="px-3 py-1 bg-cyan-600 text-white rounded-lg text-sm font-medium">
                            Öğrenci
                          </span>
                        </div>
                        <p className="text-slate-700 whitespace-pre-wrap">{record.notes}</p>
                      </div>
                    );
                  })
                )}
              </div>
            </TabsContent>
            
            <TabsContent value="parent">
              <div className="space-y-4">
                {parentCounseling.length === 0 ? (
                  <div className="text-center py-12 text-slate-500" data-testid="empty-parent-counseling">
                    Henüz veli görüşmesi eklenmedi
                  </div>
                ) : (
                  parentCounseling.map((record, index) => {
                    const student = students.find(s => s.id === record.student_id);
                    return (
                      <div
                        key={record.id}
                        data-testid={`parent-counseling-record-${index}`}
                        className="bg-gradient-to-br from-emerald-50 to-teal-50 rounded-xl p-6 border border-emerald-100"
                      >
                        <div className="flex items-start justify-between mb-3">
                          <div>
                            <h3 className="text-lg font-bold text-slate-800">{student?.name || 'Bilinmeyen Öğrenci'}</h3>
                            <p className="text-sm text-slate-500">{record.counseling_date}</p>
                          </div>
                          <span className="px-3 py-1 bg-emerald-600 text-white rounded-lg text-sm font-medium">
                            Veli
                          </span>
                        </div>
                        <p className="text-slate-700 whitespace-pre-wrap">{record.notes}</p>
                      </div>
                    );
                  })
                )}
              </div>
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </div>
  );
};

export default Counseling;