import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Code, Heart } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';

export default function AboutPage() {
  const navigate = useNavigate();

  return (
    <div data-testid="about-page" className="min-h-screen p-6 sm:p-8">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="flex items-center gap-4 mb-8">
          <Button data-testid="back-btn" variant="outline" size="icon" onClick={() => navigate('/')}>
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <div>
            <h1 className="text-3xl sm:text-4xl font-bold gradient-text">Hakkında</h1>
            <p className="text-gray-600 mt-1">Program bilgileri</p>
          </div>
        </div>

        <Card className="p-8 sm:p-12 text-center space-y-8">
          <div className="w-24 h-24 mx-auto rounded-full bg-gradient-to-br from-teal-500 to-purple-600 flex items-center justify-center">
            <Code className="w-12 h-12 text-white" />
          </div>
          
          <div>
            <h2 className="text-3xl sm:text-4xl font-bold mb-4">Ders Takip Programı</h2>
            <p className="text-xl text-gray-600 mb-6">Versiyon 1.0</p>
          </div>

          <div className="py-8 border-t border-b border-gray-200">
            <p className="text-lg sm:text-xl text-gray-700 leading-relaxed">
              Bu program <span className="font-bold text-teal-600">arymatematik</span> tarafından hazırlanmıştır.
            </p>
          </div>

          <div className="space-y-4 text-gray-600">
            <p className="flex items-center justify-center gap-2">
              <Heart className="w-5 h-5 text-red-500 fill-red-500" />
              <span>Öğretmenler için modern bir çözüm</span>
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-8">
              <div className="p-4 bg-gradient-to-br from-teal-50 to-teal-100 rounded-xl">
                <p className="text-2xl font-bold text-teal-600 mb-1">Kayıt Yönetimi</p>
                <p className="text-sm text-gray-600">Öğrenci ve sınıf kayıtları</p>
              </div>
              <div className="p-4 bg-gradient-to-br from-purple-50 to-purple-100 rounded-xl">
                <p className="text-2xl font-bold text-purple-600 mb-1">Not Takibi</p>
                <p className="text-sm text-gray-600">Yazılı ve performans notları</p>
              </div>
              <div className="p-4 bg-gradient-to-br from-orange-50 to-orange-100 rounded-xl">
                <p className="text-2xl font-bold text-orange-600 mb-1">Rehberlik</p>
                <p className="text-sm text-gray-600">Görüşme kayıtları</p>
              </div>
            </div>
          </div>

          <div className="pt-8">
            <p className="text-sm text-gray-500">
              © 2025 arymatematik. Tüm hakları saklıdır.
            </p>
          </div>
        </Card>
      </div>
    </div>
  );
}