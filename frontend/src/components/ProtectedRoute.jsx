import { Navigate } from 'react-router-dom'
import { useSelector } from 'react-redux'

export default function ProtectedRoute({ children, roles }) {
  const { token, user } = useSelector((state) => state.auth)

  if (!token) return <Navigate to="/login" replace />

  if (roles && !roles.includes(user?.role)) {
    return <p style={{ padding: 20 }}>You do not have permission to view this page.</p>
  }

  return children
}