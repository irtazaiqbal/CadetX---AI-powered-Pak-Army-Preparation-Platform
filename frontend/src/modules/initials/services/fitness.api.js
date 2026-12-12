import api from '../../../shared/services/client';

export const fitnessApi = {
  // { latest, defaults, configured, remainingToday, dailyLimit }
  getPlan: () => api.get('/initials/fitness/plan').then(r => r.data),
  // { plan, remainingToday } (the AI can take up to a minute)
  createPlan: payload => api.post('/initials/fitness/plan', payload).then(r => r.data)
};
