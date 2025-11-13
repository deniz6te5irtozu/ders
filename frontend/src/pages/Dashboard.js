import React from 'react';
import { useNavigate } from 'react-router-dom';
import { BookOpen, Users, GraduationCap, MessageSquare, ClipboardList, FileText } from 'lucide-react';
import { Button } from '@/components/ui/button';

const Dashboard = () => {
  const navigate = useNavigate();

  const navigationCards = [
    {
      title: 'Sınıf Listesi',
      description: 'Öğrenci listesini yönetin, +/- verin',
      icon: Users,
      path: '/class-list',
      color: 'from-cyan-500 to-blue-500'
    },
    {
      title: 'Not Girişi',
      description: 'Yazılı ve performans notları',
      icon: GraduationCap,
      path: '/grades',
      color: 'from-emerald-500 to-teal-500'
    },
    {
      title: 'Rehberlik',
      description: 'Öğrenci ve veli görüşmeleri',
      icon: MessageSquare,
      path: '/counseling',
      color: 'from-blue-500 to-cyan-500'
    },
    {
      title: 'Ödev Takibi',
      description: 'Ödev durumlarını takip edin',
      icon: ClipboardList,
      path: '/homework',
      color: 'from-teal-500 to-emerald-500'
    },
    {
      title: 'PDF Çıktı',
      description: 'Raporları PDF olarak indirin',
      icon: FileText,
      path: '/reports',
      color: 'from-purple-500 to-pink-500'
    }
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-cyan-50 via-blue-50 to-emerald-50">
      <div className="app-container py-12">
        <div className="text-center mb-12" data-testid="dashboard-header">
          <div className="flex items-center justify-center mb-4">
            <BookOpen className="w-16 h-16 text-cyan-600" />
          </div>
          <h1 className="text-5xl lg:text-6xl font-bold mb-4" style={{
            background: 'linear-gradient(135deg, #0891b2 0%, #059669 100%)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            backgroundClip: 'text'
          }}>
            Ders Takip Programı
          </h1>
          <p className="text-lg text-slate-600">Öğrenci yönetimi ve takip sistemi</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 max-w-6xl mx-auto">
          {navigationCards.map((card, index) => {
            const Icon = card.icon;
            return (
              <div
                key={index}
                data-testid={`nav-card-${card.path}`}
                className="group relative bg-white/80 backdrop-blur-sm rounded-2xl p-8 shadow-lg hover:shadow-2xl transition-all duration-300 cursor-pointer border border-white/50 overflow-hidden"
                onClick={() => navigate(card.path)}
              >
                <div className={`absolute inset-0 bg-gradient-to-br ${card.color} opacity-0 group-hover:opacity-5 transition-opacity duration-300`}></div>
                
                <div className="relative z-10">
                  <div className={`w-16 h-16 rounded-xl bg-gradient-to-br ${card.color} flex items-center justify-center mb-4 group-hover:scale-110 transition-transform duration-300`}>
                    <Icon className="w-8 h-8 text-white" />
                  </div>
                  
                  <h3 className="text-2xl font-bold text-slate-800 mb-2 group-hover:text-cyan-700 transition-colors duration-300">
                    {card.title}
                  </h3>
                  
                  <p className="text-slate-600">
                    {card.description}
                  </p>
                </div>

                <div className="absolute bottom-0 right-0 w-32 h-32 bg-gradient-to-br from-transparent to-slate-100/50 rounded-tl-full opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default Dashboard;