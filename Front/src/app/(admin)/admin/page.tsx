import StatsCards from './components/StatsCards';
import RecentOrders from './components/RecentOrders';
import QuickActions from './components/QuickActions';

export default function AdminPage() {
  return (
    <>
      <div className="admin-header">
        <h1 className="admin-header-title">Dashboard</h1>
        <div className="admin-header-actions">
          <span style={{ fontSize: '14px', color: '#64748b' }}>
            {new Date().toLocaleDateString('es-CL', { 
              weekday: 'long', 
              year: 'numeric', 
              month: 'long', 
              day: 'numeric' 
            })}
          </span>
        </div>
      </div>

      <StatsCards />
      <QuickActions />
      <RecentOrders />
    </>
  );
}
