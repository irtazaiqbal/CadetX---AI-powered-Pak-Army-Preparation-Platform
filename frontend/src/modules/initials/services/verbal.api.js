import api from '../../../shared/services/client';

export const verbalApi = {
  startPractice: () => api.get('/initials/verbal/practice').then(r => r.data),
  submitPractice: payload => api.post('/initials/verbal/submit', payload).then(r => r.data)
};
