import React, { useState } from 'react';

function QuanliNhanVien({ users, addUser, updateUser, deleteUser }) {
  const [formData, setFormData] = useState({ fullName: '', username: '', password: '', email: '', role: 'receptionist', phone: '', specialty: '' });
  const [editId, setEditId] = useState(null);

  const roles = [
    { value: 'admin', label: 'Admin' },
    { value: 'doctor', label: 'Bác sĩ' },
    { value: 'receptionist', label: 'Lễ tân' },
    { value: 'pharmacist', label: 'Dược sĩ' },
    { value: 'patient', label: 'Bệnh nhân' }
  ];

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!formData.fullName || !formData.username || !formData.password) {
      return alert('Vui lòng nhập đầy đủ tên, username và mật khẩu');
    }
    const payload = {
      fullName: formData.fullName,
      username: formData.username,
      password: formData.password,
      email: formData.email,
      role: formData.role,
      phone: formData.phone,
      specialty: formData.specialty
    };
    if (editId) {
      updateUser(editId, payload);
      setEditId(null);
    } else {
      addUser(payload);
    }
    setFormData({ fullName: '', username: '', password: '', email: '', role: 'receptionist', phone: '', specialty: '' });
  };

  const handleEdit = (user) => {
    setEditId(user.id);
    setFormData({
      fullName: user.full_name || '',
      username: user.username || '',
      password: '',
      email: user.email || '',
      role: user.role || 'receptionist',
      phone: '',
      specialty: ''
    });
  };

  const handleRemove = (id) => {
    if (window.confirm('Bạn có chắc chắn muốn xóa tài khoản này không?')) {
      deleteUser(id);
    }
  };

  return (
    <div className="component-container">
      <h2>👥 Quản lý Nhân viên</h2>
      <div className="form-section" style={{ marginBottom: 25 }}>
        <h3>{editId ? 'Cập nhật tài khoản' : 'Tạo tài khoản mới'}</h3>
        <form onSubmit={handleSubmit} style={{ display: 'grid', gap: '12px' }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <input name="fullName" value={formData.fullName} onChange={handleChange} placeholder="Họ và tên" required />
            <input name="username" value={formData.username} onChange={handleChange} placeholder="Username" required />
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <input name="password" type="password" value={formData.password} onChange={handleChange} placeholder="Mật khẩu" required={!editId} />
            <input name="email" value={formData.email} onChange={handleChange} placeholder="Email" />
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <select name="role" value={formData.role} onChange={handleChange}>
              {roles.map(r => <option key={r.value} value={r.value}>{r.label}</option>)}
            </select>
            <input name="phone" value={formData.phone} onChange={handleChange} placeholder="Số điện thoại" />
          </div>
          {formData.role === 'doctor' && (
            <input name="specialty" value={formData.specialty} onChange={handleChange} placeholder="Chuyên khoa" />
          )}
          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
            <button className="btn" type="submit">{editId ? 'Lưu thay đổi' : 'Tạo tài khoản'}</button>
            {editId && <button type="button" className="btn" style={{ background: '#999' }} onClick={() => { setEditId(null); setFormData({ fullName: '', username: '', password: '', email: '', role: 'receptionist', phone: '', specialty: '' }); }}>Hủy</button>}
          </div>
        </form>
      </div>

      <h3>Danh sách tài khoản</h3>
      <table>
        <thead>
          <tr>
            <th style={{ fontWeight: 700 }}>ID</th>
            <th style={{ fontWeight: 700 }}>Tên</th>
            <th style={{ fontWeight: 700 }}>Username</th>
            <th style={{ fontWeight: 700 }}>Role</th>
            <th style={{ fontWeight: 700 }}>Email</th>
            <th style={{ fontWeight: 700 }}>Hành động</th>
          </tr>
        </thead>
        <tbody>
          {users.map(user => (
            <tr key={user.id}>
              <td>{user.id}</td>
              <td>{user.full_name}</td>
              <td>{user.username}</td>
              <td>{user.role}</td>
              <td>{user.email || '-'}</td>
              <td>
                <button className="Edit" onClick={() => handleEdit(user)}>Sửa</button>
                <button className="Delete" style={{ marginLeft: 10 }} onClick={() => handleRemove(user.id)}>Xóa</button>
              </td>
            </tr>
          ))}
          {users.length === 0 && (
            <tr>
              <td colSpan="6" style={{ textAlign: 'center', color: '#777' }}>Chưa có tài khoản nào.</td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}

export default QuanliNhanVien;
