import React, { useState } from 'react';
import { FaUserPlus, FaUsers, FaArrowRight, FaHospitalUser, FaCalendarAlt, FaStethoscope } from 'react-icons/fa';

const roomOptions = ['Phòng 101', 'Phòng 102', 'Phòng 103', 'Phòng 201', 'Phòng 202', 'Phòng 301'];

function ReceptionDesk({ patients, doctors, appointments, addAppointment, updateAppointment }) {
  const [selectedPatientId, setSelectedPatientId] = useState('');
  const [specialty, setSpecialty] = useState('');
  const [selectedDoctorId, setSelectedDoctorId] = useState('');
  const [room, setRoom] = useState('Phòng 101');
  const [date, setDate] = useState('');
  const [time, setTime] = useState('09:00-10:00');
  const [symptoms, setSymptoms] = useState('');

  const specialties = [...new Set(doctors.map(d => d.specialty).filter(Boolean))];
  const availableDoctors = doctors.filter(d => d.specialty === specialty);
  const waitingAppointments = (appointments || []).filter(a => a.status === 'Chờ khám');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!selectedPatientId || !specialty || !room || !date || !time) {
      return alert('Vui lòng điền đầy đủ thông tin check-in');
    }
    const patient = patients.find(p => p.id === parseInt(selectedPatientId));
    const doctor = availableDoctors.find(d => d.id === parseInt(selectedDoctorId));

    const payload = {
      patientId: patient?.id || null,
      doctor_id: doctor?.id || null,
      time_booked: `${date} (${time})`,
      symptoms: symptoms || `Check-in tại ${room}`,
      specialty,
      status: 'Chờ khám'
    };
    addAppointment(payload);
    setSymptoms('');
    setSelectedPatientId('');
    setSpecialty('');
    setSelectedDoctorId('');
    setRoom('Phòng 101');
    setDate('');
    setTime('09:00-10:00');
  };

  const handleTransferRoom = (app) => {
    const updated = { ...app, status: 'Đang chờ bác sĩ' };
    updateAppointment(updated);
  };

  return (
    <div>
      <div style={{ marginBottom: '24px' }}>
        <h2 style={{ margin: 0 }}>🛎️ Lễ tân & Điều phối</h2>
        <p style={{ color: '#64748b', marginTop: '4px' }}>Check-in bệnh nhân và đẩy vào hàng chờ khám của bác sĩ.</p>
      </div>

      <div className="grid-2" style={{ alignItems: 'start', gridTemplateColumns: '1.2fr 1fr' }}>
        <div className="component-container">
          <h3 style={{ marginBottom: '20px', fontSize: '1.25rem', display: 'flex', alignItems: 'center', gap: '10px' }}>
            <FaUserPlus /> Đăng ký khám nhanh
          </h3>
          <form onSubmit={handleSubmit} className="form-section">
            <div className="grid-2">
              <div className="form-group">
                <label>Bệnh nhân</label>
                <select value={selectedPatientId} onChange={e => setSelectedPatientId(e.target.value)} required>
                  <option value="">-- Chọn bệnh nhân --</option>
                  {patients.map(p => (
                    <option key={p.id} value={p.id}>{p.name} | {p.phone || '-'}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label>Chuyên khoa</label>
                <select value={specialty} onChange={e => { setSpecialty(e.target.value); setSelectedDoctorId(''); }} required>
                  <option value="">-- Chọn chuyên khoa --</option>
                  {specialties.map(spec => (<option key={spec} value={spec}>{spec}</option>))}
                </select>
              </div>
            </div>

            <div className="grid-2">
              <div className="form-group">
                <label>Bác sĩ phụ trách</label>
                <select value={selectedDoctorId} onChange={e => setSelectedDoctorId(e.target.value)}>
                  <option value="">-- Chọn bác sĩ (tùy chọn) --</option>
                  {availableDoctors.map(doc => (
                    <option key={doc.id} value={doc.id}>{doc.name}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label>Phòng khám</label>
                <select value={room} onChange={e => setRoom(e.target.value)}>
                  {roomOptions.map(r => (<option key={r} value={r}>{r}</option>))}
                </select>
              </div>
            </div>

            <div className="grid-2">
              <div className="form-group">
                <label>Ngày khám</label>
                <input type="date" value={date} onChange={e => setDate(e.target.value)} required />
              </div>
              <div className="form-group">
                <label>Khung giờ</label>
                <input type="text" value={time} onChange={e => setTime(e.target.value)} placeholder="VD: 09:00-10:00" required />
              </div>
            </div>

            <div className="form-group">
              <label>Lý do khám / Ghi chú</label>
              <textarea value={symptoms} onChange={e => setSymptoms(e.target.value)} placeholder="Nhập triệu chứng sơ bộ..." rows={3} />
            </div>

            <button className="btn btn-primary" type="submit" style={{ width: '100%', marginTop: '12px' }}>
              Xác nhận Check-in & Đưa vào hàng chờ
            </button>
          </form>
        </div>

        <div className="component-container">
          <h3 style={{ marginBottom: '20px', fontSize: '1.25rem', display: 'flex', alignItems: 'center', gap: '10px' }}>
            <FaUsers /> Hàng đợi tiếp nhận
          </h3>
          {waitingAppointments.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '40px', color: '#64748b' }}>
              <FaHospitalUser size={48} style={{ marginBottom: '16px', opacity: 0.2 }} />
              <p>Hiện tại không có bệnh nhân nào đang chờ check-in.</p>
            </div>
          ) : (
            <div style={{ display: 'grid', gap: '16px' }}>
              {waitingAppointments.map(app => (
                <div key={app.id} style={{ padding: '16px', border: '1px solid #e2e8f0', borderRadius: '12px', backgroundColor: '#f8fafc' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                    <strong style={{ fontSize: '1.05rem' }}>{app.patientName}</strong>
                    <span className="badge badge-warning">Chờ check-in</span>
                  </div>
                  <div style={{ display: 'grid', gap: '4px', fontSize: '0.875rem', color: '#475569' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}><FaStethoscope size={12}/> {app.specialty} - BS. {app.doctorName || 'Chưa xếp'}</div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}><FaCalendarAlt size={12}/> {app.time_booked}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleTransferRoom(app)}
                    disabled={!app.doctor_id}
                    className="btn btn-primary"
                    style={{
                      marginTop: '16px',
                      width: '100%',
                      backgroundColor: app.doctor_id ? 'var(--sidebar-bg)' : '#cbd5e1',
                      fontSize: '0.875rem'
                    }}
                  >
                    {app.doctor_id ? <><FaArrowRight /> Chuyển vào phòng khám</> : 'Cần xếp bác sĩ trước'}
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default ReceptionDesk;
