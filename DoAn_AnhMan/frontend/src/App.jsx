import { useState } from 'react';
import { useAuth } from './context/AuthContext';
import LoginPage from './components/LoginPage';
import Sidebar from './components/Layout/Sidebar';
import ToastContainer from './components/Toast';
import Dashboard from './pages/Dashboard';
import Projects from './pages/Projects';
import Estimation from './pages/Estimation';
import Results from './pages/Results';
import Reports from './pages/Reports';
import HistoricalData from './pages/HistoricalData';
import AIModel from './pages/AIModel';
import AdminUsers from './pages/AdminUsers';
import './App.css';

/**
 * App — root component, quản lý navigation state.
 * Nếu chưa login → render LoginPage.
 * Đã login → render Sidebar + page tương ứng + ToastContainer.
 */
export default function App() {
  const { user, loading } = useAuth();
  const [activePage, setActivePage] = useState('Dashboard');
  const [estimationResult, setEstimationResult] = useState(null);

  // Đang kiểm tra session
  if (loading) {
    return (
      <div className="app-loading">
        <div className="app-loading__spinner" />
        <p>Đang khởi tạo...</p>
      </div>
    );
  }

  // Chưa đăng nhập
  if (!user) return <LoginPage />;

  // Callback khi estimation hoàn tất → chuyển sang Results
  const handleEstimationResult = (result) => {
    setEstimationResult(result);
    setActivePage('Results');
  };

  // Render page theo activePage
  const renderPage = () => {
    switch (activePage) {
      case 'Dashboard':
        return <Dashboard />;
      case 'Projects':
        return <Projects />;
      case 'Estimation':
        return <Estimation onResult={handleEstimationResult} />;
      case 'Results':
        return <Results estimationResult={estimationResult} />;
      case 'Reports':
        return <Reports estimationResult={estimationResult} />;
      case 'HistoricalData':
        return <HistoricalData />;
      case 'AIModel':
        return <AIModel />;
      case 'AdminUsers':
        return <AdminUsers />;
      default:
        return <Dashboard />;
    }
  };

  return (
    <div className="app-layout">
      <Sidebar activePage={activePage} onNavigate={setActivePage} />
      <main className="app-main">
        {renderPage()}
      </main>
      <ToastContainer />
    </div>
  );
}
