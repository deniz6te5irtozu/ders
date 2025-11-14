import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';
import { api } from '@/utils/api';

export default function GradesPage() {
  const navigate = useNavigate();
  const [classes, setClasses] = useState([]);
  const [selectedClass, setSelectedClass] = useState(null);
  const [selectedSection, setSelectedSection] = useState(null);
  const [classGrades, setClassGrades] = useState([]);

  useEffect(() => {
    loadClasses();
  }, []);

  useEffect(() => {
    if (selectedClass && selectedSection) {
      loadClassGrades();
    }
  }, [selectedClass, selectedSection]);

  const loadClasses = async () => {
    try {
      const data = await api.get('/classes');
      setClasses(data);
    } catch (error) {
      toast.error('Sınıflar yüklenemedi');
    }
  };

  const loadClassGrades = async () => {
    try {
      const data = await api.get(`/grades/class/${selectedClass}/${selectedSection}`);
      setClassGrades(data);
    } catch (error) {
      toast.error('Notlar yüklenemedi');
    }
  };

  const handleGradeUpdate = async (studentId, field, value) => {
    try {
      await api.put('/grades', {
        student_id: studentId,
        [field]: value
      });
      loadClassGrades();
    } catch (error) {
      toast.error('Not güncellenemedi');
    }
  };

  const uniqueClasses = [...new Set(classes.map(c => c.name))];
  const sectionsForClass = classes.filter(c => c.name === selectedClass).map(c => c.section);

  return (
    <div data-testid="grades-page" className="min-h-screen p-6 sm:p-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex items-center gap-4 mb-8">
          <Button data-testid="back-btn" variant="outline" size="icon" onClick={() => navigate('/')}>
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <div>
            <h1 className="text-3xl sm:text-4xl font-bold gradient-text">Ders Notu</h1>
            <p className="text-gray-600 mt-1">Yazılı ve performans notlarını girin</p>
          </div>
        </div>

        {/* Class Selection */}
        <Card className="p-6 mb-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-medium mb-2 block">Sınıf Seçin</label>
              <Select value={selectedClass} onValueChange={setSelectedClass}>
                <SelectTrigger data-testid="class-select">
                  <SelectValue placeholder="Sınıf seçin" />
                </SelectTrigger>
                <SelectContent>
                  {uniqueClasses.map((className) => (
                    <SelectItem key={className} value={className}>{className}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="text-sm font-medium mb-2 block">Şube Seçin</label>
              <Select value={selectedSection} onValueChange={setSelectedSection} disabled={!selectedClass}>
                <SelectTrigger data-testid="section-select">
                  <SelectValue placeholder="Şube seçin" />
                </SelectTrigger>
                <SelectContent>
                  {sectionsForClass.map((section) => (
                    <SelectItem key={section} value={section}>{section}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </Card>

        {/* Grades Table */}
        {selectedClass && selectedSection && classGrades.length > 0 && (
          <Card className="p-6 overflow-x-auto">
            <h3 className="text-xl font-bold mb-4">{selectedClass}/{selectedSection} Sınıfı Notları</h3>
            <div className="overflow-x-auto">
              <table className="w-full border-collapse">
                <thead>
                  <tr className="bg-gradient-to-r from-teal-50 to-purple-50">
                    <th className="border p-3 text-left font-semibold">Ad Soyad</th>
                    <th className="border p-3 text-center font-semibold">Yazılı 1</th>
                    <th className="border p-3 text-center font-semibold">Yazılı 2</th>
                    <th className="border p-3 text-center font-semibold">Yazılı 3</th>
                    <th className="border p-3 text-center font-semibold">Perf. 1</th>
                    <th className="border p-3 text-center font-semibold">Perf. 2</th>
                    <th className="border p-3 text-center font-semibold">Perf. 3</th>
                    <th className="border p-3 text-center font-semibold bg-gradient-to-r from-orange-100 to-orange-200">Ortalama</th>
                  </tr>
                </thead>
                <tbody>
                  {classGrades.map((item, index) => (
                    <tr key={item.student.id} data-testid={`grade-row-${index}`} className="hover:bg-gray-50">
                      <td className="border p-3 font-medium">
                        <Link 
                          to={`/student/${item.student.id}`}
                          className="text-teal-600 hover:text-teal-700 hover:underline cursor-pointer"
                        >
                          {item.student.full_name}
                        </Link>
                      </td>
                      {['exam1', 'exam2', 'exam3', 'performance1', 'performance2', 'performance3'].map((field) => (
                        <td key={field} className="border p-2">
                          <Input
                            data-testid={`grade-${field}-${index}`}
                            type="text"
                            className="w-20 text-center"
                            value={item.grade[field] || ''}
                            onChange={(e) => handleGradeUpdate(item.student.id, field, e.target.value)}
                            placeholder="0-100"
                          />
                        </td>
                      ))}
                      <td className="border p-3 text-center font-bold text-lg">
                        <span data-testid={`average-${index}`} className="px-3 py-1 rounded-full bg-gradient-to-r from-orange-500 to-orange-600 text-white">
                          {item.grade.average ? item.grade.average.toFixed(2) : '0.00'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="text-sm text-gray-500 mt-4">
              * 'g' veya 'k' yazarsanız not sıfır olarak hesaplanır
            </p>
          </Card>
        )}

        {selectedClass && selectedSection && classGrades.length === 0 && (
          <Card className="p-12 text-center">
            <p className="text-gray-500">Bu sınıfta henüz öğrenci bulunmamaktadır.</p>
          </Card>
        )}
      </div>
    </div>
  );
}