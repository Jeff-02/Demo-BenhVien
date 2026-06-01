import React, { useEffect, useMemo, useState } from 'react';
import { Button, Card, Checkbox, Col, Divider, Form, Input, InputNumber, Row, Select, Space, Typography, Tag, List, Avatar, Empty } from 'antd';
import { FaUserEdit, FaNotesMedical, FaPills, FaFlask, FaCheckCircle, FaUserInjured, FaClock, FaSearch, FaChevronRight, FaMoneyBillWave } from 'react-icons/fa';

const { TextArea } = Input;
const { Title, Text } = Typography;

const testOptions = [
  'Xét nghiệm máu',
  'Siêu âm',
  'Chụp X-quang',
  'ECG',
  'Công thức máu',
];

function DoctorAppointments({ user, appointments, medicines, completeExam, updateAppointment }) {
  const [selectedAppointment, setSelectedAppointment] = useState(null);
  const [prescriptionRows, setPrescriptionRows] = useState([{ key: Date.now(), medicineId: null, quantity: 1, dosage: '' }]);
  const [searchTerm, setSearchTerm] = useState('');
  const [form] = Form.useForm();

  const myAppointments = useMemo(() => {
    if (!appointments) return [];
    const doctorId = user?.doctorId || user?.id;
    return appointments
      .filter(app => Number(app.doctor_id) === Number(doctorId) || Number(app.assignedDoctor) === Number(doctorId) || (app.doctorName && app.doctorName.toLowerCase() === (user?.full_name || user?.name || '').toLowerCase()))
      .sort((a, b) => {
        const getSafeTime = (timeStr) => {
            if (timeStr && typeof timeStr === 'string' && timeStr.includes(' (')) {
                return new Date(timeStr.split(' ')[0]).getTime() || 0;
            }
            return new Date(timeStr || 0).getTime() || 0;
        };
        const timeA = getSafeTime(a.time_booked || a.created_at);
        const timeB = getSafeTime(b.time_booked || b.created_at);
        return timeB - timeA;
      });
  }, [appointments, user]);

  const filteredAppointments = useMemo(() => {
      return myAppointments.filter(app => 
        app.patientName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        app.status?.toLowerCase().includes(searchTerm.toLowerCase())
      );
  }, [myAppointments, searchTerm]);

  useEffect(() => {
    if (selectedAppointment) {
      form.setFieldsValue({
        result: selectedAppointment.result || '',
        fee: selectedAppointment.fee || 0,
        tests: Array.isArray(selectedAppointment.tests) ? selectedAppointment.tests : [],
      });
      setPrescriptionRows(selectedAppointment.prescription?.length > 0
        ? selectedAppointment.prescription.map(item => ({
            key: item.medicineId || Date.now() + Math.random(),
            medicineId: item.medicineId,
            quantity: item.quantity,
            dosage: item.dosage || '',
          }))
        : [{ key: Date.now(), medicineId: null, quantity: 1, dosage: '' }]
      );
    } else {
      form.resetFields();
    }
  }, [selectedAppointment, form]);

  const waitingCount = useMemo(() => myAppointments.filter(app => ['Chờ khám', 'Đang chờ bác sĩ', 'Đang khám'].includes(app.status)).length, [myAppointments]);

  const handleSelectAppointment = (app) => {
    setSelectedAppointment(app);
    if (app.status === 'Chờ khám' || app.status === 'Đang chờ bác sĩ') {
      updateAppointment({ ...app, status: 'Đang khám' });
    }
  };

  const handleAddRow = () => {
    setPrescriptionRows(prev => [...prev, { key: Date.now(), medicineId: null, quantity: 1, dosage: '' }]);
  };

  const handleRemoveRow = (key) => {
    setPrescriptionRows(prev => prev.filter(row => row.key !== key));
  };

  const handleRowChange = (key, field, value) => {
    setPrescriptionRows(prev => prev.map(row => row.key === key ? { ...row, [field]: value } : row));
  };

  const previewTotal = useMemo(() => {
    if (!selectedAppointment) return 0;
    return prescriptionRows.reduce((sum, row) => {
      const med = medicines.find(m => Number(m.id) === Number(row.medicineId));
      const price = med ? parseFloat(med.price || 0) : 0;
      return sum + price * (parseFloat(row.quantity) || 0);
    }, parseFloat(form.getFieldValue('fee') || 0));
  }, [selectedAppointment, prescriptionRows, medicines, form]);

  const handleSubmit = async (values) => {
    if (!selectedAppointment) return;
    const prescription = prescriptionRows.filter(row => row.medicineId).map(row => ({
      medicineId: row.medicineId,
      quantity: Number(row.quantity) || 1,
      dosage: row.dosage,
    }));

    const payload = {
      result: values.result || '',
      fee: values.fee || 0,
      status: prescription.length > 0 ? 'Chờ xuất thuốc' : 'Hoàn thành',
      tests: values.tests || [],
      prescription,
    };

    await completeExam({ appointmentId: selectedAppointment.id, payload });
    setSelectedAppointment(null);
    setPrescriptionRows([{ key: Date.now(), medicineId: null, quantity: 1, dosage: '' }]);
  };

  const getStatusTag = (status) => {
    switch (status) {
      case 'Đang khám': return <Tag color="blue" style={{borderRadius: '12px'}}>Đang khám</Tag>;
      case 'Đang chờ bác sĩ': return <Tag color="orange" style={{borderRadius: '12px'}}>Đang chờ</Tag>;
      case 'Chờ khám': return <Tag color="default" style={{borderRadius: '12px'}}>Chờ khám</Tag>;
      default: return <Tag style={{borderRadius: '12px'}}>{status}</Tag>;
    }
  };

  return (
    <div style={{ animation: 'fadeIn 0.5s ease-out' }}>
      <div style={{ marginBottom: 32, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
        <div>
            <h2 style={{ margin: 0 }}>📋 Quản lý Lịch khám</h2>
            <p style={{ color: 'var(--text-muted)', marginTop: '4px' }}>Hôm nay bạn có <strong>{waitingCount}</strong> bệnh nhân đang chờ.</p>
        </div>
      </div>

      <Row gutter={[32, 32]}>
        <Col xs={24} lg={9}>
          <div className="component-container" style={{ padding: '24px', height: 'calc(100vh - 200px)', display: 'flex', flexDirection: 'column' }}>
            <div style={{ marginBottom: '20px' }}>
                <Input 
                    prefix={<FaSearch style={{color: 'var(--text-muted)'}}/>} 
                    placeholder="Tìm tên bệnh nhân..." 
                    value={searchTerm}
                    onChange={e => setSearchTerm(e.target.value)}
                    style={{ borderRadius: '12px', padding: '10px 16px' }}
                />
            </div>
            
            <div style={{ flex: 1, overflowY: 'auto', paddingRight: '4px' }}>
                {filteredAppointments.length === 0 ? (
                  <Empty description="Không có bệnh nhân" style={{ marginTop: 40 }} />
                ) : (
                  <List
                    itemLayout="horizontal"
                    dataSource={filteredAppointments}
                    renderItem={app => (
                      <div 
                        onClick={() => handleSelectAppointment(app)}
                        style={{ 
                            cursor: 'pointer', 
                            padding: '16px', 
                            borderRadius: '16px', 
                            marginBottom: '12px',
                            border: '1px solid',
                            borderColor: selectedAppointment?.id === app.id ? 'var(--primary)' : 'var(--border)',
                            backgroundColor: selectedAppointment?.id === app.id ? 'var(--primary-light)' : '#fff',
                            transition: 'var(--transition)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between'
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                            <Avatar size={48} icon={<FaUserInjured />} style={{ backgroundColor: selectedAppointment?.id === app.id ? 'var(--primary)' : '#f1f5f9', color: selectedAppointment?.id === app.id ? '#fff' : 'var(--primary)' }} />
                            <div>
                                <div style={{ fontWeight: 700, fontSize: '1rem', color: selectedAppointment?.id === app.id ? 'var(--primary)' : 'var(--text-main)' }}>{app.patientName}</div>
                                <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '4px' }}><FaClock size={10}/> {app.time_booked}</div>
                            </div>
                        </div>
                        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '4px' }}>
                            {getStatusTag(app.status)}
                            <FaChevronRight style={{ fontSize: '12px', color: 'var(--text-muted)', opacity: selectedAppointment?.id === app.id ? 1 : 0.3 }} />
                        </div>
                      </div>
                    )}
                  />
                )}
            </div>
          </div>
        </Col>

        <Col xs={24} lg={15}>
          <div className="component-container" style={{ padding: '32px', height: 'calc(100vh - 200px)', overflowY: 'auto' }}>
            {!selectedAppointment ? (
              <div style={{ padding: '100px 40px', textAlign: 'center' }}>
                <div style={{ width: 120, height: 120, borderRadius: '50%', backgroundColor: '#f8fafc', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 24px' }}>
                    <FaNotesMedical size={48} style={{ color: '#cbd5e1' }} />
                </div>
                <h3 style={{ color: 'var(--text-main)', marginBottom: '8px' }}>Chưa chọn hồ sơ</h3>
                <p style={{ color: 'var(--text-muted)' }}>Vui lòng chọn một bệnh nhân từ danh sách bên trái để bắt đầu khám bệnh.</p>
              </div>
            ) : (
              <div>
                <div style={{ marginBottom: 32, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <Title level={3} style={{ margin: 0 }}>🩺 Chẩn đoán cho {selectedAppointment.patientName}</Title>
                    <Tag color="blue" style={{ padding: '4px 12px', borderRadius: '12px' }}>{selectedAppointment.specialty}</Tag>
                </div>

                <div style={{ marginBottom: 32, padding: '24px', backgroundColor: '#f8fafc', borderRadius: '16px', border: '1px solid var(--border)' }}>
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 700, marginBottom: '8px' }}>Triệu chứng lâm sàng</div>
                    <div style={{ fontSize: '1.05rem', fontWeight: 500, color: 'var(--text-main)' }}>{selectedAppointment.symptoms || 'Bệnh nhân không mô tả triệu chứng cụ thể.'}</div>
                </div>

                <Form form={form} layout="vertical" onFinish={handleSubmit} requiredMark={false}>
                  <Form.Item 
                    label={<span style={{fontWeight: 700, fontSize: '0.9rem'}}><FaUserEdit /> Kết quả & Kết luận</span>} 
                    name="result" 
                    rules={[{ required: true, message: 'Vui lòng nhập kết luận khám' }]}
                  > 
                    <TextArea rows={5} style={{ borderRadius: '12px' }} placeholder="Nhập kết quả khám bệnh, chẩn đoán chi tiết và hướng điều trị..." />
                  </Form.Item>

                  <Row gutter={32}>
                    <Col span={14}>
                      <Form.Item label={<span style={{fontWeight: 700, fontSize: '0.9rem'}}><FaFlask /> Yêu cầu xét nghiệm</span>} name="tests">
                        <Checkbox.Group options={testOptions} className="modern-checkbox-group" />
                      </Form.Item>
                    </Col>
                    <Col span={10}>
                      <Form.Item label={<span style={{fontWeight: 700, fontSize: '0.9rem'}}><FaMoneyBillWave /> Viện phí khám (VNĐ)</span>} name="fee" rules={[{ required: true, message: 'Nhập viện phí' }]}> 
                        <InputNumber 
                            style={{ width: '100%', borderRadius: '12px' }} 
                            min={0} 
                            size="large"
                            formatter={value => `${value}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
                            parser={value => value.replace(/\$\s?|(,*)/g, '')}
                        />
                      </Form.Item>
                    </Col>
                  </Row>

                  <div style={{ margin: '32px 0 24px' }}>
                    <Divider orientation="left" style={{ margin: 0 }}><span style={{fontWeight: 700, color: 'var(--text-muted)'}}><FaPills /> KÊ ĐƠN THUỐC</span></Divider>
                  </div>
                  
                  <div style={{ display: 'grid', gap: '16px' }}>
                      {prescriptionRows.map((row) => (
                        <div key={row.key} style={{ display: 'grid', gridTemplateColumns: '1.5fr 100px 2fr auto', gap: '12px', alignItems: 'start', padding: '16px', backgroundColor: '#fff', border: '1px solid var(--border)', borderRadius: '16px' }}>
                          <Select
                            placeholder="Tên thuốc"
                            value={row.medicineId}
                            onChange={(value) => handleRowChange(row.key, 'medicineId', value)}
                            options={medicines.map(m => ({ label: `${m.name} (${m.unit})`, value: m.id }))}
                            showSearch
                            style={{ width: '100%' }}
                          />
                          <InputNumber
                            min={1}
                            value={row.quantity}
                            onChange={(value) => handleRowChange(row.key, 'quantity', value)}
                            style={{ width: '100%' }}
                            placeholder="SL"
                          />
                          <Input
                            value={row.dosage}
                            onChange={(e) => handleRowChange(row.key, 'dosage', e.target.value)}
                            placeholder="Cách dùng..."
                          />
                          <Button type="text" danger icon={<FaPills />} onClick={() => handleRemoveRow(row.key)} />
                        </div>
                      ))}
                  </div>
                  
                  <Button 
                    type="dashed" 
                    onClick={handleAddRow} 
                    block 
                    style={{ marginTop: '16px', borderRadius: '12px', height: '48px', color: 'var(--primary)', borderColor: 'var(--primary)' }}
                  >
                    + Thêm thuốc mới vào đơn
                  </Button>

                  <div style={{ marginTop: 40, padding: '24px', backgroundColor: 'var(--success-light)', borderRadius: '16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div style={{ color: 'var(--success)', fontWeight: 700, fontSize: '1rem' }}>TỔNG CHI PHÍ DỰ TÍNH</div>
                    <div style={{ color: 'var(--success)', fontSize: '1.75rem', fontWeight: 800 }}>{previewTotal.toLocaleString('vi-VN')} đ</div>
                  </div>

                  <div style={{ marginTop: 40, display: 'flex', gap: '16px', justifyContent: 'flex-end' }}>
                    <Button size="large" style={{ borderRadius: '12px', padding: '0 32px' }} onClick={() => setSelectedAppointment(null)}>Đóng lại</Button>
                    <Button type="primary" size="large" htmlType="submit" style={{ borderRadius: '12px', padding: '0 40px' }} icon={<FaCheckCircle />}>Hoàn tất & Lưu hồ sơ</Button>
                  </div>
                </Form>
              </div>
            )}
          </div>
        </Col>
      </Row>
    </div>
  );
}

export default DoctorAppointments;
