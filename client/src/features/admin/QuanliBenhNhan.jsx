import React, { useState } from 'react';

function QuanliBenhNhan({ patients, addPatient, updatePatient, deletePatient }) {
  const [formData, setFormData] = useState({ name: '', year: '', address: '', phone: '', gender: 'Nam' });
  const [editMode, setEditMode] = useState(false);
  const [editId, setEditId] = useState(null);

  // ✅ Xử lý nhập liệu form
  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  // ✅ Thêm hoặc cập nhật bệnh nhân
  const handleSubmit = (e) => {
    e.preventDefault();
    if (!formData.name || !formData.year) {
      alert('Vui lòng nhập đầy đủ thông tin!');
      return;
    }

    if (editMode) {
      // Cập nhật bệnh nhân
      const updatedData = {
        name: formData.name,
        year: parseInt(formData.year),
        address: formData.address,
        phone: formData.phone,
        gender: formData.gender
      };
      updatePatient(editId, updatedData);
      setEditMode(false);
      setFormData({ name: '', year: '', address: '', phone: '', gender: 'Nam' });
      setEditId(null);
    } else {
      // Thêm mới bệnh nhân (mã tự động tăng)
      const newPatient = { 
        id: patients.length > 0 ? Math.max(...patients.map(p => parseInt(p.id) || 0)) + 1 : 1,
        name: formData.name,
        year: parseInt(formData.year),
        address: formData.address,
        phone: formData.phone,
        gender: formData.gender
      };
      addPatient(newPatient);
      setFormData({ name: '', year: '', address: '', phone: '', gender: 'Nam' });
    }
  };

  // ✅ Xử lý sửa
  const handleEdit = (patient) => {
    setEditMode(true);
    setEditId(patient.id);
    setFormData({
      name: patient.name,
      year: patient.year_birth || patient.year || '',
      address: patient.address || '',
      phone: patient.phone || '',
      gender: patient.gender || 'Nam'
    });
  };

  // ✅ Xử lý xóa
  const handleDelete = (id) => {
    if (window.confirm('Bạn có chắc chắn muốn xóa bệnh nhân này không? Hành động này không thể hoàn tác.')) {
      deletePatient(id);
    }
  };

  const  thStyle = {color: '#000', fontWeight: 700};
  return (
    <div style={{ animation: 'fadeIn 0.5s ease-out' }}>
      <div style={{ marginBottom: '32px' }}>
        <h2 style={{ margin: 0 }}>👥 Quản lý Bệnh nhân</h2>
        <p style={{ color: 'var(--text-muted)', marginTop: '4px' }}>Xem danh sách, chỉnh sửa và thêm mới hồ sơ bệnh nhân.</p>
      </div>

      <div className="component-container" style={{ marginBottom: '40px' }}>
        <h3 style={{ marginBottom: '24px', fontSize: '1.25rem', fontWeight: 700 }}>
            {editMode ? '📝 Cập nhật thông tin' : '➕ Thêm Bệnh nhân mới'}
        </h3>
        
        <form onSubmit={handleSubmit}>
            <div className="grid-3" style={{ gap: '24px' }}>
                <div className="form-group">
                    <label>Tên Bệnh nhân</label>
                    <input type="text" name="name" value={formData.name} onChange={handleChange} required placeholder="VD: Nguyễn Văn A" />
                </div>
                <div className="form-group">
                    <label>Năm sinh</label>
                    <input type="number" name="year" value={formData.year} onChange={handleChange} required placeholder="VD: 1990" />
                </div>
                <div className="form-group">
                    <label>Giới tính</label>
                    <select name="gender" value={formData.gender} onChange={handleChange}>
                        <option value="Nam">Nam</option>
                        <option value="Nữ">Nữ</option>
                    </select>
                </div>
            </div>

            <div className="grid-2" style={{ gap: '24px' }}>
                <div className="form-group">
                    <label>Số điện thoại</label>
                    <input type="text" name="phone" value={formData.phone} onChange={handleChange} placeholder="09xxxxxxxx" />
                </div>
                <div className="form-group">
                    <label>Địa chỉ</label>
                    <input type="text" name="address" value={formData.address} onChange={handleChange} placeholder="Hà Nội, Việt Nam" />
                </div>
            </div>

            <div style={{ display: 'flex', gap: '12px', marginTop: '12px' }}>
                <button className="btn btn-primary" type="submit">
                    {editMode ? 'Cập nhật hồ sơ' : 'Thêm mới bệnh nhân'}
                </button>
                {editMode && (
                    <button type="button" className="btn" style={{ backgroundColor: '#e2e8f0', color: '#475569' }}
                        onClick={() => { setEditMode(false); setFormData({ name: '', year: '', address: '', phone: '', gender: 'Nam' }); }}
                    >
                        Hủy bỏ
                    </button>
                )}
            </div>
        </form>
      </div>

      <div className="component-container">
        <h3 style={{ marginBottom: '24px', fontSize: '1.25rem', fontWeight: 700 }}>📋 Danh sách hồ sơ</h3>
        <div className="table-container">
            <table>
                <thead>
                <tr>
                    <th>Mã</th>
                    <th>Tên</th>
                    <th>Năm sinh</th>
                    <th>Giới tính</th>
                    <th>Số ĐT</th>
                    <th>Địa chỉ</th>
                    <th style={{ textAlign: 'right' }}>Hành động</th>
                </tr>
                </thead>
                <tbody>
                {patients.map((patient) => (
                    <tr key={patient.id}>
                    <td style={{ fontWeight: 700, color: 'var(--primary)' }}>#{patient.id}</td>
                    <td style={{ fontWeight: 600 }}>{patient.name}</td>
                    <td>{patient.year_birth || patient.year || '-'}</td>
                    <td>
                        <span className={`badge ${patient.gender === 'Nam' ? 'badge-info' : 'badge-warning'}`} style={{ width: '50px', justifyContent: 'center' }}>
                            {patient.gender || '-'}
                        </span>
                    </td>
                    <td>{patient.phone || '-'}</td>
                    <td>{patient.address || '-'}</td>
                    <td style={{ textAlign: 'right' }}>
                        <button className="btn" style={{ padding: '6px 12px', fontSize: '13px', backgroundColor: 'var(--primary-light)', color: 'var(--primary)' }} onClick={() => handleEdit(patient)}>Sửa</button>
                        <button className="btn" style={{ padding: '6px 12px', fontSize: '13px', backgroundColor: 'var(--danger-light)', color: 'var(--danger)', marginLeft: '8px' }} onClick={() => handleDelete(patient.id)}>Xóa</button>
                    </td>
                    </tr>
                ))}
                {patients.length === 0 && (
                    <tr>
                    <td colSpan="7" style={{ textAlign: 'center', padding: '40px', color: 'var(--text-muted)' }}>
                        Hiện chưa có hồ sơ bệnh nhân nào trong hệ thống.
                    </td>
                    </tr>
                )}
                </tbody>
            </table>
        </div>
      </div>
    </div>
  );
}

export default QuanliBenhNhan;
