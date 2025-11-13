import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { ArrowLeft, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const GradeEntry = () => {
  const navigate = useNavigate();
  const [students, setStudents] = useState([]);
  const [allGrades, setAllGrades] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [formData, setFormData] = useState({
    student_id: '',
    grade_type: 'Yazılı',
    grade_number: 1,
    grade_value: ''
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [studentsRes, gradesRes] = await Promise.all([
        axios.get(`${API}/students`),
        axios.get(`${API}/grades`)
      ]);
      setStudents(studentsRes.data);
      setAllGrades(gradesRes.data);
      setLoading(false);
    } catch (error) {
      console.error('Veri yüklenirken hata:', error);
      toast.error('Veriler yüklenemedi');
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!formData.student_id || !formData.grade_value) {
      toast.error('Lütfen tüm alanları doldurun');
      return;
    }

    try {
      await axios.post(`${API}/grades`, {
        student_id: formData.student_id,
        grade_type: formData.grade_type,
        grade_number: parseInt(formData.grade_number),
        grade_value: parseFloat(formData.grade_value)
      });
      toast.success('Not başarıyla eklendi');
      setIsDialogOpen(false);
      setFormData({
        student_id: '',
        grade_type: 'Yazılı',
        grade_number: 1,
        grade_value: ''
      });
      fetchData();
    } catch (error) {
      console.error('Not eklenirken hata:', error);
      toast.error('Not eklenemedi');
    }
  };

  const calculateAverage = (grades) => {
    if (grades.length === 0) return '-';
    const sum = grades.reduce((acc, grade) => acc + grade.grade_value, 0);
    return (sum / grades.length).toFixed(2);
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
              Not Girişi
            </h1>
          </div>

          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button data-testid="add-grade-button" className="rounded-xl bg-gradient-to-r from-cyan-600 to-emerald-600 hover:from-cyan-700 hover:to-emerald-700">
                <Plus className="w-4 h-4 mr-2" />
                Not Ekle
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[500px]">
              <DialogHeader>
                <DialogTitle>Yeni Not Ekle</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-4" data-testid="grade-form">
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
                  <Label htmlFor="grade_type">Not Tipi</Label>
                  <Select value={formData.grade_type} onValueChange={(value) => setFormData({...formData, grade_type: value})}>
                    <SelectTrigger data-testid="grade-type-select">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Yazılı">Yazılı</SelectItem>
                      <SelectItem value="Performans">Performans</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="grade_date">Tarih</Label>
                  <Input
                    id="grade_date"
                    type="date"
                    value={formData.grade_date}
                    onChange={(e) => setFormData({...formData, grade_date: e.target.value})}
                    data-testid="grade-date-input"
                  />
                </div>

                <div>
                  <Label htmlFor="grade_value">Not</Label>
                  <Input
                    id="grade_value"
                    type="number"
                    step="0.01"
                    min="0"
                    max="100"
                    value={formData.grade_value}
                    onChange={(e) => setFormData({...formData, grade_value: e.target.value})}
                    data-testid="grade-value-input"
                    placeholder="0-100 arası"
                  />
                </div>

                <div>
                  <Label htmlFor="description">Açıklama (Opsiyonel)</Label>
                  <Input
                    id="description"
                    value={formData.description}
                    onChange={(e) => setFormData({...formData, description: e.target.value})}
                    data-testid="description-input"
                    placeholder="Ek açıklama"
                  />
                </div>

                <Button type="submit" className="w-full rounded-xl" data-testid="submit-grade-button">
                  Not Ekle
                </Button>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        <div className="bg-white/80 backdrop-blur-sm rounded-2xl shadow-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full" data-testid="grades-table">
              <thead className="bg-gradient-to-r from-cyan-600 to-emerald-600 text-white">
                <tr>
                  <th className="px-6 py-4 text-left font-semibold">Öğrenci Adı</th>
                  <th className="px-6 py-4 text-center font-semibold">Yazılı Notları</th>
                  <th className="px-6 py-4 text-center font-semibold">Performans Notları</th>
                </tr>
              </thead>
              <tbody>
                {allGrades.map((item, index) => {
                  const yaziliGrades = item.grades.filter(g => g.grade_type === 'Yazılı');
                  const performansGrades = item.grades.filter(g => g.grade_type === 'Performans');
                  
                  return (
                    <tr
                      key={item.student_id}
                      data-testid={`grade-row-${index}`}
                      className="border-b border-slate-200 hover:bg-cyan-50/50 transition-colors"
                    >
                      <td className="px-6 py-4 font-medium text-slate-800">{item.student_name}</td>
                      <td className="px-6 py-4">
                        <div className="space-y-1">
                          {yaziliGrades.length > 0 ? (
                            yaziliGrades.map((grade, idx) => (
                              <div key={idx} className="text-center">
                                <span className="inline-block px-3 py-1 bg-blue-100 text-blue-700 rounded-lg text-sm font-medium">
                                  {grade.grade_date}: {grade.grade_value}
                                  {grade.description && ` (${grade.description})`}
                                </span>
                              </div>
                            ))
                          ) : (
                            <div className="text-center text-slate-400 text-sm">Not girilmedi</div>
                          )}
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="space-y-1">
                          {performansGrades.length > 0 ? (
                            performansGrades.map((grade, idx) => (
                              <div key={idx} className="text-center">
                                <span className="inline-block px-3 py-1 bg-emerald-100 text-emerald-700 rounded-lg text-sm font-medium">
                                  {grade.grade_date}: {grade.grade_value}
                                  {grade.description && ` (${grade.description})`}
                                </span>
                              </div>
                            ))
                          ) : (
                            <div className="text-center text-slate-400 text-sm">Not girilmedi</div>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};

export default GradeEntry;