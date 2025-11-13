import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { toast } from 'sonner';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const GradeEntry = () => {
  const navigate = useNavigate();
  const [students, setStudents] = useState([]);
  const [allGrades, setAllGrades] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editingCell, setEditingCell] = useState(null);
  const [editValue, setEditValue] = useState('');
  const inputRef = useRef(null);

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

  const calculateAverage = (grades) => {
    if (grades.length === 0) return '-';
    const sum = grades.reduce((acc, grade) => acc + grade.grade_value, 0);
    return (sum / grades.length).toFixed(2);
  };

  const handleCellClick = (studentId, gradeType, gradeNumber, currentValue) => {
    setEditingCell({ studentId, gradeType, gradeNumber });
    setEditValue(currentValue || '');
  };

  const handleInputChange = (e) => {
    const value = e.target.value;
    // Only allow numbers and one decimal point
    if (value === '' || /^\d*\.?\d*$/.test(value)) {
      setEditValue(value);
    }
  };

  const handleSaveGrade = async () => {
    if (!editingCell) return;
    
    const gradeValue = parseFloat(editValue);
    
    if (editValue === '') {
      // If empty, just close the cell
      setEditingCell(null);
      setEditValue('');
      return;
    }
    
    if (isNaN(gradeValue) || gradeValue < 0 || gradeValue > 100) {
      toast.error('Not 0-100 arası olmalıdır');
      return;
    }

    try {
      await axios.post(`${API}/grades`, {
        student_id: editingCell.studentId,
        grade_type: editingCell.gradeType,
        grade_number: editingCell.gradeNumber,
        grade_value: gradeValue
      });
      toast.success('Not kaydedildi');
      setEditingCell(null);
      setEditValue('');
      fetchData();
    } catch (error) {
      console.error('Not kaydedilirken hata:', error);
      toast.error('Not kaydedilemedi');
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') {
      handleSaveGrade();
    } else if (e.key === 'Escape') {
      setEditingCell(null);
      setEditValue('');
    }
  };

  const handleBlur = () => {
    handleSaveGrade();
  };

  useEffect(() => {
    if (editingCell && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [editingCell]);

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
            <div>
              <h1 className="text-4xl lg:text-5xl font-bold" style={{
                background: 'linear-gradient(135deg, #0891b2 0%, #059669 100%)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                backgroundClip: 'text'
              }}>
                Not Girişi
              </h1>
              <p className="text-slate-500 text-sm mt-1">Hücreye tıklayarak not girin</p>
            </div>
          </div>
        </div>

        <div className="bg-white/80 backdrop-blur-sm rounded-2xl shadow-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full" data-testid="grades-table">
              <thead className="bg-gradient-to-r from-cyan-600 to-emerald-600 text-white">
                <tr>
                  <th className="px-4 py-4 text-left font-semibold">Öğrenci Adı</th>
                  <th className="px-4 py-4 text-center font-semibold">1. Yazılı</th>
                  <th className="px-4 py-4 text-center font-semibold">2. Yazılı</th>
                  <th className="px-4 py-4 text-center font-semibold">3. Yazılı</th>
                  <th className="px-4 py-4 text-center font-semibold">1. Perf.</th>
                  <th className="px-4 py-4 text-center font-semibold">2. Perf.</th>
                  <th className="px-4 py-4 text-center font-semibold">3. Perf.</th>
                  <th className="px-4 py-4 text-center font-semibold bg-gradient-to-r from-purple-600 to-pink-600">Ortalama</th>
                </tr>
              </thead>
              <tbody>
                {allGrades.map((item, index) => {
                  const yaziliGrades = item.grades.filter(g => g.grade_type === 'Yazılı');
                  const performansGrades = item.grades.filter(g => g.grade_type === 'Performans');
                  
                  const yazili1 = yaziliGrades.find(g => g.grade_number === 1);
                  const yazili2 = yaziliGrades.find(g => g.grade_number === 2);
                  const yazili3 = yaziliGrades.find(g => g.grade_number === 3);
                  
                  const perf1 = performansGrades.find(g => g.grade_number === 1);
                  const perf2 = performansGrades.find(g => g.grade_number === 2);
                  const perf3 = performansGrades.find(g => g.grade_number === 3);
                  
                  // Calculate overall average of all grades
                  const allGradesForStudent = [...yaziliGrades, ...performansGrades];
                  const overallAvg = calculateAverage(allGradesForStudent);
                  
                  return (
                    <tr
                      key={item.student_id}
                      data-testid={`grade-row-${index}`}
                      className="border-b border-slate-200 hover:bg-cyan-50/50 transition-colors"
                    >
                      <td className="px-4 py-4 font-medium text-slate-800">{item.student_name}</td>
                      
                      {/* Yazılı 1 */}
                      <td 
                        className="px-4 py-4 text-center cursor-pointer hover:bg-blue-50 transition-colors"
                        onClick={() => handleCellClick(item.student_id, 'Yazılı', 1, yazili1?.grade_value)}
                        data-testid={`grade-cell-yazili-1-${index}`}
                      >
                        {editingCell?.studentId === item.student_id && 
                         editingCell?.gradeType === 'Yazılı' && 
                         editingCell?.gradeNumber === 1 ? (
                          <Input
                            ref={inputRef}
                            type="text"
                            value={editValue}
                            onChange={handleInputChange}
                            onKeyDown={handleKeyDown}
                            onBlur={handleBlur}
                            className="w-20 h-8 text-center mx-auto"
                            placeholder="0-100"
                          />
                        ) : yazili1 ? (
                          <span className="inline-block px-3 py-1 bg-blue-100 text-blue-700 rounded-lg text-sm font-medium">
                            {yazili1.grade_value}
                          </span>
                        ) : (
                          <span className="text-slate-400 text-sm">Tıkla</span>
                        )}
                      </td>
                      
                      {/* Yazılı 2 */}
                      <td 
                        className="px-4 py-4 text-center cursor-pointer hover:bg-blue-50 transition-colors"
                        onClick={() => handleCellClick(item.student_id, 'Yazılı', 2, yazili2?.grade_value)}
                        data-testid={`grade-cell-yazili-2-${index}`}
                      >
                        {editingCell?.studentId === item.student_id && 
                         editingCell?.gradeType === 'Yazılı' && 
                         editingCell?.gradeNumber === 2 ? (
                          <Input
                            ref={inputRef}
                            type="text"
                            value={editValue}
                            onChange={handleInputChange}
                            onKeyDown={handleKeyDown}
                            onBlur={handleBlur}
                            className="w-20 h-8 text-center mx-auto"
                            placeholder="0-100"
                          />
                        ) : yazili2 ? (
                          <span className="inline-block px-3 py-1 bg-blue-100 text-blue-700 rounded-lg text-sm font-medium">
                            {yazili2.grade_value}
                          </span>
                        ) : (
                          <span className="text-slate-400 text-sm">Tıkla</span>
                        )}
                      </td>
                      
                      {/* Yazılı 3 */}
                      <td 
                        className="px-4 py-4 text-center cursor-pointer hover:bg-blue-50 transition-colors"
                        onClick={() => handleCellClick(item.student_id, 'Yazılı', 3, yazili3?.grade_value)}
                        data-testid={`grade-cell-yazili-3-${index}`}
                      >
                        {editingCell?.studentId === item.student_id && 
                         editingCell?.gradeType === 'Yazılı' && 
                         editingCell?.gradeNumber === 3 ? (
                          <Input
                            ref={inputRef}
                            type="text"
                            value={editValue}
                            onChange={handleInputChange}
                            onKeyDown={handleKeyDown}
                            onBlur={handleBlur}
                            className="w-20 h-8 text-center mx-auto"
                            placeholder="0-100"
                          />
                        ) : yazili3 ? (
                          <span className="inline-block px-3 py-1 bg-blue-100 text-blue-700 rounded-lg text-sm font-medium">
                            {yazili3.grade_value}
                          </span>
                        ) : (
                          <span className="text-slate-400 text-sm">Tıkla</span>
                        )}
                      </td>
                      
                      <td className="px-4 py-4 text-center bg-blue-50">
                        <span className="inline-block px-3 py-1 bg-blue-600 text-white rounded-lg text-sm font-bold">
                          {yaziliAvg}
                        </span>
                      </td>
                      
                      {/* Performans 1 */}
                      <td 
                        className="px-4 py-4 text-center cursor-pointer hover:bg-emerald-50 transition-colors"
                        onClick={() => handleCellClick(item.student_id, 'Performans', 1, perf1?.grade_value)}
                        data-testid={`grade-cell-performans-1-${index}`}
                      >
                        {editingCell?.studentId === item.student_id && 
                         editingCell?.gradeType === 'Performans' && 
                         editingCell?.gradeNumber === 1 ? (
                          <Input
                            ref={inputRef}
                            type="text"
                            value={editValue}
                            onChange={handleInputChange}
                            onKeyDown={handleKeyDown}
                            onBlur={handleBlur}
                            className="w-20 h-8 text-center mx-auto"
                            placeholder="0-100"
                          />
                        ) : perf1 ? (
                          <span className="inline-block px-3 py-1 bg-emerald-100 text-emerald-700 rounded-lg text-sm font-medium">
                            {perf1.grade_value}
                          </span>
                        ) : (
                          <span className="text-slate-400 text-sm">Tıkla</span>
                        )}
                      </td>
                      
                      {/* Performans 2 */}
                      <td 
                        className="px-4 py-4 text-center cursor-pointer hover:bg-emerald-50 transition-colors"
                        onClick={() => handleCellClick(item.student_id, 'Performans', 2, perf2?.grade_value)}
                        data-testid={`grade-cell-performans-2-${index}`}
                      >
                        {editingCell?.studentId === item.student_id && 
                         editingCell?.gradeType === 'Performans' && 
                         editingCell?.gradeNumber === 2 ? (
                          <Input
                            ref={inputRef}
                            type="text"
                            value={editValue}
                            onChange={handleInputChange}
                            onKeyDown={handleKeyDown}
                            onBlur={handleBlur}
                            className="w-20 h-8 text-center mx-auto"
                            placeholder="0-100"
                          />
                        ) : perf2 ? (
                          <span className="inline-block px-3 py-1 bg-emerald-100 text-emerald-700 rounded-lg text-sm font-medium">
                            {perf2.grade_value}
                          </span>
                        ) : (
                          <span className="text-slate-400 text-sm">Tıkla</span>
                        )}
                      </td>
                      
                      {/* Performans 3 */}
                      <td 
                        className="px-4 py-4 text-center cursor-pointer hover:bg-emerald-50 transition-colors"
                        onClick={() => handleCellClick(item.student_id, 'Performans', 3, perf3?.grade_value)}
                        data-testid={`grade-cell-performans-3-${index}`}
                      >
                        {editingCell?.studentId === item.student_id && 
                         editingCell?.gradeType === 'Performans' && 
                         editingCell?.gradeNumber === 3 ? (
                          <Input
                            ref={inputRef}
                            type="text"
                            value={editValue}
                            onChange={handleInputChange}
                            onKeyDown={handleKeyDown}
                            onBlur={handleBlur}
                            className="w-20 h-8 text-center mx-auto"
                            placeholder="0-100"
                          />
                        ) : perf3 ? (
                          <span className="inline-block px-3 py-1 bg-emerald-100 text-emerald-700 rounded-lg text-sm font-medium">
                            {perf3.grade_value}
                          </span>
                        ) : (
                          <span className="text-slate-400 text-sm">Tıkla</span>
                        )}
                      </td>
                      
                      <td className="px-4 py-4 text-center bg-emerald-50">
                        <span className="inline-block px-3 py-1 bg-emerald-600 text-white rounded-lg text-sm font-bold">
                          {perfAvg}
                        </span>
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