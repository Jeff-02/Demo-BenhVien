import axios from 'axios';
const api = axios.create({ baseURL: 'http://localhost:5000/api' });

export const loginAPI = (data) => api.post('/login', data);
export const registerAPI = (data) => api.post('/register', data); // Mới
export const getDataAPI = () => api.get('/data');
export const updateAppointmentAPI = (id, data) => api.put(`/appointments/${id}`, data);
export const addAppointmentAPI = (data) => api.post('/appointments', data);
export const addDoctorAPI = (data) => api.post('/doctors', data);
export const addPatientAPI = (data) => api.post('/patients', data);
export const updatePatientAPI = (id, data) => api.put(`/patients/${id}`, data);
export const deletePatientAPI = (id) => api.delete(`/patients/${id}`);

export const getUsersAPI = () => api.get('/users');
export const addUserAPI = (data) => api.post('/users', data);
export const updateUserAPI = (id, data) => api.put(`/users/${id}`, data);
export const deleteUserAPI = (id) => api.delete(`/users/${id}`);

export const getMedicinesAPI = () => api.get('/medicines');
export const addMedicineAPI = (data) => api.post('/medicines', data);
export const updateMedicineAPI = (id, data) => api.put(`/medicines/${id}`, data);
export const deleteMedicineAPI = (id) => api.delete(`/medicines/${id}`);

export const getAppointmentDetailsAPI = (appointmentId) => api.get(`/appointments/${appointmentId}`);

export const getPharmacyOrdersAPI = () => api.get('/pharmacy/orders');
export const dispensePrescriptionAPI = (appointmentId) => api.post(`/pharmacy/dispense/${appointmentId}`);
export const addPrescriptionAPI = (appointmentId, data) => api.post(`/appointments/${appointmentId}/prescription`, data);

export const getInvoicesAPI = () => api.get('/invoices');
export const payInvoiceAPI = (id) => api.put(`/invoices/${id}/pay`);

export const registerScheduleAPI = (id, data) => api.post(`/doctors/${id}/schedule`, data);
export const getDoctorAppointmentsAPI = (doctorId) => api.get(`/doctors/${doctorId}/appointments`);

export const googleLoginAPI = (data) => api.post('/google-login', data);
export default api;