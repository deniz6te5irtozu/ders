import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { ArrowLeft, Plus, Minus, Shuffle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { toast } from 'sonner';
import { api } from '@/utils/api';

export default function PlusMinusPage() {
  const navigate = useNavigate();
  const [classes, setClasses] = useState([]);
  const [selectedClass, setSelectedClass] = useState(null);
  const [selectedSection, setSelectedSection] = useState(null);
  const [classPlusMinus, setClassPlusMinus] = useState([]);
  const [showRandomDialog, setShowRandomDialog] = useState(false);
  const [randomStudent, setRandomStudent] = useState(null);

  useEffect(() => {
    loadClasses();
  }, []);

  useEffect(() => {
    if (selectedClass && selectedSection) {
      loadClassPlusMinus();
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

  const loadClassPlusMinus = async () => {
    try {
      const data = await api.get(`/plusminus/class/${selectedClass}/${selectedSection}`);
      setClassPlusMinus(data);
    } catch (error) {
      toast.error('Veriler yüklenemedi');
    }
  };

  const handlePlusMinusUpdate = async (studentId, currentPlus, currentMinus, type) => {
    try {
      const newData = {
        student_id: studentId,
        plus: type === 'plus' ? currentPlus + 1 : currentPlus,
        minus: type === 'minus' ? currentMinus + 1 : currentMinus
      };
      await api.put('/plusminus', newData);
      loadClassPlusMinus();
      
      if (randomStudent && randomStudent.id === studentId) {
        setRandomStudent(prev => ({
          ...prev,
          plusminus: newData
        }));
      }
    } catch (error) {
      toast.error('Güncelleme başarısız');
    }
  };

  const selectRandomStudent = async () => {
    if (!selectedClass || !selectedSection) {
      toast.error('Lütfen sınıf ve şube seçin');
      return;
    }
    
    try {
      const student = await api.get(`/random-student/${selectedClass}/${selectedSection}`);
      const pmData = await api.get(`/plusminus/${student.id}`);
      setRandomStudent({
        ...student,
        plusminus: pmData
      });
      setShowRandomDialog(true);
    } catch (error) {
      toast.error('Rastgele öğrenci seçilemedi');
    }
  };

  const selectAnotherRandom = async () => {
    try {
      const student = await api.get(`/random-student/${selectedClass}/${selectedSection}`);
      const pmData = await api.get(`/plusminus/${student.id}`);
      setRandomStudent({
        ...student,
        plusminus: pmData
      });
    } catch (error) {
      toast.error('Rastgele öğrenci seçilemedi');
    }
  };

  const uniqueClasses = [...new Set(classes.map(c => c.name))];
  const sectionsForClass = classes.filter(c => c.name === selectedClass).map(c => c.section);

  return (
    <div data-testid="plusminus-page" className="min-h-screen p-6 sm:p-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-4">
            <Button data-testid="back-btn" variant="outline" size="icon" onClick={() => navigate('/')}>
              <ArrowLeft className="w-5 h-5" />
            </Button>
            <div>
              <h1 className="text-3xl sm:text-4xl font-bold gradient-text">Artı / Eksi</h1>
              <p className="text-gray-600 mt-1">Öğrenci artı ve eksi puanları</p>
            </div>
          </div>
          {selectedClass && selectedSection && (
            <Button data-testid="random-student-btn" onClick={selectRandomStudent}>
              <Shuffle className="w-5 h-5 mr-2" />
              Rastgele Öğrenci Seç
            </Button>
          )}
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

        {/* Student List */}
        {selectedClass && selectedSection && classPlusMinus.length > 0 && (
          <Card className="p-6">
            <h3 className="text-xl font-bold mb-4">{selectedClass}/{selectedSection} Sınıfı</h3>
            <div className="space-y-3">
              {classPlusMinus.map((item, index) => (
                <div
                  key={item.student.id}
                  data-testid={`student-pm-${index}`}
                  className="flex items-center justify-between p-4 bg-white rounded-lg border hover:border-teal-500 transition-colors"
                >
                  <div className="flex-1">
                    <Link 
                      to={`/student/${item.student.id}`}
                      className="font-semibold text-lg text-teal-600 hover:text-teal-700 hover:underline cursor-pointer"
                    >
                      {item.student.full_name}
                    </Link>
                    <p className="text-sm text-gray-600">{item.student.school_number}</p>
                  </div>
                  <div className="flex items-center gap-6">
                    <div className="flex items-center gap-2">
                      <Button
                        data-testid={`plus-btn-${index}`}
                        size="sm"
                        className="bg-gradient-to-r from-green-500 to-green-600 hover:from-green-600 hover:to-green-700"
                        onClick={() => handlePlusMinusUpdate(item.student.id, item.plusminus.plus, item.plusminus.minus, 'plus')}
                      >
                        <Plus className="w-4 h-4" />
                      </Button>
                      <span data-testid={`plus-count-${index}`} className="text-2xl font-bold text-green-600 min-w-[40px] text-center">
                        {item.plusminus.plus}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Button
                        data-testid={`minus-btn-${index}`}
                        size="sm"
                        className="bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700"
                        onClick={() => handlePlusMinusUpdate(item.student.id, item.plusminus.plus, item.plusminus.minus, 'minus')}
                      >
                        <Minus className="w-4 h-4" />
                      </Button>
                      <span data-testid={`minus-count-${index}`} className="text-2xl font-bold text-red-600 min-w-[40px] text-center">
                        {item.plusminus.minus}
                      </span>
                    </div>
                    <div className="ml-4">
                      <span data-testid={`total-${index}`} className="text-2xl font-bold text-gray-700">
                        Toplam: {item.plusminus.plus - item.plusminus.minus}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        )}

        {/* Random Student Dialog */}
        <Dialog open={showRandomDialog} onOpenChange={setShowRandomDialog}>
          <DialogContent data-testid="random-student-dialog" className="max-w-lg">
            <DialogHeader>
              <DialogTitle>Rastgele Seçilen Öğrenci</DialogTitle>
            </DialogHeader>
            {randomStudent && (
              <div className="space-y-6">
                <div className="text-center p-6 bg-gradient-to-br from-teal-50 to-purple-50 rounded-xl">
                  <h3 className="text-3xl font-bold mb-2">{randomStudent.full_name}</h3>
                  <p className="text-gray-600">{randomStudent.class_name}/{randomStudent.section} - {randomStudent.school_number}</p>
                </div>
                
                <div className="flex items-center justify-center gap-8">
                  <div className="flex flex-col items-center">
                    <Button
                      data-testid="random-plus-btn"
                      size="lg"
                      className="w-20 h-20 rounded-full bg-gradient-to-r from-green-500 to-green-600 hover:from-green-600 hover:to-green-700"
                      onClick={() => handlePlusMinusUpdate(randomStudent.id, randomStudent.plusminus.plus, randomStudent.plusminus.minus, 'plus')}
                    >
                      <Plus className="w-8 h-8" />
                    </Button>
                    <span data-testid="random-plus-count" className="text-3xl font-bold text-green-600 mt-2">
                      {randomStudent.plusminus.plus}
                    </span>
                  </div>
                  
                  <div className="flex flex-col items-center">
                    <Button
                      data-testid="random-minus-btn"
                      size="lg"
                      className="w-20 h-20 rounded-full bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700"
                      onClick={() => handlePlusMinusUpdate(randomStudent.id, randomStudent.plusminus.plus, randomStudent.plusminus.minus, 'minus')}
                    >
                      <Minus className="w-8 h-8" />
                    </Button>
                    <span data-testid="random-minus-count" className="text-3xl font-bold text-red-600 mt-2">
                      {randomStudent.plusminus.minus}
                    </span>
                  </div>
                </div>
                
                <div className="text-center">
                  <p className="text-sm text-gray-600 mb-2">Toplam</p>
                  <p data-testid="random-total" className="text-4xl font-bold text-gray-800">
                    {randomStudent.plusminus.plus - randomStudent.plusminus.minus}
                  </p>
                </div>
                
                <Button data-testid="another-random-btn" className="w-full" variant="outline" onClick={selectAnotherRandom}>
                  <Shuffle className="w-5 h-5 mr-2" />
                  Başka Rastgele Öğrenci Seç
                </Button>
              </div>
            )}
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}