import React, { useState, useEffect } from "react";
import { Routes, Route, Link, useNavigate, Navigate, useLocation } from "react-router-dom";

// --- 1. IMPORT API ---
import { 
    loginAPI, 
    getDataAPI, 
    updateAppointmentAPI, 
    addAppointmentAPI, 
    addDoctorAPI, 
    addPatientAPI,
    updatePatientAPI,
    deletePatientAPI,
    getUsersAPI,
    addUserAPI,
    updateUserAPI,
    deleteUserAPI,
    getMedicinesAPI,
    addMedicineAPI,
    updateMedicineAPI,
    deleteMedicineAPI,
    getPharmacyOrdersAPI,
    dispensePrescriptionAPI,
    addPrescriptionAPI,
    getInvoicesAPI,
    payInvoiceAPI,
    getDoctorAppointmentsAPI,
} from "./api/api"; 

// --- 2. IMPORT COMPONENTS ---
import Auth from "./components/Auth";
import QuanliNhanVien from "./features/admin/QuanliNhanVien";
import KhoDuoc from "./features/admin/KhoDuoc";
import Billing from "./features/admin/Billing";
import ReceptionDesk from "./features/admin/ReceptionDesk";

// Admin Features
import Home from "./features/admin/Home"; 
import QuanliBenhNhan from "./features/admin/QuanliBenhNhan";
import QuanliBacSi from "./features/admin/QuanliBacSi";
import QuanLyLichKham from "./features/admin/QuanLyLichKham"; 
import CapNhatKetQua from "./features/admin/CapNhatKetQua";
// Admin có thể dùng ké form đăng ký của patient nếu cần, hoặc bỏ qua nếu không dùng
import DangkiLichKham from "./features/patient/DangkiLichKham"; 

// Doctor Features
import DoctorSchedule from "./features/doctor/DoctorSchedule";
import DoctorAppointments from "./features/doctor/DoctorAppointments";

// Patient Features
import LandingPage from "./features/patient/LandingPage"; 

