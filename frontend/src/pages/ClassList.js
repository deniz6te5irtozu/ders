import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { ArrowLeft, Upload, Plus, Minus, Shuffle, User, UserPlus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const ClassList = () => {
  const navigate = useNavigate();
  const [students, setStudents] = useState([]);
  const [scores, setScores] = useState({});
  const [loading, setLoading] = useState(true);
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    tc_no: '',
    birth_date: '',
    parent_name: '',
    parent_occupation: '',
    parent_phone: ''
  });

  useEffect(() => {
    fetchStudents();
    fetchScores();
  }, []);

  const fetchStudents = async () => {
    try {
      const response = await axios.get(`${API}/students`);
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
      toast.success(`Seçilen öğrenci: ${response.data.name}`, {
        duration: 5000
      });
    } catch (error) {
      console.error('Rastgele seçim hatası:', error);
      toast.error('Öğrenci seçilemedi');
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
              Sınıf Listesi
            </h1>
          </div>

          <div className="flex gap-3">
            <Button
              onClick={handleRandomPick}
              data-testid="random-pick-button"
              className="rounded-xl bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600"
            >
              <Shuffle className="w-4 h-4 mr-2" />
              Rastgele Seç
            </Button>
            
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
                    <th className="px-6 py-4 text-left font-semibold">Öğrenci Adı</th>
                    <th className="px-6 py-4 text-center font-semibold">Artı</th>
                    <th className="px-6 py-4 text-center font-semibold">Eksi</th>
                    <th className="px-6 py-4 text-center font-semibold">Toplam</th>
                    <th className="px-6 py-4 text-center font-semibold">İşlemler</th>
                    <th className="px-6 py-4 text-center font-semibold">Detay</th>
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
                        <td className="px-6 py-4 text-center">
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