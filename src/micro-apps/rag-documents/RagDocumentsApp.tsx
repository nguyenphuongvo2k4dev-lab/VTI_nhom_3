import React, { useEffect, useRef, useState } from 'react';
import { api } from '../../core/api';

interface RagDocumentItem {
  id: string;
  title: string;
  fileName: string;
  mimeType: string;
  fileType: string;
  size: number;
  uploadedBy: string;
  uploadedAt: string;
  updatedAt: string;
  status: 'ready' | 'failed';
  accessRoles: string[];
}

const formatFileSize = (bytes: number): string => {
  if (!bytes) return '0 KB';
  const units = ['B', 'KB', 'MB', 'GB'];
  const index = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  const value = bytes / (1024 ** index);
  return `${value.toFixed(value >= 10 || index === 0 ? 0 : 1)} ${units[index]}`;
};

const formatDateTime = (value: string): string => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString('vi-VN', { dateStyle: 'medium', timeStyle: 'short' });
};

export const RagDocumentsApp: React.FC = () => {
  const [documents, setDocuments] = useState<RagDocumentItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isUploading, setIsUploading] = useState(false);
  const [title, setTitle] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const loadDocuments = async () => {
    setIsLoading(true);
    try {
      const nextDocuments = await api.getRagDocuments();
      setDocuments(nextDocuments);
    } catch (error) {
      console.error('Failed to load RAG documents', error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void loadDocuments();
  }, []);

  const handleUpload = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!selectedFile) return;

    setIsUploading(true);
    try {
      await api.uploadRagDocument(selectedFile, title || undefined);
      setTitle('');
      setSelectedFile(null);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
      await loadDocuments();
    } catch (error) {
      console.error('Failed to upload document', error);
    } finally {
      setIsUploading(false);
    }
  };

  const handleDelete = async (id: string) => {
    const confirmed = window.confirm('Bạn có chắc chắn xóa tài liệu này khỏi kho tri thức AI?');
    if (!confirmed) return;

    try {
      await api.deleteRagDocument(id);
      await loadDocuments();
    } catch (error) {
      console.error('Failed to delete document', error);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-primary text-[22px]">library_books</span>
            <h1 className="text-xl sm:text-2xl font-bold text-on-surface">Quản Lý Tài Liệu AI RAG</h1>
          </div>
          <p className="text-xs text-on-surface-variant">
            Tải lên tài liệu nội quy, quy trình và hướng dẫn để chatbot truy xuất theo quyền.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-[420px_minmax(0,1fr)] gap-6">
        <form onSubmit={handleUpload} className="p-5 rounded-xl bg-surface-container-lowest border border-outline-variant/30 shadow-xs space-y-4">
          <div className="flex items-center gap-2 pb-2 border-b border-surface-container-high">
            <span className="material-symbols-outlined text-secondary text-[20px]">upload_file</span>
            <h3 className="text-sm font-bold text-on-surface">Tải lên tài liệu mới</h3>
          </div>

          <div>
            <label className="block text-xs font-semibold text-on-surface mb-1">Tên tài liệu</label>
            <input
              type="text"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="Ví dụ: Nội quy KTX 2024"
              className="w-full text-xs h-10 px-3 bg-surface-container-low rounded-lg border border-outline-variant/40"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-on-surface mb-1">File tài liệu</label>
            <input
              ref={fileInputRef}
              type="file"
              accept=".txt,.pdf,.docx"
              onChange={(event) => setSelectedFile(event.target.files?.[0] ?? null)}
              className="block w-full text-xs text-on-surface file:mr-3 file:rounded-lg file:border-0 file:bg-primary file:px-3 file:py-2 file:text-xs file:font-semibold file:text-on-primary"
            />
            <p className="mt-2 text-[11px] text-on-surface-variant">Hỗ trợ: TXT, PDF, DOCX • tối đa 8MB</p>
          </div>

          <button
            type="submit"
            disabled={!selectedFile || isUploading}
            className="inline-flex w-full items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-primary text-white text-xs font-semibold disabled:cursor-not-allowed disabled:opacity-60"
          >
            <span className="material-symbols-outlined text-[18px]">cloud_upload</span>
            <span>{isUploading ? 'Đang xử lý...' : 'Tải lên và tạo embeddings'}</span>
          </button>
        </form>

        <div className="p-5 rounded-xl bg-surface-container-lowest border border-outline-variant/30 shadow-xs">
          <div className="flex items-center justify-between pb-3 border-b border-surface-container-high">
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-primary text-[20px]">inventory_2</span>
              <h3 className="text-sm font-bold text-on-surface">Kho tri thức hiện có</h3>
            </div>
            <span className="text-[11px] font-semibold px-2 py-1 rounded-full bg-primary-container text-on-primary-container">
              {documents.length} tài liệu
            </span>
          </div>

          <div className="mt-4 space-y-3">
            {isLoading ? (
              <div className="flex items-center justify-center py-10 text-xs text-on-surface-variant">
                <span className="material-symbols-outlined animate-spin text-[18px] mr-2">sync</span>
                Đang tải danh sách tài liệu...
              </div>
            ) : documents.length === 0 ? (
              <div className="rounded-lg border border-dashed border-outline-variant/40 p-6 text-center text-xs text-on-surface-variant">
                Chưa có tài liệu nào được tải lên. Các tài liệu mới sẽ xuất hiện ở đây.
              </div>
            ) : (
              documents.map((document) => (
                <div key={document.id} className="rounded-lg border border-outline-variant/30 bg-surface-container-low p-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-semibold text-sm text-on-surface truncate">{document.title || document.fileName}</p>
                      <p className="text-[11px] text-on-surface-variant mt-1">{document.fileName}</p>
                    </div>
                    <span className={`inline-flex items-center px-2 py-1 rounded-full text-[10px] font-semibold ${document.status === 'ready' ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'}`}>
                      {document.status === 'ready' ? 'Sẵn sàng' : 'Lỗi'}
                    </span>
                  </div>

                  <div className="mt-3 grid grid-cols-2 gap-2 text-[11px] text-on-surface-variant">
                    <div>
                      <span className="block text-outline">Loại</span>
                      <span className="font-medium text-on-surface">{document.fileType.toUpperCase()}</span>
                    </div>
                    <div>
                      <span className="block text-outline">Dung lượng</span>
                      <span className="font-medium text-on-surface">{formatFileSize(document.size)}</span>
                    </div>
                    <div>
                      <span className="block text-outline">Cập nhật</span>
                      <span className="font-medium text-on-surface">{formatDateTime(document.updatedAt)}</span>
                    </div>
                    <div>
                      <span className="block text-outline">Phạm vi</span>
                      <span className="font-medium text-on-surface">{document.accessRoles.join(', ') || 'Tất cả'}</span>
                    </div>
                  </div>

                  <div className="mt-3 flex justify-end">
                    <button
                      type="button"
                      onClick={() => handleDelete(document.id)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-error/40 text-error text-[11px] font-semibold hover:bg-error-container/20"
                    >
                      <span className="material-symbols-outlined text-[16px]">delete</span>
                      Xóa
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