import "antd/dist/reset.css";
import "./App.css"; 
import { 
    FaChartPie, FaUsers, FaUserMd, FaBell, FaCalendarAlt, FaPills, 
    FaMoneyBillWave, FaUserShield, FaClipboardCheck, FaSignOutAlt, FaHospital
} from 'react-icons/fa';
function App() {
  const navigate = useNavigate();
  const location = useLocation();

  // --- STATE USER & DATA ---
  const [user, setUser] = useState(() => {
      const savedUser = localStorage.getItem("user");
      return savedUser ? JSON.parse(savedUser) : null;
  });

  const [loading, setLoading] = useState(true);
  const [data, setData] = useState({ 
      patients: [], 
      doctors: [], 
      appointments: [],
      users: [],
      medicines: [],
      invoices: []
  }); 

  
  // 1. Tải toàn bộ (Dành cho Admin / Khách)
  const fetchData = async () => {
    setLoading(true);
    try {
        const res = await getDataAPI();
        setData({
            doctors: res.data.doctors || [],
            appointments: res.data.appointments || [],
            patients: res.data.patients || [],
            users: res.data.users || [],
            medicines: res.data.medicines || [],
            invoices: res.data.invoices || []
        });
    } catch (error) {
        console.error("Lỗi kết nối Server:", error);
    } finally {
        setLoading(false);
    }
  };

  // 2. Tải dữ liệu riêng cho Bác sĩ (Để tối ưu và bảo mật hơn)
  const fetchDoctorData = async (doctorId) => {
    setLoading(true);
    try {
        const [dataRes, appointmentsRes] = await Promise.all([
            getDataAPI(),
            getDoctorAppointmentsAPI(doctorId)
        ]);

        setData({
            doctors: dataRes.data.doctors || [],
            patients: [], // Bác sĩ không cần xem danh sách tất cả bệnh nhân
            appointments: appointmentsRes.data.appointments || [],
            users: [],
            medicines: dataRes.data.medicines || [],
            invoices: []
        });
    } catch (error) {
        console.error("Lỗi tải dữ liệu bác sĩ:", error);
    } finally {
        setLoading(false);
    }
  };

  // Effect: Tải dữ liệu khi app chạy hoặc user thay đổi
  useEffect(() => { 
    if (user?.role === 'doctor') {
      fetchDoctorData(user.doctorId || user.id);
    } else {
      fetchData(); 
    }
  }, [user]);

  // --- HÀM AUTH ---
  const handleLogin = async (loginData) => {
      try {
          const res = await loginAPI(loginData);
          if (res.data.success) {
              const loggedUser = res.data.user;
              setUser(loggedUser);
              localStorage.setItem("user", JSON.stringify(loggedUser));
              
              // Điều hướng sau khi login
              if (loggedUser.role === 'admin') navigate('/admin/dashboard');
              else if (loggedUser.role === 'doctor') navigate('/doctor/appointments');
              else navigate('/'); // Bệnh nhân về trang chủ
          } else {
              alert(res.data.message || "Đăng nhập thất bại");
          }
      } catch (err) { alert("Lỗi kết nối server"); }
  };

  const handleLogout = () => {
      setUser(null);
      localStorage.removeItem("user");
      navigate('/');
  };

  // --- HÀM XỬ LÝ DỮ LIỆU (CRUD) ---

  // Bác sĩ
  const handleAddDoctor = async (d) => { await addDoctorAPI(d); fetchData(); alert("Thêm bác sĩ thành công!"); };
  
  // Bệnh nhân
  const handleAddPatient = async (p) => { await addPatientAPI(p); fetchData(); alert("Thêm bệnh nhân thành công!"); };
  const handleUpdatePatient = async (id, d) => { 
      if(updatePatientAPI) await updatePatientAPI(id, d); // Kiểm tra nếu hàm tồn tại
      fetchData(); alert("Cập nhật thành công!"); 
  };
  const handleDeletePatient = async (id) => { 
      if(deletePatientAPI) await deletePatientAPI(id); 
      fetchData(); alert("Xóa thành công!"); 
  };

  // Users
  const handleAddUser = async (userData) => {
      await addUserAPI(userData);
      fetchData();
      alert("Tạo tài khoản thành công!");
  };
  const handleUpdateUser = async (id, userData) => {
      await updateUserAPI(id, userData);
      fetchData();
      alert("Cập nhật tài khoản thành công!");
  };
  const handleDeleteUser = async (id) => {
      await deleteUserAPI(id);
      fetchData();
      alert("Xóa tài khoản thành công!");
  };

  // Medicines
  const handleAddMedicine = async (medicine) => {
      await addMedicineAPI(medicine);
      fetchData();
      alert("Thêm thuốc thành công!");
  };
  const handleUpdateMedicine = async (id, medicine) => {
      await updateMedicineAPI(id, medicine);
      fetchData();
      alert("Cập nhật thuốc thành công!");
  };
  const handleDeleteMedicine = async (id) => {
      await deleteMedicineAPI(id);
      fetchData();
      alert("Xóa thuốc thành công!");
  };

  const handleCompleteExam = async ({ appointmentId, payload }) => {
      try {
          const res = await addPrescriptionAPI(appointmentId, payload);
          if (res.data.success) {
              alert('Khám xong, đơn thuốc đã gửi Kho Dược!');
              if (user?.role === 'doctor') fetchDoctorData(user.id);
              else fetchData();
          } else {
              alert(res.data.message || 'Không thể lưu thông tin khám');
          }
      } catch (err) {
          console.error(err);
          alert('Lỗi kết nối server khi lưu đơn thuốc');
      }
  };

  const handleDispenseOrder = async (appointmentId) => {
      try {
          const res = await dispensePrescriptionAPI(appointmentId);
          if (res.data.success) {
              alert('Đã xuất thuốc thành công!');
              fetchData();
          } else {
              alert(res.data.message || 'Lỗi khi xuất thuốc');
          }
      } catch (err) {
          console.error(err);
          alert('Lỗi server khi xuất thuốc');
      }
  };

  const handlePayInvoice = async (invoiceId) => {
      try {
          const res = await payInvoiceAPI(invoiceId);
          if (res.data.success) {
              alert('Thanh toán thành công!');
              fetchData();
          } else {
              alert(res.data.message || 'Lỗi khi thanh toán');
          }
      } catch (err) {
          console.error(err);
          alert('Lỗi server khi thanh toán');
      }
  };

  // Lịch hẹn
  const handleAddAppointment = async (newApp) => { 
      try {
          const res = await addAppointmentAPI(newApp); 
          if (res.data.success) {
              alert(res.data.message || "Đặt lịch thành công!");
              // Refresh dữ liệu
              if (user?.role === 'doctor') fetchDoctorData(user.doctorId || user.id);
              else fetchData();
              return res; // Trả về res để lấy appointmentId
          } else {
              alert(res.data.message); // Hiển thị lỗi trùng lịch từ server
          }
      } catch (err) { alert("Lỗi kết nối server!"); }
  };
  
  const handleUpdateAppointment = async (updated) => {
      // Optimistic update (Cập nhật giao diện trước)
      const newApps = data.appointments.map(a => a.id === updated.id ? updated : a);
      setData({ ...data, appointments: newApps }); 
      try {
         await updateAppointmentAPI(updated.id, updated); 
         if (user?.role === 'doctor') fetchDoctorData(user.doctorId || user.id); // Refresh lại để chắc chắn
      } catch(err) { console.error(err); fetchData(); }
  };

  // --- LAYOUT: NHÂN VIÊN (Dùng chung cho Admin, Lễ tân, Dược sĩ, Kế toán) ---
  const StaffLayout = () => {
      const isActive = (path) => location.pathname.includes(path) ? "active" : "";
      const role = user?.role;

      return (
        <div className="app-container">
            <nav className="sidebar">
                <h2><FaHospital /> Hệ Thống</h2>
                
                <div className="user-info-box">
                    <strong>{user?.full_name}</strong>
                    <span style={{fontSize: '11px', color: '#94a3b8'}}>{role?.toUpperCase()}</span>
                    {role === 'accountant' && <p style={{fontSize: '10px', margin: 0}}>NV: Nguyễn Văn A</p>}
                    {role === 'receptionist' && <p style={{fontSize: '10px', margin: 0}}>NV: Trần Thị B</p>}
                    {role === 'pharmacist' && <p style={{fontSize: '10px', margin: 0}}>NV: Lê Văn C</p>}
                </div>

                <div className="sidebar-nav">
                    {/* Dashboard & Thống kê - Admin & Accountant */}
                    {(role === 'admin' || role === 'accountant') && (
                        <Link to="/admin/dashboard"><button className={isActive('dashboard')}><FaChartPie /> Thống kê</button></Link>
                    )}

                    {/* Lễ tân & Điều phối - Admin & Receptionist */}
                    {(role === 'admin' || role === 'receptionist') && (
                        <>
                            <Link to="/admin/benh-nhan"><button className={isActive('benh-nhan')}><FaUsers /> QL Bệnh nhân</button></Link>
                            <Link to="/admin/recep"><button className={isActive('recep')}><FaBell /> Lễ tân</button></Link>
                            <Link to="/admin/dang-ky"><button className={isActive('dang-ky')}><FaClipboardCheck /> Đăng ký hộ</button></Link>
                        </>
                    )}

                    {/* Kho dược - Admin & Pharmacist */}
                    {(role === 'admin' || role === 'pharmacist') && (
                        <Link to="/admin/pharmacy"><button className={isActive('pharmacy')}><FaPills /> Kho Dược</button></Link>
                    )}

                    {/* Thu ngân - Admin & Accountant */}
                    {(role === 'admin' || role === 'accountant') && (
                        <Link to="/admin/billing"><button className={isActive('billing')}><FaMoneyBillWave /> Thu ngân</button></Link>
                    )}

                    {/* Quản lý nhân viên - Chỉ Admin */}
                    {role === 'admin' && (
                        <>
                            <Link to="/admin/bac-si"><button className={isActive('bac-si')}><FaUserMd /> QL Bác sĩ</button></Link>
                            <Link to="/admin/users"><button className={isActive('users')}><FaUserShield /> QL Nhân viên</button></Link>
                        </>
                    )}
                    
                    {/* Luồng khám chung */}
                    <Link to="/admin/lich-hen"><button className={isActive('lich-hen')}><FaCalendarAlt /> Xem Lịch Hẹn</button></Link>
                    <Link to="/admin/cap-nhat"><button className={isActive('cap-nhat')}><FaClipboardCheck /> Cập nhật KQ</button></Link>
                </div>
                
                <button onClick={handleLogout} className="btn-logout sidebar-footer">
                    <FaSignOutAlt /> Đăng xuất
                </button>
            </nav>

            <main className="main-content">
                <Routes>
                    <Route path="dashboard" element={<Home appointments={data.appointments} doctors={data.doctors} patients={data.patients} />} />
                    <Route path="benh-nhan" element={<QuanliBenhNhan patients={data.patients} addPatient={handleAddPatient} updatePatient={handleUpdatePatient} deletePatient={handleDeletePatient} />} />
                    <Route path="bac-si" element={<QuanliBacSi doctors={data.doctors} addDoctor={handleAddDoctor} />} />
                    <Route path="recep" element={<ReceptionDesk patients={data.patients} doctors={data.doctors} appointments={data.appointments} addAppointment={handleAddAppointment} updateAppointment={handleUpdateAppointment} />} />
                    <Route path="lich-hen" element={<QuanLyLichKham appointments={data.appointments} />} />
                    <Route path="dang-ky" element={<DangkiLichKham user={user} patients={data.patients} appointments={data.appointments} addAppointment={handleAddAppointment} />} />
                    <Route path="pharmacy" element={<KhoDuoc medicines={data.medicines} addMedicine={handleAddMedicine} updateMedicine={handleUpdateMedicine} deleteMedicine={handleDeleteMedicine} dispenseOrder={handleDispenseOrder} />} />
                    <Route path="billing" element={<Billing invoices={data.invoices} payInvoice={handlePayInvoice} />} />
                    <Route path="users" element={<QuanliNhanVien users={data.users} addUser={handleAddUser} updateUser={handleUpdateUser} deleteUser={handleDeleteUser} />} />
                    <Route path="cap-nhat" element={<CapNhatKetQua appointments={data.appointments} doctors={data.doctors} updateAppointment={handleUpdateAppointment} />} />
                    <Route path="*" element={<Navigate to="dashboard" />} />
                </Routes>
            </main>
        </div>
      );
  };

  // --- RENDER CHÍNH ---
  if (loading && !user) {
    return (
        <div style={{ height: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: '20px', background: '#f8fafc' }}>
            <div className="spinner"></div>
            <p style={{ color: '#64748b', fontWeight: 500 }}>Đang tải dữ liệu hệ thống...</p>
        </div>
    );
  }

  return (
    <Routes>
        <Route path="/" element={<LandingPage onLoginClick={() => navigate('/login')} user={user} onLogout={handleLogout} doctors={data.doctors} appointments={data.appointments} addAppointment={handleAddAppointment} />} />
        <Route path="/login" element={<Auth onLoginSubmit={handleLogin} />} />
        
        {/* 3. KHU VỰC NHÂN VIÊN (Thay đổi logic check role) */}
        <Route path="/admin/*" element={
            (user && ['admin', 'receptionist', 'pharmacist', 'accountant'].includes(user.role)) 
            ? <StaffLayout /> 
            : <Navigate to="/login" />
        } />

        <Route path="/doctor/*" element={
            (user && user.role === 'doctor') ? (
                <div className="app-container">
                    <nav className="sidebar">
                        <h2><FaHospital /> Bác sĩ</h2>
                        <div className="user-info-box">
                            <strong>{user.full_name}</strong>
                            <span style={{fontSize: '11px', color: '#94a3b8'}}>DOCTOR</span>
                        </div>
                        
                        <div className="sidebar-nav">
                            <Link to="/doctor/schedule">
                                <button className={location.pathname.includes('schedule') ? 'active' : ''}>
                                    <FaCalendarAlt /> Đăng ký lịch
                                </button>
                            </Link>
                            
                            <Link to="/doctor/appointments">
                                <button className={location.pathname.includes('appointments') ? 'active' : ''}>
                                    <FaUsers /> Danh sách khám
                                </button>
                            </Link>
                        </div>

                        <button onClick={handleLogout} className="btn-logout sidebar-footer">
                            <FaSignOutAlt /> Đăng xuất
                        </button>
                    </nav>

                    <main className="main-content">
                        <Routes>
                            <Route path="schedule" element={<DoctorSchedule user={user} doctors={data.doctors} appointments={data.appointments} onRefresh={() => fetchDoctorData(user.doctorId || user.id)}/>} />
                            <Route path="appointments" element={
                                <DoctorAppointments 
                                    user={user} 
                                    appointments={data.appointments} 
                                    updateAppointment={handleUpdateAppointment} 
                                    completeExam={handleCompleteExam}
                                    medicines={data.medicines}
                                />
                            } />
                            <Route path="*" element={<Navigate to="appointments" />} />
                        </Routes>
                    </main>
                </div>
            ) : <Navigate to="/login" />
        } />
    </Routes>
  );
}

export default App;