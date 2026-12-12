import api from '../../../shared/services/client';

export const mcqApi = {
  getCategories: () => api.get('/categories').then(r => r.data),

  // PDF upload + extraction
  uploadPDF: formData => api.post('/admin/pdf/upload', formData).then(r => r.data),
  getDocuments: () => api.get('/admin/pdf/documents').then(r => r.data),
  deleteDocument: id => api.delete(`/admin/pdf/documents/${id}`).then(r => r.data),

  // Review queue
  getPending: (params = {}) => api.get('/admin/mcqs/pending', { params }).then(r => r.data),
  updateMCQ: (id, data) => api.put(`/admin/mcqs/${id}`, data).then(r => r.data),
  approveMCQ: id => api.post(`/admin/mcqs/${id}/approve`).then(r => r.data),
  approveAllMCQs: documentId => api.post('/admin/mcqs/approve-all', documentId ? { documentId } : {}).then(r => r.data),
  rejectMCQ: (id, reason) => api.post(`/admin/mcqs/${id}/reject`, { reason }).then(r => r.data),

  // Question bank (published questions)
  getQuestions: (params = {}) => api.get('/admin/questions', { params }).then(r => r.data),
  deleteQuestion: id => api.delete(`/admin/questions/${id}`).then(r => r.data),

  // Dashboard pipeline numbers
  getStats: () => api.get('/admin/mcqs/stats').then(r => r.data)
};
