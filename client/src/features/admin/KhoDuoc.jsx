import React, { useEffect, useState } from 'react';
import { getPharmacyOrdersAPI } from '../../api/api';
import { FaPills, FaBox, FaClock, FaCheckCircle, FaExclamationTriangle, FaEdit, FaTrash } from 'react-icons/fa';

function KhoDuoc({ medicines, addMedicine, updateMedicine, deleteMedicine, dispenseOrder }) {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(false);
  const [formState, setFormState] = useState({ name: '', unit: 'viên', price: 0, stock: 0 });
  const [editId, setEditId] = useState(null);

  const loadOrders = async () => {
    setLoading(true);
    try {
      const res = await getPharmacyOrdersAPI();
      if (res.data.success) {
        setOrders(res.data.orders || []);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOrders();
  }, []);

  const handleChange = (field, value) => {
    setFormState(prev => ({ ...prev, [field]: value }));
  };

  const resetForm = () => {
    setFormState({ name: '', unit: 'viên', price: 0, stock: 0 });
    setEditId(null);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    const payload = {
      name: formState.name,
      unit: formState.unit,
      price: Number(formState.price) || 0,
      stock: Number(formState.stock) || 0,
    };

    try {
      if (editId) {
        await updateMedicine(editId, payload);
      } else {
        await addMedicine(payload);
      }
      resetForm();
    } catch (err) {
      console.error(err);
    }
  };

  const handleEdit = (medicine) => {
    setEditId(medicine.id);
    setFormState({
      name: medicine.name || '',
      unit: medicine.unit || 'viên',
      price: medicine.price || 0,
      stock: medicine.stock || 0,
    });
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Xác nhận xóa thuốc này?')) return;
    await deleteMedicine(id);
  };

  const handleDispense = async (appointmentId) => {
    if (!window.confirm('Xác nhận xuất thuốc cho đơn này?')) return;
    await dispenseOrder(appointmentId);
    loadOrders();
  };

  return (
    <div style={{ animation: 'fadeIn 0.5s ease-out' }}>
      <div style={{ marginBottom: '32px' }}>
        <h2 style={{ margin: 0 }}>💊 Quản lý Kho Dược</h2>
        <p style={{ color: 'var(--text-muted)', marginTop: '4px' }}>Quản lý danh mục thuốc, tồn kho và xử lý cấp phát đơn thuốc.</p>
      </div>

      <div className="grid-2" style={{ gridTemplateColumns: '1.5fr 1fr', alignItems: 'start', marginBottom: '32px', gap: '32px' }}>
        <div className="component-container" style={{ padding: '32px' }}>
          <h3 style={{ marginBottom: '24px', fontSize: '1.25rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '12px' }}>
            <FaBox style={{ color: 'var(--primary)' }} /> Danh mục thuốc trong kho
          </h3>
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>Tên thuốc</th>
                  <th>Đơn vị</th>
                  <th>Giá (VNĐ)</th>
                  <th>Tồn kho</th>
                  <th style={{ textAlign: 'right' }}>Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {medicines.map(m => (
                  <tr key={m.id}>
                    <td><strong style={{ color: 'var(--text-main)' }}>{m.name}</strong></td>
                    <td><span className="badge badge-info">{m.unit}</span></td>
                    <td style={{ fontWeight: 600 }}>{Number(m.price).toLocaleString()}</td>
                    <td>
                      <span className={`badge ${m.stock < 10 ? 'badge-danger' : 'badge-success'}`} style={{ minWidth: '40px', justifyContent: 'center' }}>
                        {m.stock}
                      </span>
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <button onClick={() => handleEdit(m)} className="btn" style={{ padding: '6px 10px', backgroundColor: 'var(--primary-light)', color: 'var(--primary)', border: 'none' }}><FaEdit /></button>
                      <button onClick={() => handleDelete(m.id)} className="btn" style={{ padding: '6px 10px', backgroundColor: 'var(--danger-light)', color: 'var(--danger)', border: 'none', marginLeft: '8px' }}><FaTrash /></button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="component-container" style={{ padding: '32px' }}>
          <h3 style={{ marginBottom: '24px', fontSize: '1.25rem', fontWeight: 700 }}>
            {editId ? '📝 Sửa thông tin thuốc' : '➕ Thêm thuốc mới'}
          </h3>
          <form onSubmit={handleSave}>
            <div className="form-group">
              <label>Tên thuốc</label>
              <input value={formState.name} onChange={e => handleChange('name', e.target.value)} required placeholder="VD: Paracetamol 500mg" />
            </div>
            <div className="grid-2" style={{ gap: '20px' }}>
              <div className="form-group">
                <label>Đơn vị</label>
                <select value={formState.unit} onChange={e => handleChange('unit', e.target.value)}>
                  <option value="viên">viên</option>
                  <option value="lọ">lọ</option>
                  <option value="ống">ống</option>
                  <option value="chai">chai</option>
                  <option value="vỉ">vỉ</option>
                </select>
              </div>
              <div className="form-group">
                <label>Tồn kho</label>
                <input type="number" value={formState.stock} onChange={e => handleChange('stock', e.target.value)} required />
              </div>
            </div>
            <div className="form-group">
              <label>Giá bán (VNĐ)</label>
              <input type="number" value={formState.price} onChange={e => handleChange('price', e.target.value)} required />
            </div>
            <div style={{ display: 'flex', gap: '12px', marginTop: '12px' }}>
              <button type="submit" className="btn btn-primary" style={{ flex: 1 }}>
                {editId ? 'Cập nhật' : 'Thêm vào kho'}
              </button>
              {editId && (
                <button type="button" className="btn" onClick={resetForm} style={{ backgroundColor: '#e2e8f0', color: '#475569' }}>Hủy</button>
              )}
            </div>
          </form>
        </div>
      </div>

      <div className="component-container" style={{ padding: '32px' }}>
        <h3 style={{ marginBottom: '24px', fontSize: '1.25rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '12px' }}>
          <FaClock style={{ color: 'var(--warning)' }} /> Đơn thuốc đang chờ xuất
        </h3>
        {loading ? (
          <div style={{ textAlign: 'center', padding: '40px' }}><div className="spinner" style={{ margin: '0 auto' }}></div></div>
        ) : orders.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '60px', color: 'var(--text-muted)' }}>
            <FaCheckCircle size={64} style={{ marginBottom: '20px', opacity: 0.1 }} />
            <p style={{ fontSize: '1.1rem' }}>Hiện không có đơn thuốc nào đang chờ xử lý.</p>
          </div>
        ) : (
          <div style={{ display: 'grid', gap: '24px' }}>
            {orders.map(order => (
              <div key={order.appointmentId} style={{ border: '1px solid var(--border)', borderRadius: '16px', padding: '24px', backgroundColor: '#fff', transition: 'var(--transition)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '24px' }}>
                  <div>
                    <h4 style={{ fontSize: '1.25rem', margin: '0 0 10px', color: 'var(--text-main)' }}>Bệnh nhân: {order.patientName}</h4>
                    <div style={{ display: 'grid', gap: '6px', fontSize: '0.9rem', color: 'var(--text-muted)' }}>
                        <span>📅 Thời gian khám: <strong>{order.time_booked}</strong></span>
                        <span>👨‍⚕️ Bác sĩ chỉ định: <strong>{order.doctorName}</strong></span>
                    </div>
                    <div style={{ marginTop: '16px' }}>
                        <span className={`badge ${order.invoiceStatus === 'Paid' ? 'badge-success' : 'badge-warning'}`} style={{ padding: '6px 16px' }}>
                          {order.invoiceStatus === 'Paid' ? 'Đã thanh toán' : 'Chờ thanh toán'}
                        </span>
                    </div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    {order.invoiceStatus !== 'Paid' && (
                      <div style={{ color: 'var(--danger)', fontSize: '0.85rem', marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '6px', justifyContent: 'flex-end', fontWeight: 600 }}>
                        <FaExclamationTriangle /> YÊU CẦU THANH TOÁN TRƯỚC
                      </div>
                    )}
                    <button onClick={() => handleDispense(order.appointmentId)} className="btn btn-primary" style={{ backgroundColor: order.invoiceStatus === 'Paid' ? '#10b981' : 'var(--secondary)', opacity: order.invoiceStatus === 'Paid' ? 1 : 0.7 }}>
                      <FaCheckCircle /> Xác nhận xuất thuốc
                    </button>
                  </div>
                </div>
                
                <div className="table-container" style={{ border: '1px solid #f1f5f9' }}>
                  <table>
                    <thead>
                      <tr>
                        <th style={{ backgroundColor: '#f8fafc', padding: '12px 20px' }}>Tên thuốc</th>
                        <th style={{ backgroundColor: '#f8fafc', padding: '12px 20px' }}>Số lượng</th>
                        <th style={{ backgroundColor: '#f8fafc', padding: '12px 20px' }}>Liều dùng chỉ định</th>
                      </tr>
                    </thead>
                    <tbody>
                      {order.items.map((item, idx) => (
                        <tr key={idx}>
                          <td style={{ fontWeight: 600 }}>{item.medicineName}</td>
                          <td><span className="badge badge-info">{item.quantity} {item.unit}</span></td>
                          <td style={{ color: 'var(--text-muted)', fontSize: '0.9rem', fontStyle: 'italic' }}>{item.dosage || 'Theo chỉ dẫn bác sĩ'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default KhoDuoc;
