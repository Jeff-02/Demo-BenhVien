const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const mysql = require('mysql2');

const app = express();
const PORT = 5000;

app.use(cors());
app.use(bodyParser.json());

// 1. KẾT NỐI DATABASE
const db = mysql.createConnection({
    host: 'localhost',
    user: 'root',      
    password: 'Jeff1911!',      
    database: 'hospital_db'
});


db.connect(err => {
    if (err) console.error('Lỗi kết nối MySQL:', err);
    else {
        console.log('Đã kết nối MySQL thành công!');

        // Tạo các bảng mở rộng nếu chưa tồn tại
        const schemaQueries = [
            `CREATE TABLE IF NOT EXISTS users (
                id INT AUTO_INCREMENT PRIMARY KEY,
                username VARCHAR(50) NOT NULL UNIQUE,
                password VARCHAR(255) NOT NULL,
                role ENUM('admin', 'doctor', 'patient', 'receptionist', 'pharmacist', 'accountant') NOT NULL,
                full_name VARCHAR(100) NOT NULL,
                email VARCHAR(100) DEFAULT NULL,
                google_id VARCHAR(100) DEFAULT NULL
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
            `CREATE TABLE IF NOT EXISTS patients (
                id INT AUTO_INCREMENT PRIMARY KEY,
                user_id INT DEFAULT NULL,
                year_birth INT DEFAULT NULL,
                address VARCHAR(255) DEFAULT NULL,
                phone VARCHAR(20) DEFAULT NULL,
                gender VARCHAR(10) DEFAULT NULL,
                CONSTRAINT patients_fk_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
            `CREATE TABLE IF NOT EXISTS doctors (
                id INT AUTO_INCREMENT PRIMARY KEY,
                user_id INT DEFAULT NULL,
                specialty VARCHAR(100) DEFAULT NULL,
                CONSTRAINT doctors_fk_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
            `CREATE TABLE IF NOT EXISTS schedules (
                id INT AUTO_INCREMENT PRIMARY KEY,
                doctor_id INT DEFAULT NULL,
                date DATE DEFAULT NULL,
                time VARCHAR(20) DEFAULT NULL,
                max_patients INT DEFAULT 1,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                CONSTRAINT schedules_fk_doctor FOREIGN KEY (doctor_id) REFERENCES doctors (id) ON DELETE CASCADE
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
            `CREATE TABLE IF NOT EXISTS appointments (
                id INT AUTO_INCREMENT PRIMARY KEY,
                patient_id INT,
                doctor_id INT,
                date_booked DATE,
                time_slot VARCHAR(50),
                symptoms TEXT,
                result TEXT,
                fee DECIMAL(12,2) DEFAULT 0,
                status ENUM('Chờ khám','Đang chờ bác sĩ','Đang khám','Chờ xuất thuốc','Thuốc đã xuất','Hoàn thành','Đã hủy') NOT NULL DEFAULT 'Chờ khám',
                specialty VARCHAR(100) DEFAULT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                CONSTRAINT appointments_fk_patient FOREIGN KEY (patient_id) REFERENCES patients (id) ON DELETE SET NULL,
                CONSTRAINT appointments_fk_doctor FOREIGN KEY (doctor_id) REFERENCES doctors (id) ON DELETE SET NULL
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
            `CREATE TABLE IF NOT EXISTS medicines (
                id INT AUTO_INCREMENT PRIMARY KEY,
                name VARCHAR(255) NOT NULL,
                unit VARCHAR(50) NOT NULL,
                price DECIMAL(12,2) NOT NULL DEFAULT 0,
                stock INT NOT NULL DEFAULT 0,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
            `CREATE TABLE IF NOT EXISTS prescriptions (
                id INT AUTO_INCREMENT PRIMARY KEY,
                appointment_id INT NOT NULL,
                medicine_id INT NOT NULL,
                quantity INT NOT NULL DEFAULT 1,
                price DECIMAL(12,2) NOT NULL DEFAULT 0,
                dosage VARCHAR(255),
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                CONSTRAINT prescriptions_fk_app FOREIGN KEY (appointment_id) REFERENCES appointments (id) ON DELETE CASCADE,
                CONSTRAINT prescriptions_fk_med FOREIGN KEY (medicine_id) REFERENCES medicines (id) ON DELETE CASCADE
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
            `CREATE TABLE IF NOT EXISTS invoices (
                id INT AUTO_INCREMENT PRIMARY KEY,
                appointment_id INT NOT NULL UNIQUE,
                total_amount DECIMAL(12,2) NOT NULL DEFAULT 0,
                status ENUM('Unpaid','Paid') NOT NULL DEFAULT 'Unpaid',
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                CONSTRAINT invoices_fk_app FOREIGN KEY (appointment_id) REFERENCES appointments (id) ON DELETE CASCADE
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`
        ];
        
        db.query("SHOW TABLES LIKE 'appointments'", (showErr, rows) => {
            if (!showErr && rows.length > 0) {
                const alterStatusQuery = `ALTER TABLE appointments \
                    MODIFY status ENUM('Chờ khám','Đang chờ bác sĩ','Đang khám','Chờ xuất thuốc','Thuốc đã xuất','Hoàn thành','Đã hủy') NOT NULL DEFAULT 'Chờ khám'`;
                db.query(alterStatusQuery, (alterErr) => {
                    if (alterErr) console.error('Lỗi khi cập nhật enum appointments.status:', alterErr);
                });
            }
        });

        schemaQueries.forEach(query => {
            db.query(query, (schemaErr) => {
                if (schemaErr) console.error('Lỗi khi tạo schema:', schemaErr);
            });
        });
    }
});

// 2. API ĐĂNG NHẬP
app.post('/api/login', (req, res) => {
    const { username, password } = req.body;
    const sql = `
        SELECT u.*, d.id as doctorId, p.id as patientId 
        FROM users u 
        LEFT JOIN doctors d ON u.id = d.user_id 
        LEFT JOIN patients p ON u.id = p.user_id 
        WHERE u.username = ? AND u.password = ?`;

    db.query(sql, [username, password], (err, results) => {
        if (err) return res.status(500).json({ error: err });
        if (results.length > 0) {
            res.json({ success: true, user: results[0] });
        } else {
            res.status(401).json({ success: false, message: 'Sai tài khoản hoặc mật khẩu' });
        }
    });
});

// 3. API ĐĂNG KÝ (Sign Up)
app.post('/api/register', (req, res) => {
    const { fullName, username, password, phone } = req.body;
    // Mặc định đăng ký là Bệnh nhân
    const sqlUser = "INSERT INTO users (username, password, role, full_name) VALUES (?, ?, 'patient', ?)";
    
    db.query(sqlUser, [username, password, fullName], (err, result) => {
        if (err) return res.json({ success: false, message: "Tên đăng nhập đã tồn tại" });
        
        const userId = result.insertId;
        const sqlPatient = "INSERT INTO patients (user_id, phone) VALUES (?, ?)";
        db.query(sqlPatient, [userId, phone], (err) => {
            if (err) return res.json({ success: false });
            res.json({ success: true, message: "Đăng ký thành công!" });
        });
    });
});

// 4. API LẤY DỮ LIỆU TỔNG HỢP (Cho Admin & Home)
app.get('/api/data', (req, res) => {
    const sqlDoctors = `
        SELECT d.id, u.full_name as name, d.specialty 
        FROM doctors d JOIN users u ON d.user_id = u.id`;
        
    const sqlPatients = `
        SELECT p.id, u.full_name as name, p.year_birth, p.address, p.phone 
        FROM patients p JOIN users u ON p.user_id = u.id`;

    // QUAN TRỌNG: Dùng CONCAT để tạo ra trường 'time_booked' giả cho Frontend hiển thị
    const sqlAppointments = `
        SELECT a.id, a.patient_id, a.doctor_id, a.symptoms, a.status, a.fee, a.result,
               a.date_booked, a.time_slot, a.created_at, a.updated_at,
               CONCAT(DATE_FORMAT(a.date_booked, '%Y-%m-%d'), ' (', a.time_slot, ')') as time_booked,
               u_pat.full_name as patientName, u_doc.full_name as doctorName, d.specialty
        FROM appointments a
        LEFT JOIN patients p ON a.patient_id = p.id
        LEFT JOIN users u_pat ON p.user_id = u_pat.id
        LEFT JOIN doctors d ON a.doctor_id = d.id
        LEFT JOIN users u_doc ON d.user_id = u_doc.id
        ORDER BY a.created_at DESC`;

    const sqlSchedules = `SELECT * FROM schedules`;
    const sqlUsers = `SELECT id, username, role, full_name, email FROM users`;
    const sqlMedicines = `SELECT * FROM medicines ORDER BY name`;
    const sqlInvoices = `
        SELECT inv.id, inv.appointment_id, inv.total_amount, inv.status,
               u_pat.full_name AS patientName, u_doc.full_name AS doctorName
        FROM invoices inv
        LEFT JOIN appointments a ON inv.appointment_id = a.id
        LEFT JOIN patients p ON a.patient_id = p.id
        LEFT JOIN users u_pat ON p.user_id = u_pat.id
        LEFT JOIN doctors doc ON a.doctor_id = doc.id
        LEFT JOIN users u_doc ON doc.user_id = u_doc.id
    `;

    db.query(sqlDoctors, (err, doctors) => {
        if (err) return res.status(500).json(err);
        db.query(sqlPatients, (err, patients) => {
            if (err) return res.status(500).json(err);
            db.query(sqlAppointments, (err, appointments) => {
                if (err) return res.status(500).json(err);
                db.query(sqlSchedules, (err, schedules) => {
                    if (err) return res.status(500).json(err);
                    const doctorsWithSchedule = doctors.map(doc => ({
                        ...doc,
                        schedule: schedules.filter(s => s.doctor_id === doc.id)
                    }));
                    db.query(sqlUsers, (err, users) => {
                        if (err) return res.status(500).json(err);
                        db.query(sqlMedicines, (err, medicines) => {
                            if (err) return res.status(500).json(err);
                            db.query(sqlInvoices, (err, invoices) => {
                                if (err) return res.status(500).json(err);
                                res.json({ doctors: doctorsWithSchedule, patients, appointments, users, medicines, invoices });
                            });
                        });
                    });
                });
            });
        });
    });
});

// 4.1 API QUẢN LÝ USER (ADMIN)
app.get('/api/users', (req, res) => {
    const sql = 'SELECT id, username, role, full_name, email FROM users';
    db.query(sql, (err, users) => {
        if (err) return res.status(500).json({ success: false, error: err });
        res.json({ success: true, users });
    });
});

app.post('/api/users', (req, res) => {
    const { fullName, username, password, role, email, phone, specialty } = req.body;
    const sqlUser = 'INSERT INTO users (username, password, role, full_name, email) VALUES (?, ?, ?, ?, ?)';

    db.query(sqlUser, [username, password, role || 'receptionist', fullName, email || null], (err, result) => {
        if (err) return res.status(500).json({ success: false, message: 'Không thể tạo user', error: err });
        const userId = result.insertId;
        if (role === 'doctor') {
            db.query('INSERT INTO doctors (user_id, specialty) VALUES (?, ?)', [userId, specialty || 'Chung'], (err2) => {
                if (err2) return res.status(500).json({ success: false, message: 'Không thể tạo bác sĩ', error: err2 });
                res.json({ success: true });
            });
        } else if (role === 'patient') {
            db.query('INSERT INTO patients (user_id, phone) VALUES (?, ?)', [userId, phone || null], (err2) => {
                if (err2) return res.status(500).json({ success: false, message: 'Không thể tạo bệnh nhân', error: err2 });
                res.json({ success: true });
            });
        } else {
            res.json({ success: true });
        }
    });
});

app.put('/api/users/:id', (req, res) => {
    const { id } = req.params;
    const { fullName, username, password, role, email } = req.body;
    const sql = 'UPDATE users SET full_name = ?, username = ?, password = ?, role = ?, email = ? WHERE id = ?';
    db.query(sql, [fullName, username, password, role, email, id], (err) => {
        if (err) return res.status(500).json({ success: false, error: err });
        res.json({ success: true });
    });
});

app.delete('/api/users/:id', (req, res) => {
    const { id } = req.params;
    db.query('DELETE FROM doctors WHERE user_id = ?', [id], () => {
        db.query('DELETE FROM patients WHERE user_id = ?', [id], () => {
            db.query('DELETE FROM users WHERE id = ?', [id], (err) => {
                if (err) return res.status(500).json({ success: false, error: err });
                res.json({ success: true });
            });
        });
    });
});

// 4.2 API DANH MỤC THUỐC
app.get('/api/medicines', (req, res) => {
    db.query('SELECT * FROM medicines ORDER BY name', (err, medicines) => {
        if (err) return res.status(500).json({ success: false, error: err });
        res.json({ success: true, medicines });
    });
});

// 4.1B API LẤY DANH SÁCH BÁC SĨ KÈM LỊCH (Dành cho bệnh nhân đặt lịch)
app.get('/api/doctors-with-schedule', (req, res) => {
    const sqlDoctors = `
        SELECT d.id, d.specialty, u.full_name
        FROM doctors d
        JOIN users u ON d.user_id = u.id
        WHERE u.role = 'doctor'
        ORDER BY u.full_name
    `;
    
    db.query(sqlDoctors, (err, doctors) => {
        if (err) {
            console.error('Lỗi lấy danh sách bác sĩ:', err);
            return res.json({ success: false, error: err });
        }

        // Lấy lịch cho từng bác sĩ
        let processedCount = 0;
        doctors.forEach((doctor, index) => {
            const sqlSchedule = `
                SELECT date, time FROM schedules 
                WHERE doctor_id = ? 
                AND date >= CURDATE()
                ORDER BY date, time
            `;
            
            db.query(sqlSchedule, [doctor.id], (err, schedule) => {
                if (!err) {
                    doctors[index].schedule = schedule || [];
                }
                
                processedCount++;
                if (processedCount === doctors.length) {
                    res.json({ success: true, doctors });
                }
            });
        });

        // Nếu không có bác sĩ nào
        if (doctors.length === 0) {
            res.json({ success: true, doctors: [] });
        }
    });
});

app.post('/api/medicines', (req, res) => {
    const { name, unit, price, stock } = req.body;
    db.query('INSERT INTO medicines (name, unit, price, stock) VALUES (?, ?, ?, ?)', [name, unit, price, stock], (err) => {
        if (err) return res.status(500).json({ success: false, error: err });
        res.json({ success: true });
    });
});

app.put('/api/medicines/:id', (req, res) => {
    const { id } = req.params;
    const { name, unit, price, stock } = req.body;
    db.query('UPDATE medicines SET name = ?, unit = ?, price = ?, stock = ? WHERE id = ?', [name, unit, price, stock, id], (err) => {
        if (err) return res.status(500).json({ success: false, error: err });
        res.json({ success: true });
    });
});

app.delete('/api/medicines/:id', (req, res) => {
    const { id } = req.params;
    db.query('DELETE FROM medicines WHERE id = ?', [id], (err) => {
        if (err) return res.status(500).json({ success: false, error: err });
        res.json({ success: true });
    });
});

// 4.3 API ĐƠN THUỐC / KHO DƯỢC
app.post('/api/appointments/:id/prescription', (req, res) => {
    const { id } = req.params;
    const { result, fee, status, tests, prescription } = req.body;
    const appointmentStatus = prescription && prescription.length > 0 ? 'Chờ xuất thuốc' : (status || 'Hoàn thành');

    const updateAppointmentSql = 'UPDATE appointments SET result = ?, fee = ?, status = ? WHERE id = ?';
    db.query(updateAppointmentSql, [result || '', fee || 0, appointmentStatus, id], (err) => {
        if (err) return res.status(500).json({ success: false, error: err });

        db.query('DELETE FROM prescriptions WHERE appointment_id = ?', [id], (err) => {
            if (err) return res.status(500).json({ success: false, error: err });

            if (!prescription || prescription.length === 0) {
                const sqlInvoice = 'INSERT INTO invoices (appointment_id, total_amount, status) VALUES (?, ?, ?) ON DUPLICATE KEY UPDATE total_amount = VALUES(total_amount)';
                db.query(sqlInvoice, [id, fee || 0, 'Unpaid'], () => {
                    return res.json({ success: true });
                });
                return;
            }

            const medicineIds = prescription.map(item => item.medicineId);
            db.query(`SELECT id, price FROM medicines WHERE id IN (${medicineIds.join(',')})`, (err, meds) => {
                if (err) return res.status(500).json({ success: false, error: err });
                
                const priceMap = meds.reduce((map, m) => ({ ...map, [m.id]: parseFloat(m.price) || 0 }), {});
                
                // Chuẩn bị dữ liệu insert gồm cả giá (price)
                const values = prescription.map(item => [
                    id, 
                    item.medicineId, 
                    item.quantity, 
                    priceMap[item.medicineId] || 0, // Lưu giá tại thời điểm kê đơn
                    item.dosage || ''
                ]);

                db.query('INSERT INTO prescriptions (appointment_id, medicine_id, quantity, price, dosage) VALUES ?', [values], (err) => {
                    if (err) return res.status(500).json({ success: false, error: err });

                    const prescriptionTotal = prescription.reduce((sum, item) => sum + (priceMap[item.medicineId] || 0) * (item.quantity || 0), 0);
                    const invoiceTotal = (parseFloat(fee) || 0) + prescriptionTotal;
                    
                    const sqlInvoice = 'INSERT INTO invoices (appointment_id, total_amount, status) VALUES (?, ?, ?) ON DUPLICATE KEY UPDATE total_amount = VALUES(total_amount)';
                    db.query(sqlInvoice, [id, invoiceTotal, 'Unpaid'], (err) => {
                        if (err) return res.status(500).json({ success: false, error: err });
                        res.json({ success: true, totalAmount: invoiceTotal });
                    });
                });
            });
        });
    });
});

app.get('/api/pharmacy/orders', (req, res) => {
    const sql = `
        SELECT a.id AS appointmentId, a.patient_id, a.doctor_id,
               CONCAT(DATE_FORMAT(a.date_booked, '%Y-%m-%d'), ' (', a.time_slot, ')') AS time_booked,
               a.status AS appointmentStatus,
               u_pat.full_name AS patientName, u_doc.full_name AS doctorName, d.specialty,
               pr.id AS prescriptionId, pr.medicine_id, pr.quantity, pr.dosage,
               m.name AS medicineName, m.unit, m.price, m.stock,
               inv.status AS invoiceStatus
        FROM prescriptions pr
        JOIN appointments a ON pr.appointment_id = a.id
        JOIN medicines m ON pr.medicine_id = m.id
        LEFT JOIN patients p ON a.patient_id = p.id
        LEFT JOIN users u_pat ON p.user_id = u_pat.id
        LEFT JOIN doctors doc ON a.doctor_id = doc.id
        LEFT JOIN users u_doc ON doc.user_id = u_doc.id
        LEFT JOIN doctors d ON doc.user_id = d.user_id
        LEFT JOIN invoices inv ON a.id = inv.appointment_id
        WHERE a.status = 'Chờ xuất thuốc'
        ORDER BY a.created_at DESC
    `;

    db.query(sql, (err, rows) => {
        if (err) return res.status(500).json({ success: false, error: err });
        const grouped = rows.reduce((acc, row) => {
            if (!acc[row.appointmentId]) {
                acc[row.appointmentId] = {
                    appointmentId: row.appointmentId,
                    patientName: row.patientName,
                    doctorName: row.doctorName,
                    specialty: row.specialty,
                    time_booked: row.time_booked,
                    status: row.appointmentStatus,
                    invoiceStatus: row.invoiceStatus || 'N/A',
                    items: []
                };
            }
            acc[row.appointmentId].items.push({
                prescriptionId: row.prescriptionId,
                medicineId: row.medicine_id,
                medicineName: row.medicineName,
                unit: row.unit,
                price: row.price,
                stock: row.stock,
                quantity: row.quantity,
                dosage: row.dosage
            });
            return acc;
        }, {});
        res.json({ success: true, orders: Object.values(grouped) });
    });
});

app.post('/api/pharmacy/dispense/:appointmentId', (req, res) => {
    const { appointmentId } = req.params;
    db.query('SELECT p.medicine_id, p.quantity, m.stock FROM prescriptions p JOIN medicines m ON p.medicine_id = m.id WHERE p.appointment_id = ?', [appointmentId], (err, rows) => {
        if (err) return res.status(500).json({ success: false, error: err });
        if (!rows.length) return res.status(404).json({ success: false, message: 'Không tìm thấy đơn thuốc' });

        const shortage = rows.find(item => item.stock < item.quantity);
        if (shortage) {
            return res.status(400).json({ success: false, message: `Thuốc ${shortage.medicine_id} không đủ tồn kho` });
        }

        const updateStock = (index) => {
            if (index >= rows.length) {
                finishDispense();
                return;
            }
            const item = rows[index];
            db.query('UPDATE medicines SET stock = ? WHERE id = ?', [item.stock - item.quantity, item.medicine_id], (updateErr) => {
                if (updateErr) return res.status(500).json({ success: false, error: updateErr });
                updateStock(index + 1);
            });
        };

        updateStock(0);

        function finishDispense() {
            db.query('UPDATE appointments SET status = ? WHERE id = ?', ['Thuốc đã xuất', appointmentId], (err2) => {
                if (err2) return res.status(500).json({ success: false, error: err2 });
                res.json({ success: true, message: 'Xuất thuốc thành công' });
            });
        }
    });
});

app.get('/api/invoices', (req, res) => {
    const sql = `
        SELECT inv.id, inv.total_amount, inv.status, inv.created_at, inv.appointment_id,
               a.patient_id, a.doctor_id,
               CONCAT(DATE_FORMAT(a.date_booked, '%Y-%m-%d'), ' (', a.time_slot, ')') AS time_booked,
               a.status AS appointmentStatus,
               u_pat.full_name AS patientName, u_doc.full_name AS doctorName
        FROM invoices inv
        JOIN appointments a ON inv.appointment_id = a.id
        LEFT JOIN patients p ON a.patient_id = p.id
        LEFT JOIN users u_pat ON p.user_id = u_pat.id
        LEFT JOIN doctors doc ON a.doctor_id = doc.id
        LEFT JOIN users u_doc ON doc.user_id = u_doc.id
        ORDER BY inv.created_at DESC
    `;
    db.query(sql, (err, invoices) => {
        if (err) return res.status(500).json({ success: false, error: err });
        res.json({ success: true, invoices });
    });
});

app.put('/api/invoices/:id/pay', (req, res) => {
    const { id } = req.params;
    db.query('UPDATE invoices SET status = ? WHERE id = ?', ['Paid', id], (err) => {
        if (err) return res.status(500).json({ success: false, error: err });
        res.json({ success: true });
    });
});

// 5. API ĐẶT LỊCH 
app.post('/api/appointments', (req, res) => {
    const { patientId, patient_id, doctor_id, time_booked, symptoms, specialty, status } = req.body;
    
    // Đồng nhất patient_id
    const finalPatientId = patientId || patient_id;

    // 1. Xử lý dữ liệu đầu vào: Tách "YYYY-MM-DD (HH:mm-HH:mm)" thành date và time
    let date_booked = '';
    let time_slot = '';

    if (time_booked && time_booked.includes('(')) {
        const parts = time_booked.split(' (');
        date_booked = parts[0];
        time_slot = parts[1].replace(')', '');
    } else if (req.body.date_booked && req.body.time_slot) {
        date_booked = req.body.date_booked;
        time_slot = req.body.time_slot;
    } else {
        return res.json({ success: false, message: "Định dạng ngày giờ không hợp lệ!" });
    }

    // 2. Nếu chưa chọn bác sĩ -> Lưu lịch chờ admin xếp (doctor_id = NULL)
    if (!doctor_id) {
        const sql = `INSERT INTO appointments (patient_id, doctor_id, date_booked, time_slot, symptoms, specialty, status) 
                     VALUES (?, NULL, ?, ?, ?, ?, ?)`;
        db.query(sql, [finalPatientId, date_booked, time_slot, symptoms, specialty || null, status || 'Chờ khám'], (err, result) => {
            if (err) {
                console.error('Lỗi lưu:', err);
                return res.json({ success: false, message: "Lỗi server: " + err.message });
            }
            res.json({ success: true, message: "Đặt lịch thành công! Admin sẽ xếp bác sĩ cho bạn.", appointmentId: result.insertId });
        });
        return;
    }

    // 3. Nếu ĐÃ chọn bác sĩ - Kiểm tra trùng lịch trong Database 
    const sqlCheck = `
        SELECT * FROM appointments 
        WHERE doctor_id = ? 
        AND date_booked = ? 
        AND time_slot = ? 
        AND status != 'Đã hủy'
    `;

    db.query(sqlCheck, [doctor_id, date_booked, time_slot], (err, results) => {
        if (err) {
            console.error('Lỗi kiểm tra trùng:', err);
            return res.json({ success: false, message: "Lỗi kiểm tra lịch!" });
        }

        if (results.length > 0) {
            return res.json({ success: false, message: "Giờ khám này đã có người đặt, vui lòng chọn giờ khác!" });
        }

        // 4. Nếu không trùng - Lưu vào Database 
        const sqlInsert = `
            INSERT INTO appointments (patient_id, doctor_id, date_booked, time_slot, symptoms, specialty, status) 
            VALUES (?, ?, ?, ?, ?, ?, ?)
        `;

        db.query(sqlInsert, [finalPatientId, doctor_id, date_booked, time_slot, symptoms, specialty || null, status || 'Chờ khám'], (err, result) => {
            if (err) {
                console.error('Lỗi insert:', err);
                return res.json({ success: false, message: "Lỗi lưu lịch hẹn." });
            }
            res.json({ success: true, message: "Đặt lịch thành công!", appointmentId: result.insertId });
        });
    });
});

// 6. API CẬP NHẬT TRẠNG THÁI/KẾT QUẢ (Bác sĩ/Admin)
app.put('/api/appointments/:id', (req, res) => {
    const { id } = req.params;
    const { status, result, fee } = req.body;
    const sql = "UPDATE appointments SET status = ?, result = ?, fee = ? WHERE id = ?";
    db.query(sql, [status, result, fee, id], (err) => {
        if (err) return res.json({ success: false });
        res.json({ success: true });
    });
});

// 6B. API ĐẶT LỊCH HẸN (từ bệnh nhân - Dùng chung logic với /api/appointments)
app.post('/api/book-appointment', (req, res) => {
    // Chuyển hướng sang endpoint /api/appointments để xử lý chung
    req.url = '/api/appointments';
    return app._router.handle(req, res);
});

// 7. API THÊM BÁC SĨ (Admin)
app.post('/api/doctors', (req, res) => {
    const { name, username, password, specialty } = req.body;
    const sqlUser = "INSERT INTO users (username, password, role, full_name) VALUES (?, ?, 'doctor', ?)";
    
    db.query(sqlUser, [username, password, name], (err, result) => {
        if (err) return res.json({ success: false, message: "Lỗi tạo user" });
        const userId = result.insertId;
        const sqlDoc = "INSERT INTO doctors (user_id, specialty) VALUES (?, ?)";
        db.query(sqlDoc, [userId, specialty], () => {
            res.json({ success: true });
        });
    });
});

// API THÊM BỆNH NHÂN MỚI (Dành cho Admin)
app.post('/api/patients', (req, res) => {
    // Lấy dữ liệu từ Admin gửi lên
    const { name, year, address, phone, gender } = req.body;

    // 1. Tạo User trước (để có thể đăng nhập)
    // Tự sinh username/password ngẫu nhiên cho bệnh nhân
    const username = "bn_" + phone; 
    const password = "123"; 

    const sqlUser = "INSERT INTO users (username, password, role, full_name) VALUES (?, ?, 'patient', ?)";
    
    db.query(sqlUser, [username, password, name], (err, result) => {
        if (err) {
            console.error(err);
            return res.json({ success: false, message: "Lỗi tạo User (SĐT có thể đã tồn tại)" });
        }
        
        const userId = result.insertId;

        // 2. Tạo thông tin Bệnh nhân liên kết với User vừa tạo
        const sqlPatient = "INSERT INTO patients (user_id, year_birth, address, phone, gender) VALUES (?, ?, ?, ?, ?)";
        
        db.query(sqlPatient, [userId, year, address, phone, gender], (err) => {
            if (err) return res.json({ success: false, message: "Lỗi thêm Patient" });
            res.json({ success: true, message: "Thêm thành công!" });
        });
    });
});

// API CẬP NHẬT BỆNH NHÂN (Sửa)
app.put('/api/patients/:id', (req, res) => {
    const { id } = req.params;
    const { name, year, address, phone, gender } = req.body;
    
    // Cập nhật bảng users
    const sqlUpdateUser = "UPDATE users SET full_name = ? WHERE id IN (SELECT user_id FROM patients WHERE id = ?)";
    
    db.query(sqlUpdateUser, [name, id], (err) => {
        if (err) {
            console.error(err);
            return res.json({ success: false, message: "Lỗi cập nhật thông tin người dùng" });
        }
        
        // Cập nhật bảng patients
        const sqlUpdatePatient = "UPDATE patients SET year_birth = ?, address = ?, phone = ?, gender = ? WHERE id = ?";
        
        db.query(sqlUpdatePatient, [year, address, phone, gender, id], (err) => {
            if (err) {
                console.error(err);
                return res.json({ success: false, message: "Lỗi cập nhật thông tin bệnh nhân" });
            }
            res.json({ success: true, message: "Cập nhật thành công!" });
        });
    });
});

// API XÓA BỆNH NHÂN
app.delete('/api/patients/:id', (req, res) => {
    const { id } = req.params;
    
    // Lấy user_id của bệnh nhân
    const sqlGetUserId = "SELECT user_id FROM patients WHERE id = ?";
    
    db.query(sqlGetUserId, [id], (err, results) => {
        if (err || results.length === 0) {
            console.error(err);
            return res.json({ success: false, message: "Bệnh nhân không tồn tại" });
        }
        
        const userId = results[0].user_id;
        
        // Xóa từ bảng patients trước
        const sqlDeletePatient = "DELETE FROM patients WHERE id = ?";
        
        db.query(sqlDeletePatient, [id], (err) => {
            if (err) {
                console.error(err);
                return res.json({ success: false, message: "Lỗi xóa bệnh nhân" });
            }
            
            // Sau đó xóa từ bảng users
            const sqlDeleteUser = "DELETE FROM users WHERE id = ?";
            
            db.query(sqlDeleteUser, [userId], (err) => {
                if (err) {
                    console.error(err);
                    return res.json({ success: false, message: "Lỗi xóa tài khoản người dùng" });
                }
                res.json({ success: true, message: "Xóa thành công!" });
            });
        });
    });
});

// 8. API ĐĂNG KÝ LỊCH (Bác sĩ) - BỎ SHIFT, KỂM TRA TRÙNG LỊCH
// server/server.js

// Lấy lịch của bác sĩ
app.get('/api/doctors/:id/schedule', (req, res) => {
    const { id } = req.params;
    db.query("SELECT * FROM schedules WHERE doctor_id = ? ORDER BY date, time", [id], (err, results) => {
        if (err) return res.status(500).json({ success: false, error: err });
        res.json({ success: true, schedule: results });
    });
});

// --- API BÁC SĨ ĐĂNG KÝ LỊCH (Có trả về lịch mới nhất) ---
app.post('/api/doctors/:id/schedule', (req, res) => {
    const { id } = req.params;
    const { date, times } = req.body; // times = ["07:00", "07:30", ...]

    // Bước 1: Xóa lịch cũ của ngày đó
    db.query("DELETE FROM schedules WHERE doctor_id = ? AND date = ?", [id, date], (err) => {
        if (err) return res.json({ success: false, message: "Lỗi xóa lịch cũ" });

        // Bước 2: Hàm helper để lấy lại toàn bộ lịch và trả về client
        const returnUpdatedSchedule = () => {
            db.query("SELECT * FROM schedules WHERE doctor_id = ? ORDER BY date, time", [id], (err, results) => {
                if (err) return res.json({ success: false, message: "Lỗi lấy lịch mới" });
                res.json({ success: true, schedule: results }); // Trả về danh sách lịch mới
            });
        };

        // Bước 3: Thêm các khung giờ mới (nếu có)
        if (times && times.length > 0) {
            const values = times.map(t => [id, date, t]);
            db.query("INSERT INTO schedules (doctor_id, date, time) VALUES ?", [values], (err) => {
                if (err) return res.json({ success: false, message: "Lỗi lưu lịch mới" });
                returnUpdatedSchedule(); // Lưu xong -> Trả về lịch mới ngay
            });
        } else {
            returnUpdatedSchedule(); // Trường hợp xóa hết lịch ngày đó
        }
    });
});

// 9. API LẤY DANH SÁCH BỆNH NHÂN CẦN KHÁM CỦA BÁC SĨ
app.get('/api/doctors/:id/appointments', (req, res) => {
    const { id } = req.params;
    const sql = `
        SELECT a.*, 
               CONCAT(DATE_FORMAT(a.date_booked, '%Y-%m-%d'), ' (', a.time_slot, ')') as time_booked,
               u_pat.full_name as patientName, u_doc.full_name as doctorName, a.specialty, a.doctor_id as assignedDoctor
        FROM appointments a
        LEFT JOIN patients p ON a.patient_id = p.id
        LEFT JOIN users u_pat ON p.user_id = u_pat.id
        LEFT JOIN doctors d ON a.doctor_id = d.id
        LEFT JOIN users u_doc ON d.user_id = u_doc.id
        WHERE a.doctor_id = ?
        ORDER BY a.created_at DESC`;
    
    db.query(sql, [id], (err, results) => {
        if (err) return res.status(500).json({ error: err });
        res.json({ appointments: results });
    });
});

// --- API ĐĂNG NHẬP BẰNG GOOGLE ---
app.post('/api/google-login', (req, res) => {
    const { email, name, googleId } = req.body;

    // 1. Kiểm tra xem email này đã có trong hệ thống chưa
    const sqlCheck = "SELECT * FROM users WHERE email = ?";
    db.query(sqlCheck, [email], (err, results) => {
        if (err) return res.status(500).json({ success: false, error: err });

        if (results.length > 0) {
            // A. Đã có tài khoản -> Trả về thông tin user đó luôn
            const user = results[0];
            res.json({ success: true, user });
        } else {
            // B. Chưa có   
            // Mật khẩu để tạm là chuỗi ngẫu nhiên hoặc googleId
            const sqlInsert = "INSERT INTO users (username, password, role, full_name, email, google_id) VALUES (?, ?, 'patient', ?, ?, ?)";
            // Username 
            const username = email.split('@')[0]; 
            
            db.query(sqlInsert, [username, googleId, name, email, googleId], (err, result) => {
                if (err) return res.status(500).json({ success: false, message: "Lỗi tạo user Google" });
                
                const newUserId = result.insertId;
                // Tạo thêm thông tin bảng patients
                const sqlPat = "INSERT INTO patients (user_id) VALUES (?)";
                db.query(sqlPat, [newUserId], (errPat, resultPat) => {
                    const patientId = resultPat?.insertId;
                    // Trả về user mới tạo
                    res.json({ 
                        success: true, 
                        user: { 
                            id: newUserId, 
                            patientId: patientId, 
                            username, 
                            role: 'patient', 
                            full_name: name, 
                            email 
                        } 
                    });
                });
            });
        }
    });
});


// API LẤY CHI TIẾT APPOINTMENT + PRESCRIPTIONS + INVOICE
app.get('/api/appointments/:id', (req, res) => {
    const { id } = req.params;
    
    const sql = `
        SELECT a.id, a.patient_id, a.doctor_id, a.date_booked, a.time_slot, 
               a.symptoms, a.result, a.fee, a.status, a.created_at, a.updated_at,
               CONCAT(DATE_FORMAT(a.date_booked, '%Y-%m-%d'), ' (', a.time_slot, ')') as time_booked,
               u_pat.full_name AS patientName, u_doc.full_name AS doctorName, d.specialty,
               inv.id AS invoiceId, inv.total_amount, inv.status AS invoiceStatus
        FROM appointments a
        LEFT JOIN patients p ON a.patient_id = p.id
        LEFT JOIN users u_pat ON p.user_id = u_pat.id
        LEFT JOIN doctors doc ON a.doctor_id = doc.id
        LEFT JOIN users u_doc ON doc.user_id = u_doc.id
        LEFT JOIN doctors d ON doc.user_id = d.user_id
        LEFT JOIN invoices inv ON a.id = inv.appointment_id
        WHERE a.id = ?
    `;
    
    db.query(sql, [id], (err, results) => {
        if (err) return res.json({ success: false, error: err });
        if (results.length === 0) return res.json({ success: false, message: "Không tìm thấy appointment" });
        
        const appointment = results[0];
        
        // Lấy prescriptions của appointment
        const sqlPrescriptions = `
            SELECT pr.id, pr.medicine_id, pr.quantity, pr.price, pr.dosage,
                   m.name AS medicineName, m.unit
            FROM prescriptions pr
            JOIN medicines m ON pr.medicine_id = m.id
            WHERE pr.appointment_id = ?
        `;
        
        db.query(sqlPrescriptions, [id], (err, prescriptions) => {
            if (err) return res.json({ success: false, error: err });
            
            res.json({ 
                success: true, 
                appointment: {
                    ...appointment,
                    prescriptions: prescriptions || []
                }
            });
        });
    });
});


app.listen(PORT, () => {
    console.log(`Server chạy tại http://localhost:${PORT}`);
});