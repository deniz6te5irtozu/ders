import { useNavigate } from 'react-router-dom';
import { BookOpen, Users, FileText, Award, FileCheck, UserCheck, Settings, Info } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';

export default function Dashboard() {
  const navigate = useNavigate();

  const menuItems = [
    {
      title: 'Kayıt İşlemleri',
      description: 'Öğrenci ve sınıf kayıtları',
      icon: Users,
      color: 'from-teal-500 to-teal-600',
      path: '/records',
      testId: 'kayit-islemleri-btn'
    },
    {
      title: 'Yazılı Notları',
      description: 'Yazılı ve performans notları',
      icon: BookOpen,
      color: 'from-purple-500 to-purple-600',
      path: '/grades',
      testId: 'ders-notu-btn'
    },
    {
      title: 'Ödev Ekle',
      description: 'Sınıf ödevleri ve değerlendirme',
      icon: FileText,
      color: 'from-orange-500 to-orange-600',
      path: '/homework',
      testId: 'odev-ekle-btn'
    },
    {
      title: 'Artı / Eksi',
      description: 'Öğrenci artı eksi puanları',
      icon: Award,
      color: 'from-pink-500 to-pink-600',
      path: '/plusminus',
      testId: 'arti-eksi-btn'
    },
    {
      title: 'Yazdır',
      description: 'PDF ve Excel çıktıları',
      icon: FileCheck,
      color: 'from-blue-500 to-blue-600',
      path: '/export',
      testId: 'yazdir-btn'
    },
    {
      title: 'Rehberlik',
      description: 'Öğrenci ve veli görüşmeleri',
      icon: UserCheck,
      color: 'from-green-500 to-green-600',
      path: '/counseling',
      testId: 'rehberlik-btn'
    },
    {
      title: 'Ayarlar',
      description: 'Yazı boyutu ve diğer ayarlar',
      icon: Settings,
      color: 'from-gray-500 to-gray-600',
      path: '/settings',
      testId: 'ayarlar-btn'
    },
    {
      title: 'Hakkında',
      description: 'Program bilgileri',
      icon: Info,
      color: 'from-cyan-500 to-cyan-600',
      path: '/about',
      testId: 'hakkinda-btn'
    },
  ];

  return (
    <div data-testid="dashboard" className="min-h-screen p-6 sm:p-8 lg:p-12">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="text-center mb-12 animate-fade-in">
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold mb-4 gradient-text">
            Ders Takip Programı
          </h1>
          <p className="text-base sm:text-lg text-gray-600">
            Öğrenci ve sınıf yönetimi için tüm araçlar
          </p>
        </div>

        {/* Menu Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {menuItems.map((item, index) => {
            const Icon = item.icon;
            return (
              <Card
                key={index}
                data-testid={item.testId}
                className="card-hover glass-morphism cursor-pointer group overflow-hidden relative"
                style={{ animationDelay: `${index * 0.1}s` }}
                onClick={() => navigate(item.path)}
              >
                {/* Gradient Background */}
                <div className={`absolute inset-0 bg-gradient-to-br ${item.color} opacity-0 group-hover:opacity-10 transition-opacity duration-300`}></div>
                
                <div className="p-6 relative z-10">
                  <div className={`w-14 h-14 rounded-2xl bg-gradient-to-br ${item.color} flex items-center justify-center mb-4 group-hover:scale-110 transition-transform duration-300`}>
                    <Icon className="w-7 h-7 text-white" />
                  </div>
                  <h3 className="text-xl font-bold mb-2 text-gray-800 group-hover:text-teal-600 transition-colors">
                    {item.title}
                  </h3>
                  <p className="text-sm text-gray-600">
                    {item.description}
                  </p>
                </div>
              </Card>
            );
          })}
        </div>
      </div>
    </div>
  );
}