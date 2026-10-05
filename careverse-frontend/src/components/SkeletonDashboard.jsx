export default function SkeletonDashboard({ role = 'patient' }) {
  return (
    <div className={`skeleton-dashboard skeleton-${role}`} aria-busy="true" aria-label="Loading health twin data">
      {role === 'patient' && (
        <div className="skeleton-patient-view">
          <div className="skeleton-card skeleton-patient-status">
            <div className="skeleton-pulse skeleton-badge" style={{ width: '140px', height: '24px' }} />
            <div className="skeleton-pulse skeleton-title" style={{ width: '70%', height: '36px', marginTop: '16px' }} />
            <div className="skeleton-pulse skeleton-text" style={{ width: '90%', height: '18px', marginTop: '12px' }} />
            <div className="skeleton-pulse skeleton-text" style={{ width: '60%', height: '18px', marginTop: '8px' }} />
          </div>
          <div className="skeleton-patient-row">
            <div className="skeleton-card skeleton-stat-box">
              <div className="skeleton-pulse" style={{ width: '80px', height: '14px' }} />
              <div className="skeleton-pulse" style={{ width: '120px', height: '28px', marginTop: '12px' }} />
            </div>
            <div className="skeleton-card skeleton-stat-box">
              <div className="skeleton-pulse" style={{ width: '100px', height: '14px' }} />
              <div className="skeleton-pulse" style={{ width: '60px', height: '28px', marginTop: '12px' }} />
            </div>
          </div>
          <div className="skeleton-card" style={{ padding: '20px', marginTop: '8px' }}>
            <div className="skeleton-pulse" style={{ width: '120px', height: '14px' }} />
            <div style={{ display: 'flex', gap: '10px', marginTop: '12px' }}>
              <div className="skeleton-pulse" style={{ width: '110px', height: '38px', borderRadius: '10px' }} />
              <div className="skeleton-pulse" style={{ width: '110px', height: '38px', borderRadius: '10px' }} />
              <div className="skeleton-pulse" style={{ width: '160px', height: '38px', borderRadius: '10px' }} />
            </div>
          </div>
        </div>
      )}

      {role === 'doctor' && (
        <div className="skeleton-doctor-view">
          <div className="skeleton-doctor-header">
            {[1, 2, 3].map((i) => (
              <div key={i} className="skeleton-card skeleton-stat-box">
                <div className="skeleton-pulse" style={{ width: '70px', height: '12px' }} />
                <div className="skeleton-pulse" style={{ width: '90px', height: '26px', marginTop: '10px' }} />
              </div>
            ))}
          </div>
          <div className="skeleton-card skeleton-chart-box">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <div className="skeleton-pulse" style={{ width: '220px', height: '14px' }} />
              <div className="skeleton-pulse" style={{ width: '100px', height: '18px', borderRadius: '999px' }} />
            </div>
            <div className="skeleton-pulse skeleton-chart-canvas" />
          </div>
          <div className="skeleton-doctor-grid">
            <div className="skeleton-card" style={{ padding: '18px' }}>
              <div className="skeleton-pulse" style={{ width: '110px', height: '14px', marginBottom: '16px' }} />
              {[1, 2, 3].map((i) => (
                <div key={i} className="skeleton-pulse" style={{ height: '32px', marginBottom: '10px', borderRadius: '6px' }} />
              ))}
            </div>
            <div className="skeleton-card" style={{ padding: '18px' }}>
              <div className="skeleton-pulse" style={{ width: '140px', height: '14px', marginBottom: '16px' }} />
              {[1, 2, 3].map((i) => (
                <div key={i} className="skeleton-pulse" style={{ height: '32px', marginBottom: '10px', borderRadius: '6px' }} />
              ))}
            </div>
          </div>
        </div>
      )}

      {role === 'caregiver' && (
        <div className="skeleton-caregiver-view">
          <div className="skeleton-card" style={{ padding: '20px' }}>
            <div className="skeleton-pulse" style={{ width: '140px', height: '14px', marginBottom: '20px' }} />
            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div className="skeleton-pulse" style={{ height: '56px', borderRadius: '12px' }} />
              <div className="skeleton-pulse" style={{ height: '56px', borderRadius: '12px' }} />
            </div>
          </div>
          <div className="skeleton-card" style={{ padding: '20px' }}>
            <div className="skeleton-pulse" style={{ width: '130px', height: '14px', marginBottom: '16px' }} />
            <div className="skeleton-pulse" style={{ height: '70px', borderRadius: '12px' }} />
          </div>
        </div>
      )}
    </div>
  )
}
