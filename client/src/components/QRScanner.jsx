import React, { useEffect, useRef, useState } from 'react';
import { Html5QrcodeScanner } from 'html5-qrcode';
import { FaQrcode, FaTimes, FaCamera } from 'react-icons/fa';

const QRScanner = ({ onScanSuccess, onClose, visible }) => {
  const scannerRef = useRef(null);
  const [scanning, setScanning] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!visible) return;

    const scanner = new Html5QrcodeScanner(
      'qr-reader',
      {
        fps: 10,
        qrbox: { width: 250, height: 250 },
        disableFlip: false,
      },
      false
    );

    const handleDecodedText = (decodedText) => {
      try {
        const data = JSON.parse(decodedText);
        if (data.patient_id || data.appointment_id) {
          setScanning(false);
          scanner.clear();
          onScanSuccess(data);
          return;
        }
      } catch (e) {
        // Không phải JSON, tiếp tục xử lý như số đơn giản
      }

      const patientId = parseInt(decodedText);
      if (!isNaN(patientId)) {
        setScanning(false);
        scanner.clear();
        onScanSuccess({ patient_id: patientId });
      }
    };

    const onScanError = (err) => {
      console.warn('QR Scan Error:', err);
    };

    scanner.render(handleDecodedText, onScanError);
    setScanning(true);
    scannerRef.current = scanner;

    return () => {
      if (scannerRef.current) {
        scannerRef.current.clear();
      }
    };
  }, [visible, onScanSuccess]);

  if (!visible) return null;

  return (
    <div
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: 'rgba(0, 0, 0, 0.8)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 9999,
      }}
    >
      <div
        style={{
          backgroundColor: 'white',
          borderRadius: '16px',
          padding: '32px',
          maxWidth: '600px',
          width: '90%',
          boxShadow: '0 20px 60px rgba(0, 0, 0, 0.3)',
          position: 'relative',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '20px' }}>
          <h2 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: '12px', color: '#1565C0' }}>
            <FaQrcode /> Quét Mã QR Bệnh Nhân
          </h2>
          <button
            onClick={onClose}
            style={{
              background: 'none',
              border: 'none',
              fontSize: '24px',
              cursor: 'pointer',
              color: '#999',
              padding: '0',
            }}
          >
            <FaTimes />
          </button>
        </div>

        {error && (
          <div style={{ backgroundColor: '#fee', color: '#c00', padding: '12px', borderRadius: '8px', marginBottom: '16px' }}>
            ❌ {error}
          </div>
        )}

        <div
          id="qr-reader"
          style={{
            width: '100%',
            borderRadius: '12px',
            overflow: 'hidden',
            marginBottom: '16px',
            backgroundColor: '#f0f0f0',
          }}
        />

        <div style={{ textAlign: 'center', color: '#666', fontSize: '0.9rem' }}>
          <p style={{ margin: '12px 0 0 0' }}>
            <FaCamera style={{ marginRight: '8px' }} />
            Hướng camera về mã QR của bệnh nhân để quét
          </p>
        </div>
      </div>
    </div>
  );
};

export default QRScanner;
