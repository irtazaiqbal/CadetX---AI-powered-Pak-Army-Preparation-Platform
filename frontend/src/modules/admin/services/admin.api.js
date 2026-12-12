import api from '../../../shared/services/client';

export const adminApi = {
  getUsers: () => api.get('/admin/users').then(r => r.data.users || []),
  getAuditLogs: () => api.get('/admin/audit-logs').then(r => r.data.logs || []),
  updateRole: (id, role) => api.patch(`/admin/users/${id}/role`, { role }).then(r => r.data),
  updateStatus: (id, isActive) => api.patch(`/admin/users/${id}/status`, { isActive }).then(r => r.data)
};
