import { Navigate, Route, Routes } from 'react-router-dom';

import AppLayout from './layouts/AppLayout.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import RoleRoute from './components/RoleRoute.jsx';
import AddAsset from './pages/AddAsset.jsx';
import AssetDetails from './pages/AssetDetails.jsx';
import Assets from './pages/Assets.jsx';
import AuditLogs from './pages/AuditLogs.jsx';
import BorrowRequests from './pages/BorrowRequests.jsx';
import Categories from './pages/Categories.jsx';
import Dashboard from './pages/Dashboard.jsx';
import EditAsset from './pages/EditAsset.jsx';
import Locations from './pages/Locations.jsx';
import Login from './pages/Login.jsx';
import MyBorrowedAssets from './pages/MyBorrowedAssets.jsx';
import NotFound from './pages/NotFound.jsx';
import Register from './pages/Register.jsx';
import Reports from './pages/Reports.jsx';
import Users from './pages/Users.jsx';

function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route element={<ProtectedRoute />}>
        <Route element={<AppLayout />}>
          <Route index element={<Navigate to="/dashboard" replace />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/assets" element={<Assets />} />
          <Route path="/assets/:id" element={<AssetDetails />} />
          <Route element={<RoleRoute allowedRoles={['Admin', 'Inventory Manager']} />}>
            <Route path="/assets/new" element={<AddAsset />} />
            <Route path="/assets/:id/edit" element={<EditAsset />} />
            <Route path="/categories" element={<Categories />} />
            <Route path="/locations" element={<Locations />} />
          </Route>
          <Route path="/borrow-requests" element={<BorrowRequests />} />
          <Route path="/my-borrowed-assets" element={<MyBorrowedAssets />} />
          <Route element={<RoleRoute allowedRoles={['Admin']} />}>
            <Route path="/users" element={<Users />} />
            <Route path="/audit-logs" element={<AuditLogs />} />
            <Route path="/reports" element={<Reports />} />
          </Route>
        </Route>
      </Route>
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}

export default App;
