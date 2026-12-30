import { useTranslation } from 'react-i18next';
import { Globe } from 'lucide-react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

const LANGUAGE_OPTIONS = [
  { code: 'en', label: 'EN' },
  { code: 'ru', label: 'RU' },
];

export function LanguageSwitcher() {
  const { i18n } = useTranslation();

  return (
    <div className="flex items-center gap-2">
      <Globe className="w-4 h-4" />
      <Select
        value={i18n.language}
        onValueChange={(val) => i18n.changeLanguage(val)}
      >
        <SelectTrigger className="w-[110px] h-8" aria-label="Select language">
          <SelectValue placeholder={i18n.language.toUpperCase()} />
        </SelectTrigger>
        <SelectContent>
          {LANGUAGE_OPTIONS.map(opt => (
            <SelectItem key={opt.code} value={opt.code}>{opt.label}</SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
