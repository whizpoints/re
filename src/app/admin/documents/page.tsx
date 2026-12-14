'use client'

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { QRGeneratorModal } from '@/components/qr-generator-modal';
import { A4PosterStudio } from '@/components/a4-poster-studio';
import { ConfirmModal } from '@/components/ui/confirm-modal';
import { toast } from 'react-hot-toast';
import { processPdf } from '@/lib/pdf-processor';

interface Document {
  id: string;
  title: string;
  slug: string;
  visibility: string;
  custom_expiry_date: string | null;
  page_count: number;
}

export default function AdminDocumentsPage() {
  const [search, setSearch] = useState('');
  const [documents, setDocuments] = useState<Document[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [docToDelete, setDocToDelete] = useState<Document | null>(null);
  const [qrDoc, setQrDoc] = useState<Document | null>(null);
  const [a4Doc, setA4Doc] = useState<Document | null>(null);
  const [updating, setUpdating] = useState<string | null>(null);
  const [updateProgress, setUpdateProgress] = useState('');
  const fileInputRef = React.useRef<HTMLInputElement>(null);
  const updateTargetRef = React.useRef<string | null>(null);
  const [editingDoc, setEditingDoc] = useState<Document | null>(null);
  const [editSlug, setEditSlug] = useState('');
  const [editExpiry, setEditExpiry] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const openEdit = (doc: Document) => {
    setEditingDoc(doc);
    setEditSlug(doc.slug);
    setEditExpiry(doc.custom_expiry_date ? new Date(doc.custom_expiry_date).toISOString().split('T')[0] : '');
  };

  const handleSaveEdit = async () => {
    if (!editingDoc) return;
    setIsSaving(true);
    try {
      const token = localStorage.getItem('auth_token');
      const res = await fetch(`/api/documents/${editingDoc.id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          slug: editSlug,
          custom_expiry_date: editExpiry ? new Date(editExpiry).toISOString() : null
        })
      });
      if (!res.ok) throw new Error('Failed to update');
      toast.success('Document updated successfully!');
      setEditingDoc(null);
      fetchDocuments();
    } catch (e) {
      toast.error('Failed to update document');
    } finally {
      setIsSaving(false);
    }
  };

  useEffect(() => {
    fetchDocuments();
  }, []);

  const fetchDocuments = async () => {
    try {
      const token = localStorage.getItem('auth_token');
      const res = await fetch('/api/admin/documents', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (res.ok) {
        setDocuments(data.documents);
      }
    } catch (error) {
      console.error('Failed to load documents', error);
    } finally {
      setLoading(false);
    }
  };


  const handleUpdateClick = (id: string) => {
    updateTargetRef.current = id;
    if (fileInputRef.current) fileInputRef.current.click();
  };

  const handleUpdateFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    const targetId = updateTargetRef.current;
    if (!file || !targetId) return;
    
    if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
      toast.error('Please select a PDF file.');
      return;
    }

    setUpdating(targetId);
    setUpdateProgress('Analyzing PDF & extracting pages...');

    try {
      const result = await processPdf(file, {
        format: 'auto',
        onProgress: (msg) => setUpdateProgress(msg),
      });

      const extractedPages = result.pages;
      const token = localStorage.getItem('auth_token');
      const finalPageUrls: string[] = new Array(extractedPages.length);
      let completed = 0;

      const concurrency = 3;
      for (let i = 0; i < extractedPages.length; i += concurrency) {
        const batch = extractedPages.slice(i, i + concurrency);
        
        await Promise.all(batch.map(async (base64, batchIndex) => {
          const actualIndex = i + batchIndex;
          try {
            const res = await fetch('/api/upload', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
              body: JSON.stringify({ image: base64, folder: `documents/update-${targetId}` })
            });
            const data = await res.json();
            if (data.url) {
              finalPageUrls[actualIndex] = data.url;
            }
          } catch (e) {
            console.error(`Failed to upload page ${actualIndex + 1}`, e);
          } finally {
            completed++;
            setUpdateProgress(`Uploading page ${completed} of ${extractedPages.length}...`);
          }
        }));
      }
      setUpdateProgress('Saving changes...');

      const cleanUrls = finalPageUrls.filter(Boolean);

      const patchRes = await fetch(`/api/documents/${targetId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ pages: cleanUrls, page_count: cleanUrls.length })
      });
      if (!patchRes.ok) throw new Error('Failed to update document');

      toast.success(
        result.detectedFormat === 'a3-booklet'
          ? `Updated successfully with ${cleanUrls.length} pages (A3 Booklet spread format)!`
          : `Updated successfully with ${cleanUrls.length} pages (Standard A4 format)!`
      );
      fetchDocuments();
    } catch (err: any) {
      console.error(err);
      toast.error(err.message || 'Failed to update document.');
    } finally {
      setUpdating(null);
      setUpdateProgress('');
      if (fileInputRef.current) fileInputRef.current.value = '';
      updateTargetRef.current = null;
    }
  };

  const confirmDelete = async () => {
    if (!docToDelete) return;
    const id = docToDelete.id;
    
    setDeleting(id);
    try {
      const token = localStorage.getItem('auth_token');
      const res = await fetch(`/api/documents/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        setDocuments(docs => docs.filter(d => d.id !== id));
        toast.success(`"${docToDelete.title}" deleted successfully`);
        setDocToDelete(null);
      } else {
        toast.error('Failed to delete document');
      }
    } catch (error) {
      console.error('Delete error', error);
      toast.error('An unexpected error occurred while deleting');
    } finally {
      setDeleting(null);
    }
  };

  const filteredDocs = documents.filter(doc => 
    doc.title.toLowerCase().includes(search.toLowerCase()) || 
    doc.slug.toLowerCase().includes(search.toLowerCase())
  );

  const totalDocs = documents.length;
  const publicDocs = documents.filter(d => d.visibility === 'Public').length;

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 tracking-tight">All Documents (Admin Master)</h1>
          <p className="text-sm text-slate-500 mt-1">Administrative oversight across all platform publications and users.</p>
        </div>
        <div className="flex items-center gap-2.5">
          <Link
            href="/admin/upload?type=a3"
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm rounded-xl transition-colors shadow-sm"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            Upload A3 Booklet
          </Link>
          <Link
            href="/admin/upload?type=a4"
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 bg-white hover:bg-slate-50 text-slate-800 font-semibold text-sm rounded-xl border border-slate-300 transition-colors shadow-sm"
          >
            <svg className="w-4 h-4 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
            Upload A4 (1:1)
          </Link>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-3 gap-3 md:gap-6">
        <div className="bg-white rounded-2xl p-3 md:p-6 border border-slate-100 shadow-sm flex flex-col md:flex-row items-center gap-2 md:gap-4 text-center md:text-left">
          <div className="w-10 h-10 md:w-12 md:h-12 bg-blue-50 rounded-full flex items-center justify-center text-blue-600 shrink-0">
            <svg className="w-5 h-5 md:w-6 md:h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
          </div>
          <div>
            <p className="text-xs md:text-sm font-medium text-slate-500">Docs</p>
            <p className="text-xl md:text-2xl font-bold text-slate-900">{totalDocs}</p>
          </div>
        </div>
        
        <div className="bg-white rounded-2xl p-3 md:p-6 border border-slate-100 shadow-sm flex flex-col md:flex-row items-center gap-2 md:gap-4 text-center md:text-left">
          <div className="w-10 h-10 md:w-12 md:h-12 bg-green-50 rounded-full flex items-center justify-center text-green-600 shrink-0">
            <svg className="w-5 h-5 md:w-6 md:h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3.055 11H5a2 2 0 012 2v1a2 2 0 002 2 2 2 0 012 2v2.945M8 3.935V5.5A2.5 2.5 0 0010.5 8h.5a2 2 0 012 2 2 2 0 104 0 2 2 0 012-2h1.064M15 20.488V18a2 2 0 012-2h3.064M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <div>
            <p className="text-xs md:text-sm font-medium text-slate-500">Public</p>
            <p className="text-xl md:text-2xl font-bold text-slate-900">{publicDocs}</p>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-3 md:p-6 border border-slate-100 shadow-sm flex flex-col md:flex-row items-center gap-2 md:gap-4 text-center md:text-left">
          <div className="w-10 h-10 md:w-12 md:h-12 bg-purple-50 rounded-full flex items-center justify-center text-purple-600 shrink-0">
            <svg className="w-5 h-5 md:w-6 md:h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 7v10c0 2.21 3.582 4 8 4s8-1.79 8-4V7M4 7c0 2.21 3.582 4 8 4s8-1.79 8-4M4 7c0-2.21 3.582-4 8-4s8 1.79 8 4m0 5c0 2.21-3.582 4-8 4s-8-1.79-8-4" />
            </svg>
          </div>
          <div>
            <p className="text-xs md:text-sm font-medium text-slate-500">Storage</p>
            <p className="text-xl md:text-2xl font-bold text-slate-900">{(totalDocs * 2.5).toFixed(1)} MB</p>
          </div>
        </div>
      </div>

      {/* Documents Section */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <h2 className="text-xl font-bold text-slate-800">Recent Documents</h2>
          <div className="relative">
            <input
              type="text"
              placeholder="Search documents..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-10 pr-4 py-2 w-full sm:w-64 rounded-xl border border-slate-200 focus:ring-2 focus:ring-blue-500 outline-none text-sm"
            />
            <svg className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
          </div>
        </div>

        {/* Table */}
        <input type="file" accept="application/pdf" className="hidden" ref={fileInputRef} onChange={handleUpdateFile} />
        {updating && (
          <div className="fixed inset-0 z-50 bg-white/80 backdrop-blur-sm flex flex-col items-center justify-center">
            <svg className="animate-spin h-10 w-10 text-blue-600 mb-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
            </svg>
            <p className="text-lg font-bold text-slate-900">{updateProgress}</p>
          </div>
        )}
        <div className="bg-white rounded-2xl border border-slate-100 overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-100 text-sm font-semibold text-slate-600 whitespace-nowrap">
                  <th className="py-4 px-6 font-medium">Document</th>
                  <th className="py-4 px-6 font-medium">Owner</th>
                  <th className="py-4 px-6 font-medium">Slug</th>
                  <th className="py-4 px-6 font-medium">Visibility</th>
                  <th className="py-4 px-6 font-medium">Expiry</th>
                  <th className="py-4 px-6 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredDocs.length > 0 ? (
                  filteredDocs.map((doc) => (
                    <tr key={doc.id} className="hover:bg-slate-50 transition-colors group">
                      <td className="py-4 px-6 whitespace-nowrap">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-12 rounded shadow-sm flex-shrink-0 bg-blue-100 flex items-center justify-center text-blue-600 text-xs font-bold">
                            PDF
                          </div>
                          <span className="font-medium text-slate-900">{doc.title}</span>
                        </div>
                      </td>
                      <td className="py-4 px-6 text-sm text-slate-500 whitespace-nowrap">
                        <Link href={`/${doc.slug}`} target="_blank" className="hover:text-blue-600 hover:underline">
                          /{doc.slug}
                        </Link>
                      </td>
                      <td className="py-4 px-6 whitespace-nowrap">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                          doc.visibility === 'Public' ? 'bg-green-100 text-green-700' :
                          doc.visibility === 'Pinned' ? 'bg-blue-100 text-blue-700' :
                          'bg-slate-100 text-slate-700'
                        }`}>
                          {doc.visibility}
                        </span>
                      </td>
                      <td className="py-4 px-6 text-sm text-slate-500 whitespace-nowrap">
                        {doc.custom_expiry_date ? new Date(doc.custom_expiry_date).toLocaleDateString() : 'Never'}
                      </td>
                      <td className="py-4 px-6 text-right">
                        <div className="flex items-center justify-end gap-2 opacity-100 transition-opacity">
                                                    <button 
                            onClick={() => openEdit(doc)}
                            className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors" 
                            title="Edit Document"
                          >
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                            </svg>
                          </button>
                          <button 
                            onClick={() => handleUpdateClick(doc.id)}
                            disabled={updating === doc.id || deleting === doc.id}
                            className="p-1.5 text-slate-400 hover:text-green-600 hover:bg-green-50 rounded-lg transition-colors disabled:opacity-50" 
                            title="Update PDF File"
                          >
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
                            </svg>
                          </button>
<button 
                            onClick={() => setQrDoc(doc)}
                            className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors" 
                            title="Generate QR Code"
                          >
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v1m6 11h2m-6 0h-2v4m0-11v3m0 0h.01M12 12h4.01M16 20h4M4 12h4m12 0h.01M5 8h2a1 1 0 001-1V5a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1zm14 0h2a1 1 0 001-1V5a1 1 0 00-1-1h-2a1 1 0 00-1 1v2a1 1 0 001 1zM5 20h2a1 1 0 001-1v-2a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1z" />
                            </svg>
                          </button>
                          <button 
                            onClick={() => setA4Doc(doc)}
                            className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors" 
                            title="Print A4 Poster & Standee (50+ Templates)"
                          >
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
                            </svg>
                          </button>
                          <Link href={`/${doc.slug}`} target="_blank" className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors" title="View">
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                            </svg>
                          </Link>
                          <button 
                            onClick={() => setDocToDelete(doc)}
                            disabled={deleting === doc.id}
                            className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors disabled:opacity-50" 
                            title="Delete"
                          >
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                            </svg>
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={5} className="py-12 text-center text-slate-500">
                      <div className="flex flex-col items-center justify-center">
                        <svg className="w-12 h-12 text-slate-300 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                        </svg>
                        <p className="text-lg font-medium text-slate-900 mb-1">No documents found</p>
                        <p className="text-sm">Get started by uploading your first PDF.</p>
                      </div>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>


      {editingDoc && (
        <div className="fixed inset-0 z-[100] bg-slate-900/60 flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="bg-white rounded-2xl w-full max-w-md overflow-hidden shadow-2xl flex flex-col">
            <div className="p-4 border-b border-slate-100 flex justify-between items-center">
              <h3 className="font-bold text-slate-900">Edit Document</h3>
              <button onClick={() => setEditingDoc(null)} className="text-slate-400 hover:text-slate-600">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
              </button>
            </div>
            <div className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Slug (URL)</label>
                <input type="text" value={editSlug} onChange={e => setEditSlug(e.target.value)} className="w-full px-4 py-2 border rounded-lg focus:ring-blue-500 focus:border-blue-500 outline-none" />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Expiry Date (Leave blank for Never)</label>
                <input type="date" value={editExpiry} onChange={e => setEditExpiry(e.target.value)} className="w-full px-4 py-2 border rounded-lg focus:ring-blue-500 focus:border-blue-500 outline-none" />
              </div>
              <button onClick={handleSaveEdit} disabled={isSaving} className="w-full py-3 bg-blue-600 text-white rounded-lg font-medium disabled:opacity-50">
                {isSaving ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </div>
        </div>
      )}

      {qrDoc && (
        <QRGeneratorModal
          url={typeof window !== 'undefined' ? `${window.location.origin}/${qrDoc.slug}` : `${process.env.NEXT_PUBLIC_APP_URL || 'https://e.whizpoint.app'}/${qrDoc.slug}`}
          documentTitle={qrDoc.title}
          onClose={() => setQrDoc(null)}
        />
      )}

      {a4Doc && (
        <A4PosterStudio
          isOpen={!!a4Doc}
          onClose={() => setA4Doc(null)}
          documentTitle={a4Doc.title}
          slug={a4Doc.slug}
          url={typeof window !== 'undefined' ? `${window.location.origin}/${a4Doc.slug}` : `${process.env.NEXT_PUBLIC_APP_URL || 'https://e.whizpoint.app'}/${a4Doc.slug}`}
        />
      )}

      {docToDelete && (
        <ConfirmModal
          isOpen={!!docToDelete}
          onClose={() => setDocToDelete(null)}
          onConfirm={confirmDelete}
          title="Delete Publication?"
          description={`Are you sure you want to permanently delete "${docToDelete.title}"? The public link and its QR code will no longer be accessible.`}
          confirmText="Yes, Delete Publication"
          isDestructive={true}
          isLoading={!!deleting}
        />
      )}
    </div>
  );
}
