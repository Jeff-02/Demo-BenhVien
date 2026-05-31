const mysql = require('mysql2');

const db = mysql.createConnection({
    host: 'localhost',
    user: 'root',      
    password: 'Jeff1911!',      
    database: 'hospital_db'
});


db.connect(async (err) => {
    if (err) {
        console.error('Lỗi kết nối MySQL:', err);
        process.exit(1);
    }
    console.log('✅ Đã kết nối MySQL thành công! Đang chèn dữ liệu ảo...');

    try {
        // 1. Xóa dữ liệu cũ (trừ admin nếu có)
        await db.promise().query('SET FOREIGN_KEY_CHECKS = 0');
        await db.promise().query('TRUNCATE TABLE invoices');
        await db.promise().query('TRUNCATE TABLE prescriptions');
        await db.promise().query('TRUNCATE TABLE appointments');
        await db.promise().query('TRUNCATE TABLE schedules');
        await db.promise().query('TRUNCATE TABLE medicines');
        await db.promise().query('TRUNCATE TABLE patients');
        await db.promise().query('TRUNCATE TABLE doctors');
        await db.promise().query('DELETE FROM users WHERE username != "admin"');
        await db.promise().query('SET FOREIGN_KEY_CHECKS = 1');

        // 2. Thêm thuốc mẫu
        const medicines = [
            ['Paracetamol 500mg', 'viên', 2000, 500],
            ['Amoxicillin 500mg', 'viên', 5000, 200],
            ['Vitamin C Sủi', 'lọ', 50000, 50],
            ['Panadol Extra', 'vỉ', 15000, 100],
            ['Thuốc ho Bảo Thanh', 'chai', 35000, 30],
            ['Decolgen ND', 'vỉ', 12000, 80],
            ['Gaviscon', 'gói', 18000, 150],
            ['Strepsils', 'vỉ', 25000, 200]
        ];
        await db.promise().query('INSERT INTO medicines (name, unit, price, stock) VALUES ?', [medicines]);

        // 3. Thêm Users: 4 Bác sĩ chuyên gia (Trường, Bách, Hải Anh, Đại)
        const doctorsList = [
            ['bs_truong', '123', 'doctor', 'BS. Nguyễn Đức Trường', 'Nội Tổng Hợp'],
            ['bs_bach', '123', 'doctor', 'BS. Lê Xuân Bách', 'Kho Dược'],
            ['bs_haianh', '123', 'doctor', 'BS. Lưu Hải Anh', 'Kế Toán / Thanh Toán'],
            ['bs_dai', '123', 'doctor', 'BS. Lê Đức Đại', 'Lễ Tân / Điều Phối']
        ];
        
        for (const doc of doctorsList) {
            const [res] = await db.promise().query('INSERT INTO users (username, password, role, full_name) VALUES (?, ?, ?, ?)', [doc[0], doc[1], doc[2], doc[3]]);
            await db.promise().query('INSERT INTO doctors (user_id, specialty) VALUES (?, ?)', [res.insertId, doc[4]]);
        }

        // 3.5. Thêm Users: Nhân viên hỗ trợ (Lễ tân, Kế toán, Dược sĩ)
        const staffList = [
            ['kt_nguyenvana', '123', 'accountant', 'NV. Nguyễn Văn A'],
            ['lt_tranthib', '123', 'receptionist', 'NV. Trần Thị B'],
            ['ds_levanc', '123', 'pharmacist', 'NV. Lê Văn C']
        ];
        
        for (const staff of staffList) {
            await db.promise().query('INSERT INTO users (username, password, role, full_name) VALUES (?, ?, ?, ?)', staff);
        }

        // 4. Thêm Bệnh nhân ảo
        const patients = [
            ['bn_phamd', '123', 'patient', 'Phạm Văn D', '0934567890', 1982, 'Nam'],
            ['bn_hoange', '123', 'patient', 'Hoàng Thị E', '0956789012', 2000, 'Nữ'],
            ['bn_lethif', '123', 'patient', 'Lê Thị F', '0911223344', 1992, 'Nữ'],
            ['bn_trang', '123', 'patient', 'Trần Văn G', '0988776655', 1985, 'Nam']
        ];

        const patientIds = [];
        for (const p of patients) {
            const [res] = await db.promise().query('INSERT INTO users (username, password, role, full_name) VALUES (?, ?, "patient", ?)', [p[0], p[1], p[3]]);
            const userId = res.insertId;
            const [pRes] = await db.promise().query('INSERT INTO patients (user_id, phone, year_birth, gender) VALUES (?, ?, ?, ?)', [userId, p[4], p[5], p[6]]);
            patientIds.push(pRes.insertId);
        }

        // 5. Thêm Lịch hẹn & Hóa đơn cho 7 ngày gần nhất để vẽ biểu đồ
        const now = new Date();
        const doctorRes = await db.promise().query('SELECT id FROM doctors');
        const doctorIds = doctorRes[0].map(d => d.id);

        for (let i = 6; i >= 0; i--) {
            const targetDate = new Date(now);
            targetDate.setDate(now.getDate() - i);
            const dateStr = targetDate.toISOString().slice(0, 10);

            // Mỗi ngày tạo 3-5 lịch hẹn hoàn thành
            const numAppts = Math.floor(Math.random() * 3) + 3;
            for (let j = 0; j < numAppts; j++) {
                const pId = patientIds[Math.floor(Math.random() * patientIds.length)];
                const dId = doctorIds[Math.floor(Math.random() * doctorIds.length)];
                const fee = Math.floor(Math.random() * 200000) + 150000; // 150k - 350k
                
                const [aRes] = await db.promise().query(
                    'INSERT INTO appointments (patient_id, doctor_id, date_booked, time_slot, symptoms, result, fee, status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
                    [pId, dId, dateStr, '08:00-09:00', 'Đau đầu, mệt mỏi', 'Viêm họng', fee, 'Hoàn thành', targetDate]
                );

                // Tạo hóa đơn tương ứng
                await db.promise().query(
                    'INSERT INTO invoices (appointment_id, total_amount, status, created_at) VALUES (?, ?, ?, ?)',
                    [aRes.insertId, fee, 'Paid', targetDate]
                );
            }
        }

        console.log('✅ Đã chèn dữ liệu ảo thành công!');
        process.exit(0);
    } catch (err) {
        console.error('❌ Lỗi khi chèn dữ liệu:', err);
        process.exit(1);
    }
});