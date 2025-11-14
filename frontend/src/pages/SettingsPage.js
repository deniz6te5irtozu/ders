import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Plus, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';
import { api } from '@/utils/api';

export default function SettingsPage() {
  const navigate = useNavigate();
  const [settings, setSettings] = useState({
    font_size: 14,
    font_family: 'Inter',
    column_width: 150,
    custom_columns: []
  });
  const [newColumn, setNewColumn] = useState('');

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    try {
      const data = await api.get('/settings');
      setSettings(data);
    } catch (error) {
      toast.error('Ayarlar yüklenemedi');
    }
  };

  const handleSaveSettings = async () => {
    try {
      await api.put('/settings', settings);
      toast.success('Ayarlar kaydedildi');
    } catch (error) {
      toast.error('Ayarlar kaydedilemedi');
    }
  };

  const handleAddColumn = () => {
    if (!newColumn.trim()) {
      toast.error('Lütfen sütun adı girin');
      return;
    }
    setSettings({
      ...settings,
      custom_columns: [...settings.custom_columns, newColumn]
    });
    setNewColumn('');
  };

  const handleRemoveColumn = (index) => {
    setSettings({
      ...settings,
      custom_columns: settings.custom_columns.filter((_, i) => i !== index)
    });
  };

  return (
    <div data-testid="settings-page" className="min-h-screen p-6 sm:p-8">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="flex items-center gap-4 mb-8">
          <Button data-testid="back-btn" variant="outline" size="icon" onClick={() => navigate('/')}>
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <div>
            <h1 className="text-3xl sm:text-4xl font-bold gradient-text">Ayarlar</h1>
            <p className="text-gray-600 mt-1">Uygulama ayarlarını özelleştirin</p>
          </div>
        </div>

        <Card className="p-6 space-y-6">
          {/* Font Size */}
          <div>
            <Label className="text-base font-semibold mb-3 block">Yazı Boyutu</Label>
            <div className="flex items-center gap-4">
              <Input
                data-testid="font-size-input"
                type="number"
                value={settings.font_size}
                onChange={(e) => setSettings({...settings, font_size: parseInt(e.target.value) || 14})}
                className="w-32"
              />
              <span className="text-gray-600">px</span>
            </div>
          </div>

          {/* Font Family */}
          <div>
            <Label className="text-base font-semibold mb-3 block">Yazı Tipi</Label>
            <Select value={settings.font_family} onValueChange={(val) => setSettings({...settings, font_family: val})}>
              <SelectTrigger data-testid="font-family-select" className="w-64">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Inter">Inter</SelectItem>
                <SelectItem value="Space Grotesk">Space Grotesk</SelectItem>
                <SelectItem value="Arial">Arial</SelectItem>
                <SelectItem value="Verdana">Verdana</SelectItem>
                <SelectItem value="Georgia">Georgia</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Column Width */}
          <div>
            <Label className="text-base font-semibold mb-3 block">Sütun Genişliği</Label>
            <div className="flex items-center gap-4">
              <Input
                data-testid="column-width-input"
                type="number"
                value={settings.column_width}
                onChange={(e) => setSettings({...settings, column_width: parseInt(e.target.value) || 150})}
                className="w-32"
              />
              <span className="text-gray-600">px</span>
            </div>
          </div>

          {/* Custom Columns */}
          <div>
            <Label className="text-base font-semibold mb-3 block">Özel Sütunlar</Label>
            <div className="space-y-3">
              <div className="flex gap-2">
                <Input
                  data-testid="new-column-input"
                  placeholder="Yeni sütun adı"
                  value={newColumn}
                  onChange={(e) => setNewColumn(e.target.value)}
                  onKeyPress={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddColumn();
                    }
                  }}
                />
                <Button data-testid="add-column-btn" type="button" onClick={handleAddColumn}>
                  <Plus className="w-5 h-5" />
                </Button>
              </div>
              
              {settings.custom_columns.length > 0 && (
                <div className="space-y-2">
                  {settings.custom_columns.map((col, index) => (
                    <div key={index} data-testid={`custom-column-${index}`} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                      <span>{col}</span>
                      <Button data-testid={`remove-column-${index}`} size="sm" variant="ghost" onClick={() => handleRemoveColumn(index)}>
                        <X className="w-4 h-4" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Save Button */}
          <Button data-testid="save-settings-btn" className="w-full" onClick={handleSaveSettings}>
            Ayarları Kaydet
          </Button>
        </Card>

        {/* Preview */}
        <Card className="p-6 mt-6">
          <h3 className="text-lg font-semibold mb-4">Önizleme</h3>
          <div style={{ fontSize: `${settings.font_size}px`, fontFamily: settings.font_family }}>
            <p>Bu metin seçtiğiniz ayarlara göre görüntülenir.</p>
            <p className="mt-2 text-gray-600">Yazı boyutu: {settings.font_size}px, Yazı tipi: {settings.font_family}</p>
          </div>
        </Card>
      </div>
    </div>
  );
}