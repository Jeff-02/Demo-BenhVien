import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useNavigate, useLocation } from 'react-router-dom';
import QRCode from 'qrcode.react';

const DangkiLichKham = ({ user, addAppointment }) => {
    const navigate = useNavigate();
    const location = useLocation();
    const initialData = location.state || {};

    const [doctors, setDoctors] = useState([]);
    const [selectedDoctor, setSelectedDoctor] = useState(initialData.doctor_id || '');
    const [selectedDate, setSelectedDate] = useState(initialData.date || '');
    const [availableSlots, setAvailableSlots] = useState([]);
    const [selectedSlot, setSelectedSlot] = useState('');
    const [symptoms, setSymptoms] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [lastBooking, setLastBooking] = useState(null);

    const getTodayString = () => {
        const d = new Date();
        const year = d.getFullYear();
        const month = String(d.getMonth() + 1).padStart(2, '0');
        const day = String(d.getDate()).padStart(2, '0');
        return `${year}-${month}-${day}`;
    };

    useEffect(() => {
        axios.get('http://localhost:5000/api/doctors-with-schedule')
            .then(res => res.data.success && setDoctors(res.data.doctors))
            .catch(err => console.error(err));
    }, []);

    useEffect(() => {
        setAvailableSlots([]);
        setSelectedSlot('');
        if (selectedDoctor && selectedDate) {
            const doc = doctors.find(d => Number(d.id) === Number(selectedDoctor));
            
            if (doc && doc.schedule) {
                // Đảm bảo so sánh ngày đúng định dạng yyyy-MM-dd
                const slots = doc.schedule
                    .filter(s => {
                        if (!s || !s.date) return false;
                        const sDate = (typeof s.date === 'string' && s.date.includes('T')) ? s.date.split('T')[0] : s.date;
                        return sDate === selectedDate;
                    })
                    .map(s => s.time);
                setAvailableSlots(slots);
            }
        }
    }, [selectedDoctor, selectedDate, doctors]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!user) { alert("Vui lòng đăng nhập!"); navigate('/login'); return; }
        if (!selectedDoctor || !selectedDate || !selectedSlot) { alert("Thiếu thông tin!"); return; }

        setIsLoading(true);
        try {
            const doctorInfo = doctors.find(d => Number(d.id) === Number(selectedDoctor));
            const doctorName = doctorInfo?.full_name || doctorInfo?.name || 'Bác sĩ';
            const specialtyName = doctorInfo?.specialty || 'Chuyên khoa';

            const bookingData = {
                patientId: user.patientId || user.id,
                doctor_id: selectedDoctor,
                date_booked: selectedDate, 
                time_slot: selectedSlot,
                symptoms: symptoms,
                specialty: specialtyName
            };

            // Gọi API lưu lịch hẹn
            const res = await axios.post('http://localhost:5000/api/book-appointment', bookingData);
            
            if (res.data.success) {
                const appointmentId = res.data.appointmentId || res.data.id;

                setLastBooking({
                    appointmentId,
                    patientId: user.patientId || user.id,
                    doctorName,
                    specialty: specialtyName,
                    date: selectedDate,
                    time: selectedSlot
                });
                
                // Nếu có hàm refresh data từ App.jsx thì gọi
                if (addAppointment && typeof addAppointment === 'function') {
                    // addAppointment ở đây thực chất là handleAddAppointment trong App.jsx
                    // Nhưng vì ta đã gọi API trực tiếp ở trên, ta chỉ cần thông báo cho App.jsx biết để cập nhật state nếu cần
                    // Hoặc đơn giản là để App.jsx tự fetchData lại.
                }

                setSymptoms('');
                setSelectedSlot('');
                setTimeout(() => {
                    document.getElementById('booking-ticket')?.scrollIntoView({ behavior: 'smooth' });
                }, 100);
            } else { 
                alert("❌ " + res.data.message); 
            }
        } catch (error) { 
            console.error(error); 
            alert("Lỗi kết nối server"); 
        } 
        finally { 
            setIsLoading(false); 
        }
    };

    return (
        <div className="container-fluid py-5 bg-light" style={{ minHeight: '100vh' }}>
            <div className="card shadow-lg border-0 mx-auto" style={{ maxWidth: '1200px', borderRadius: '20px', overflow: 'hidden' }}>
                
                <div className="text-white text-center py-5" style={{ background: 'linear-gradient(to right, #1565C0, #42A5F5)' }}>
                    <h1 className="fw-bold mb-2"><i className="bi bi-hospital me-3"></i>ĐĂNG KÝ KHÁM BỆNH</h1>
                    <p className="mb-0 fs-5 opacity-90">Đặt lịch hẹn nhanh chóng - Không cần chờ đợi</p>
                </div>

                <div className="card-body p-0">
                    <div className="row g-0">
                        <div className="col-lg-5 bg-white p-5 border-end">
                            <h4 className="fw-bold text-primary mb-4 border-bottom pb-2">1. THÔNG TIN KHÁM</h4>
                            <div className="mb-4">
                                <label className="fw-bold text-dark mb-2 fs-5">Chọn Bác sĩ:</label>
                                <select 
                                    className="form-select form-select-lg shadow-sm bg-light border-0 py-3"
                                    value={selectedDoctor} 
                                    onChange={e => setSelectedDoctor(e.target.value)}
                                    style={{ borderRadius: '12px' }}
                                >
                                    <option value="">-- Danh sách bác sĩ --</option>
                                    {doctors.map(d => (
                                        <option key={d.id} value={d.id}>{d.full_name} ({d.specialty})</option>
                                    ))}
                                </select>
                            </div>

                            <div className="mb-4">
                                <label className="fw-bold text-dark mb-2 fs-5">Ngày khám:</label>
                                <input 
                                    type="date" 
                                    className="form-control form-control-lg shadow-sm bg-light border-0 py-3 text-primary fw-bold"
                                    value={selectedDate}
                                    min={getTodayString()}
                                    onChange={e => setSelectedDate(e.target.value)}
                                    style={{ borderRadius: '12px' }}
                                />
                            </div>

                            <div className="mb-4">
                                <label className="fw-bold text-dark mb-2 fs-5">Triệu chứng:</label>
                                <textarea 
                                    className="form-control shadow-sm bg-light border-0 p-3 fs-6" 
                                    rows="5" 
                                    placeholder="Mô tả chi tiết..."
                                    value={symptoms}
                                    onChange={e => setSymptoms(e.target.value)}
                                    style={{ borderRadius: '12px', resize: 'none' }}
                                ></textarea>
                            </div>
                        </div>

                        <div className="col-lg-7 p-5 bg-light">
                            <h4 className="fw-bold text-primary mb-4 border-bottom pb-2">2. CHỌN GIỜ & XÁC NHẬN</h4>
                            
                            <div className="bg-white rounded-4 p-4 shadow-sm mb-5" style={{ minHeight: '200px' }}>
                                {!selectedDoctor || !selectedDate ? (
                                    <div className="text-center text-muted py-5 opacity-50">
                                        <i className="bi bi-arrow-left-circle fs-1 d-block mb-2"></i>
                                        Vui lòng hoàn tất thông tin bên trái
                                    </div>
                                ) : availableSlots.length > 0 ? (
                                    <div className="d-flex flex-wrap gap-3">
                                        {availableSlots.map((slot, i) => (
                                            <button 
                                                key={i} type="button"
                                                className={`btn fs-5 fw-semibold ${selectedSlot === slot ? 'btn-primary shadow' : 'btn-outline-primary'}`}
                                                onClick={() => setSelectedSlot(slot)}
                                                style={{ minWidth: '120px', padding: '10px 20px', borderRadius: '50px' }}
                                            >
                                                {slot}
                                            </button>
                                        ))}
                                    </div>
                                ) : (
                                    <div className="alert alert-warning fs-5">
                                        <i className="bi bi-calendar-x me-2"></i>Không có lịch trống ngày này.
                                    </div>
                                )}
                            </div>

                            <button 
                                onClick={handleSubmit} 
                                disabled={isLoading || !selectedSlot}
                                className="btn btn-primary w-100 py-4 fs-4 fw-bold shadow text-uppercase"
                                style={{ borderRadius: '15px' }}
                            >
                                {isLoading ? 'Đang Đặt Lịch...' : 'Xác Nhận Đặt Lịch'}
                            </button>

                            {lastBooking && (
                                <div id="booking-ticket" className="mt-5 animate__animated animate__fadeInUp">
                                    <div className="card border-0 shadow-lg position-relative overflow-hidden" 
                                         style={{ borderRadius: '20px', background: '#E3F2FD', borderLeft: '8px solid #1976D2' }}>
                                        <i className="bi bi-check-circle-fill position-absolute text-primary opacity-10" 
                                           style={{ fontSize: '150px', top: '-30px', right: '-30px' }}></i>
                                        <div className="card-body p-4 position-relative">
                                            <div className="text-center mb-4">
                                                <h3 className="fw-bold text-primary text-uppercase">🎉 Đặt Lịch Thành Công!</h3>
                                                <p className="text-muted">Vui lòng chụp lại màn hình hoặc ghi nhớ thông tin</p>
                                            </div>
                                            <div className="row g-3 fs-5">
                                                <div className="col-sm-6">
                                                    <div className="text-muted small text-uppercase">Bác sĩ phụ trách</div>
                                                    <div className="fw-bold text-dark fs-4">{lastBooking.doctorName}</div>
                                                </div>
                                                <div className="col-sm-6">
                                                    <div className="text-muted small text-uppercase">Chuyên khoa</div>
                                                    <div className="fw-bold text-dark fs-4">{lastBooking.specialty}</div>
                                                </div>
                                                <div className="col-sm-6">
                                                    <div className="text-muted small text-uppercase">Ngày khám</div>
                                                    <div className="fw-bold text-danger fs-3">{lastBooking.date}</div>
                                                </div>
                                                <div className="col-sm-6">
                                                    <div className="text-muted small text-uppercase">Giờ hẹn</div>
                                                    <div className="fw-bold text-danger fs-3">{lastBooking.time}</div>
                                                </div>
                                            </div>

                                            <div className="mt-4 p-4 bg-white rounded-3 text-center" style={{ border: '2px dashed #1976D2' }}>
                                                <div className="text-muted small mb-3 fw-bold text-uppercase">🔐 Mã QR - Xuất trình tại lễ tân</div>
                                                <div style={{ display: 'flex', justifyContent: 'center', padding: '12px', backgroundColor: '#fff', borderRadius: '12px' }}>
                                                    <QRCode 
                                                        value={JSON.stringify({
                                                            patient_id: lastBooking.patientId,
                                                            appointment_id: lastBooking.appointmentId
                                                        })}
                                                        size={180}
                                                        level="H"
                                                        includeMargin={true}
                                                    />
                                                </div>
                                                <p className="text-muted small mt-3 mb-0">
                                                    ID Bệnh nhân: <strong>{lastBooking.patientId}</strong>
                                                </p>
                                            </div>

                                            <div className="mt-4 text-center">
                                                <button className="btn btn-outline-primary px-4 rounded-pill" onClick={() => navigate('/')}>
                                                    <i className="bi bi-house-door me-2"></i>Về Trang Chủ
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default DangkiLichKham;