// Модель документа для админки.
// Черновиков нет: создаём и сразу публикуем, удаляем навсегда.

export interface AdminDocumentItem {
  id: string;
  title: string;
  description: string;
  number: string;
  type: string;        // gost | certificate | catalog | instruction | drawing | bim
  fileId: string;      // UUID медиафайла
  category: string;    // название категории (новая создаётся автоматически)
  sortOrder: number;
  status: string;
  version: number;
}

export function emptyAdminDocument(): AdminDocumentItem {
  return {
    id: '',
    title: '',
    description: '',
    number: '',
    type: 'gost',
    fileId: '',
    category: '',
    sortOrder: 0,
    status: 'draft',
    version: 0,
  };
}

export const DOCUMENT_TYPES: { id: string; name: string }[] = [
  { id: 'gost', name: 'ГОСТ' },
  { id: 'certificate', name: 'Сертификаты' },
  { id: 'catalog', name: 'Каталоги' },
  { id: 'instruction', name: 'Инструкции' },
  { id: 'drawing', name: 'Чертежи' },
  { id: 'bim', name: 'BIM' },
];

export function documentTypeName(type: string): string {
  return DOCUMENT_TYPES.find((t) => t.id === type)?.name ?? type;
}