import React, { useMemo } from 'react';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, 
  PieChart, Pie, Cell, AreaChart, Area
} from 'recharts';
import { FaUserInjured, FaUserMd, FaCalendarCheck, FaMoneyBillWave, FaArrowUp, FaChartLine } from 'react-icons/fa';

function Home({ patients, doctors, appointments }) {
  const totalPatients = patients?.length || 0;
  const totalDoctors = doctors?.length || 0;
  const totalAppointments = appointments?.length || 0;
  
  const completedAppts = appointments?.filter(a => a.status === 'Hoàn thành') || [];
  const totalRevenue = completedAppts.reduce((sum, app) => sum + (parseFloat(app.fee) || 0), 0);

  const dataRevenue = useMemo(() => {
      const today = new Date();
      const dayOfWeek = today.getDay();
      const daysFromMonday = dayOfWeek === 0 ? 6 : dayOfWeek - 1;
      const mondayDate = new Date(today);
      mondayDate.setDate(today.getDate() - daysFromMonday);
      mondayDate.setHours(0, 0, 0, 0);

      const daysMap = [
          { name: 'Thứ 2', revenue: 0, date: new Date(mondayDate) },
          { name: 'Thứ 3', revenue: 0, date: new Date(mondayDate) },
          { name: 'Thứ 4', revenue: 0, date: new Date(mondayDate) },
          { name: 'Thứ 5', revenue: 0, date: new Date(mondayDate) },
          { name: 'Thứ 6', revenue: 0, date: new Date(mondayDate) },
          { name: 'Thứ 7', revenue: 0, date: new Date(mondayDate) },
          { name: 'CN', revenue: 0, date: new Date(mondayDate) },
      ];

      for (let i = 0; i < 7; i++) {
          daysMap[i].date = new Date(mondayDate);
          daysMap[i].date.setDate(mondayDate.getDate() + i);
      }

      appointments?.forEach(app => {
          if (app.status === 'Hoàn thành' && app.fee) {
              let date;
              let dateStr = app.time_booked || app.time || '';
              if (dateStr.includes('-')) {
                  const datePart = dateStr.split(' ')[0];
                  const [year, month, day] = datePart.split('-');
                  date = new Date(year, month - 1, day);
              } else if (dateStr.includes('/')) {
                  const parts = dateStr.split(' ')[0].split('/');
                  date = new Date(parts[2], parts[1] - 1, parts[0]);
              } else {
                  date = new Date(dateStr);
              }
              if (date) {
                  date.setHours(0, 0, 0, 0);
                  const matchingDay = daysMap.find(d => d.date.getTime() === date.getTime());
                  if (matchingDay) matchingDay.revenue += parseFloat(app.fee) || 0;
              }
          }
      });
      return daysMap.map(({ name, revenue }) => ({ name, revenue }));
  }, [appointments]);

  const dataPie = useMemo(() => {
      const stats = {};
      doctors?.forEach(doc => {
          const spec = doc.specialty || 'Chưa rõ';
          stats[spec] = (stats[spec] || 0) + 1;
      });
      return Object.keys(stats).map(key => ({ name: key, value: stats[key] }));
  }, [doctors]);

  const COLORS = ['#2563eb', '#10b981', '#f59e0b', '#ef4444', '#0ea5e9'];

  const StatCard = ({ title, value, icon: Icon, colorClass, trend }) => (
    <div className="component-container" style={{ padding: '32px', display: 'flex', flexDirection: 'column', gap: '16px', position: 'relative', overflow: 'hidden' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div style={{ 
            width: '48px', height: '48px', borderRadius: '12px', 
            backgroundColor: `var(--${colorClass}-light)`, color: `var(--${colorClass})`,
            display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '20px'
        }}>
            <Icon />
        </div>
        {trend && (
            <span style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--success)', display: 'flex', alignItems: 'center', gap: '4px', backgroundColor: 'var(--success-light)', padding: '4px 8px', borderRadius: '20px' }}>
                <FaArrowUp /> {trend}
            </span>
        )}
      </div>
      <div>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem', fontWeight: 600, marginBottom: '4px' }}>{title}</p>
        <h3 style={{ fontSize: '1.75rem', fontWeight: 800, letterSpacing: '-0.025em' }}>{value}</h3>
      </div>
      <div style={{ 
          position: 'absolute', right: '-10px', bottom: '-10px', opacity: 0.03, fontSize: '100px', transform: 'rotate(-15deg)'
      }}>
          <Icon />
      </div>
    </div>
  );

  return (
    <div style={{ animation: 'fadeIn 0.5s ease-out' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '32px' }}>
          <div>
            <h2 style={{ margin: 0 }}>📊 Trung tâm Điều hành</h2>
            <p style={{ color: 'var(--text-muted)', marginTop: '4px' }}>Chào mừng trở lại! Dưới đây là tình hình bệnh viện hôm nay.</p>
          </div>
          <button className="btn btn-primary"><FaChartLine /> Xuất báo cáo</button>
      </div>

      <div className="grid-3" style={{ marginBottom: '40px', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '24px' }}>
        <StatCard title="Doanh thu thực tế" value={`${totalRevenue.toLocaleString()} đ`} icon={FaMoneyBillWave} colorClass="success" trend="12%" />
        <StatCard title="Bệnh nhân đăng ký" value={totalPatients} icon={FaUserInjured} colorClass="primary" trend="5%" />
        <StatCard title="Đội ngũ bác sĩ" value={totalDoctors} icon={FaUserMd} colorClass="info" />
        <StatCard title="Tổng lượt khám" value={totalAppointments} icon={FaCalendarCheck} colorClass="warning" trend="8%" />
      </div>

      <div className="grid-2" style={{ marginBottom: '40px', gap: '32px' }}>
        <div className="component-container" style={{ padding: '32px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
            <h3 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 700 }}>Doanh thu theo tuần</h3>
            <select style={{ width: 'auto', padding: '6px 12px', fontSize: '0.875rem' }}>
                <option>Tuần này</option>
                <option>Tuần trước</option>
            </select>
          </div>
          <div style={{ width: '100%', height: 350 }}>
            <ResponsiveContainer>
              <AreaChart data={dataRevenue}>
                <defs>
                  <linearGradient id="colorRev" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="var(--primary)" stopOpacity={0.1}/>
                    <stop offset="95%" stopColor="var(--primary)" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill: 'var(--text-muted)', fontSize: 12}} dy={10} />
                <YAxis axisLine={false} tickLine={false} tick={{fill: 'var(--text-muted)', fontSize: 12}} dx={-10} tickFormatter={(val) => `${(val/1000000).toFixed(1)}M`} />
                <Tooltip 
                    cursor={{stroke: 'var(--primary)', strokeWidth: 2}} 
                    contentStyle={{borderRadius: '12px', border: 'none', boxShadow: 'var(--shadow-lg)', padding: '12px'}}
                    formatter={(val) => [`${val.toLocaleString()} đ`, 'Doanh thu']}
                />
                <Area type="monotone" dataKey="revenue" stroke="var(--primary)" strokeWidth={3} fillOpacity={1} fill="url(#colorRev)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="component-container" style={{ padding: '32px' }}>
          <h3 style={{ marginBottom: '24px', fontSize: '1.25rem', fontWeight: 700 }}>Phân bổ chuyên khoa</h3>
          <div style={{ width: '100%', height: 350 }}>
            <ResponsiveContainer>
              <PieChart>
                <Pie data={dataPie} innerRadius={80} outerRadius={110} paddingAngle={8} dataKey="value" stroke="none">
                  {dataPie.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{borderRadius: '12px', border: 'none', boxShadow: 'var(--shadow-lg)'}} />
                <Legend verticalAlign="bottom" align="center" iconType="circle" wrapperStyle={{paddingTop: '20px'}} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Home;
