import React, { useMemo } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { FaMoneyBillWave, FaUserCheck, FaReceipt, FaCheckCircle, FaHourglassHalf } from 'react-icons/fa';

function Billing({ invoices, payInvoice }) {
  const today = new Date().toISOString().slice(0, 10);

  const todaysRevenue = useMemo(() => invoices.reduce((sum, inv) => {
    if (inv.created_at && inv.created_at.startsWith(today) && inv.status === 'Paid') {
      return sum + (parseFloat(inv.total_amount) || 0);
    }
    return sum;
  }, 0), [invoices, today]);

  const patientsCount = useMemo(() => invoices.reduce((set, inv) => {
    if (inv.created_at && inv.created_at.startsWith(today)) {
      set.add(inv.patientName || inv.id);
    }
    return set;
  }, new Set()).size, [invoices, today]);

  const revenueChartData = useMemo(() => {
    const result = [];
    const now = new Date();
    for (let i = 6; i >= 0; i--) {
      const day = new Date(now);
      day.setDate(now.getDate() - i);
      const key = day.toISOString().slice(0, 10);
      result.push({ date: key, label: `${day.getDate()}/${day.getMonth() + 1}`, revenue: 0 });
    }

    invoices.forEach(inv => {
      if (!inv.created_at || inv.status !== 'Paid') return;
      const created = inv.created_at.slice(0, 10);
      const dayItem = result.find(item => item.date === created);
      if (dayItem) {
        dayItem.revenue += parseFloat(inv.total_amount) || 0;
      }
    });

    return result;
  }, [invoices]);

  return (
    <div style={{ animation: 'fadeIn 0.5s ease-out' }}>
      <div style={{ marginBottom: '32px' }}>
        <h2 style={{ margin: 0 }}>💰 Quản lý Thanh toán & Thu ngân</h2>
        <p style={{ color: 'var(--text-muted)', marginTop: '4px' }}>Theo dõi doanh thu, xử lý hóa đơn và quản lý lịch sử thanh toán của bệnh nhân.</p>
      </div>

      <div className="grid-2" style={{ marginBottom: '32px', gap: '32px' }}>
        <div className="component-container" style={{ display: 'flex', alignItems: 'center', gap: '24px', borderLeft: '6px solid var(--success)', padding: '32px' }}>
          <div style={{ width: '64px', height: '64px', borderRadius: '16px', backgroundColor: 'var(--success-light)', color: 'var(--success)', fontSize: '28px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <FaMoneyBillWave />
          </div>
          <div>
            <p style={{ margin: 0, fontSize: '0.875rem', color: 'var(--text-muted)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px' }}>DOANH THU HÔM NAY</p>
            <h3 style={{ margin: '4px 0 0 0', fontSize: '2rem', fontWeight: 800, color: 'var(--text-main)' }}>{todaysRevenue.toLocaleString('vi-VN')} đ</h3>
          </div>
        </div>
        <div className="component-container" style={{ display: 'flex', alignItems: 'center', gap: '24px', borderLeft: '6px solid var(--primary)', padding: '32px' }}>
          <div style={{ width: '64px', height: '64px', borderRadius: '16px', backgroundColor: 'var(--primary-light)', color: 'var(--primary)', fontSize: '28px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <FaUserCheck />
          </div>
          <div>
            <p style={{ margin: 0, fontSize: '0.875rem', color: 'var(--text-muted)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px' }}>BỆNH NHÂN HÔM NAY</p>
            <h3 style={{ margin: '4px 0 0 0', fontSize: '2rem', fontWeight: 800, color: 'var(--text-main)' }}>{patientsCount} người</h3>
          </div>
        </div>
      </div>

      <div className="component-container" style={{ marginBottom: '40px', padding: '32px' }}>
        <h3 style={{ marginBottom: '24px', fontSize: '1.25rem', fontWeight: 700 }}>📈 Biểu đồ doanh thu 7 ngày gần nhất</h3>
        <div style={{ width: '100%', height: 350 }}>
          <ResponsiveContainer>
            <BarChart data={revenueChartData}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" />
              <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{fill: 'var(--text-muted)', fontSize: 12}} dy={10} />
              <YAxis 
                axisLine={false} 
                tickLine={false} 
                tick={{fill: 'var(--text-muted)', fontSize: 12}} 
                tickFormatter={value => value >= 1000000 ? `${(value / 1000000).toFixed(1)}M` : value.toLocaleString()}
                dx={-10}
              />
              <Tooltip 
                cursor={{fill: 'var(--primary-light)', opacity: 0.4}} 
                contentStyle={{borderRadius: '12px', border: 'none', boxShadow: 'var(--shadow-lg)', padding: '12px'}} 
              />
              <Bar dataKey="revenue" fill="var(--primary)" radius={[6, 6, 0, 0]} barSize={40} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="component-container" style={{ padding: '32px' }}>
        <h3 style={{ marginBottom: '24px', fontSize: '1.25rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '12px' }}>
          <FaReceipt style={{ color: 'var(--primary)' }} /> Danh sách hóa đơn dịch vụ
        </h3>
        <div className="table-container">
          <table>
            <thead>
              <tr>
                <th>Mã HĐ</th>
                <th>Bệnh nhân</th>
                <th>Bác sĩ chỉ định</th>
                <th>Tổng tiền (VNĐ)</th>
                <th>Trạng thái</th>
                <th style={{ textAlign: 'right' }}>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {invoices.map(inv => (
                <tr key={inv.id}>
                  <td><code style={{ backgroundColor: 'var(--primary-light)', color: 'var(--primary)', padding: '4px 8px', borderRadius: '6px', fontWeight: 700 }}>#{inv.id}</code></td>
                  <td><strong style={{ color: 'var(--text-main)' }}>{inv.patientName || '-'}</strong></td>
                  <td>{inv.doctorName || '-'}</td>
                  <td style={{ fontWeight: 800, color: 'var(--text-main)', fontSize: '1rem' }}>{(parseFloat(inv.total_amount) || 0).toLocaleString()} đ</td>
                  <td>
                    <span className={`badge ${inv.status === 'Paid' ? 'badge-success' : 'badge-warning'}`} style={{ padding: '6px 16px' }}>
                      {inv.status === 'Paid' ? <><FaCheckCircle /> Đã thu tiền</> : <><FaHourglassHalf /> Chờ thanh toán</>}
                    </span>
                  </td>
                  <td style={{ textAlign: 'right' }}>
                    {inv.status === 'Unpaid' ? (
                      <button className="btn btn-primary" style={{ padding: '8px 20px', fontSize: '14px' }} onClick={() => payInvoice(inv.id)}>
                        Xác nhận thanh toán
                      </button>
                    ) : (
                      <span style={{ color: 'var(--success)', fontSize: '0.95rem', fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: '6px' }}>
                        <FaCheckCircle /> HOÀN TẤT
                      </span>
                    )}
                  </td>
                </tr>
              ))}
              {invoices.length === 0 && (
                <tr>
                  <td colSpan="6" style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '60px' }}>
                    <FaReceipt size={64} style={{ marginBottom: '20px', opacity: 0.1 }} />
                    <p style={{ fontSize: '1.1rem' }}>Chưa có hóa đơn nào phát sinh trong hệ thống.</p>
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

export default Billing;
