import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { ArrowLeft, User, Phone, Briefcase, Calendar, CreditCard } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const StudentDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [student, setStudent] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchStudent();
  }, [id]);

  const fetchStudent = async () => {
    try {
      const response = await axios.get(`${API}/students/${id}`);
      setStudent(response.data);
      setLoading(false);
    } catch (error) {
      console.error('Öğrenci yüklenirken hata:', error);
      toast.error('Öğrenci bilgileri yüklenemedi');
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-xl">Yükleniyor...</div>
      </div>
    );
  }

  if (!student) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-slate-700 mb-4">Öğrenci bulunamadı</h2>
          <Button onClick={() => navigate('/class-list')}>Sınıf Listesine Dön</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-cyan-50 via-blue-50 to-emerald-50">
      <div className="app-container py-8">
        <div className="flex items-center gap-4 mb-8">
          <Button
            onClick={() => navigate('/class-list')}
            variant="outline"
            data-testid="back-button"
            className="rounded-xl"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Sınıf Listesi
          </Button>
          <h1 className="text-4xl lg:text-5xl font-bold" style={{
            background: 'linear-gradient(135deg, #0891b2 0%, #059669 100%)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            backgroundClip: 'text'
          }}>
            Öğrenci Detayı
          </h1>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Öğrenci Bilgileri */}
          <div className="bg-white/80 backdrop-blur-sm rounded-2xl p-8 shadow-xl" data-testid="student-info-card">
            <div className="flex items-center gap-4 mb-6">
              <div className="w-16 h-16 rounded-full bg-gradient-to-br from-cyan-500 to-emerald-500 flex items-center justify-center">
                <User className="w-8 h-8 text-white" />
              </div>
              <div>
                <h2 className="text-2xl font-bold text-slate-800">{student.name}</h2>
                <p className="text-slate-500">Öğrenci Bilgileri</p>
              </div>
            </div>

            <div className="space-y-4">
              {student.tc_no && (
                <div className="flex items-start gap-3" data-testid="tc-no-field">
                  <div className="w-10 h-10 rounded-lg bg-cyan-100 flex items-center justify-center flex-shrink-0">
                    <CreditCard className="w-5 h-5 text-cyan-600" />
                  </div>
                  <div>
                    <p className="text-sm text-slate-500">TC Kimlik No</p>
                    <p className="text-slate-800 font-medium">{student.tc_no}</p>
                  </div>
                </div>
              )}

              {student.birth_date && (
                <div className="flex items-start gap-3" data-testid="birth-date-field">
                  <div className="w-10 h-10 rounded-lg bg-emerald-100 flex items-center justify-center flex-shrink-0">
                    <Calendar className="w-5 h-5 text-emerald-600" />
                  </div>
                  <div>
                    <p className="text-sm text-slate-500">Doğum Tarihi</p>
                    <p className="text-slate-800 font-medium">{student.birth_date}</p>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Veli Bilgileri */}
          <div className="bg-white/80 backdrop-blur-sm rounded-2xl p-8 shadow-xl" data-testid="parent-info-card">
            <div className="flex items-center gap-4 mb-6">
              <div className="w-16 h-16 rounded-full bg-gradient-to-br from-blue-500 to-cyan-500 flex items-center justify-center">
                <User className="w-8 h-8 text-white" />
              </div>
              <div>
                <h2 className="text-2xl font-bold text-slate-800">Veli Bilgileri</h2>
                <p className="text-slate-500">İletişim ve Meslek</p>
              </div>
            </div>

            <div className="space-y-4">
              {student.parent_name && (
                <div className="flex items-start gap-3" data-testid="parent-name-field">
                  <div className="w-10 h-10 rounded-lg bg-blue-100 flex items-center justify-center flex-shrink-0">
                    <User className="w-5 h-5 text-blue-600" />
                  </div>
                  <div>
                    <p className="text-sm text-slate-500">Veli Adı</p>
                    <p className="text-slate-800 font-medium">{student.parent_name}</p>
                  </div>
                </div>
              )}

              {student.parent_occupation && (
                <div className="flex items-start gap-3" data-testid="parent-occupation-field">
                  <div className="w-10 h-10 rounded-lg bg-cyan-100 flex items-center justify-center flex-shrink-0">
                    <Briefcase className="w-5 h-5 text-cyan-600" />
                  </div>
                  <div>
                    <p className="text-sm text-slate-500">Meslek</p>
                    <p className="text-slate-800 font-medium">{student.parent_occupation}</p>
                  </div>
                </div>
              )}

              {student.parent_phone && (
                <div className="flex items-start gap-3" data-testid="parent-phone-field">
                  <div className="w-10 h-10 rounded-lg bg-emerald-100 flex items-center justify-center flex-shrink-0">
                    <Phone className="w-5 h-5 text-emerald-600" />
                  </div>
                  <div>
                    <p className="text-sm text-slate-500">Telefon</p>
                    <p className="text-slate-800 font-medium">{student.parent_phone}</p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default StudentDetail;