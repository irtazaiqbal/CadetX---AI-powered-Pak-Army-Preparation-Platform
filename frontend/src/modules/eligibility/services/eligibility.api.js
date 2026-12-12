import api from '../../../shared/services/client';

export const eligibilityApi = {
  getLatest: () => api.get('/eligibility/latest').then(r => r.data),
  evaluate: payload => api.post('/eligibility/evaluate', payload).then(r => r.data)
};
