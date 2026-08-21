import React, { useEffect, useState } from 'react'
import { useSelector, useDispatch } from 'react-redux'
import { RootState } from '../../utils/redux/store'
import { setUsers, updateUser, deleteUser } from '../../utils/redux/slice/userSlice'
import {
  authService,
  crewService,
  User,
  Crew,
  convertTimestampToDate,
} from '../../utils/firebase/services'
import { format } from 'date-fns'
import toast from 'react-hot-toast'
import './UserManagement.scss'
import { Button, Card, InputField, Modal, Table } from 'components'
import Register from '../Register' // Import Register component

// Extended interface untuk user dengan crew details
interface UserWithDetails extends User {
  crewDetails?: Crew
  email?: string
  bphGeneration?: number | null
}

interface ChangePasswordForm {
  currentPassword: string
  newPassword: string
  confirmPassword: string
}

const UserManagement: React.FC = () => {
  const [loading, setLoading] = useState(true)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [isRegisterModalOpen, setIsRegisterModalOpen] = useState(false)
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false)
  const [isChangePasswordModalOpen, setIsChangePasswordModalOpen] = useState(false) // Modal change password
  const [userToDelete, setUserToDelete] = useState<User | null>(null)
  const [selectedUser, setSelectedUser] = useState<UserWithDetails | null>(null)
  const [userToChangePassword, setUserToChangePassword] = useState<User | null>(null) // User yang akan diganti passwordnya
  const [crews, setCrews] = useState<Crew[]>([])
  const [bphCrews, setBphCrews] = useState<Crew[]>([]) // Hanya crew BPH
  const [crewsWithAccounts, setCrewsWithAccounts] = useState<Set<string>>(new Set()) // Crew yang sudah punya akun
  const [changePasswordForm, setChangePasswordForm] = useState<ChangePasswordForm>({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  })
  const [passwordErrors, setPasswordErrors] = useState<Record<string, string>>({})
  const [changingPassword, setChangingPassword] = useState(false)
  const { users } = useSelector((state: RootState) => state.user)
  const dispatch = useDispatch()

  const currentUser = authService.getCurrentUser()

  // Helper untuk format date
  const formatDate = (dateValue: any, formatString: string = 'dd/MM/yyyy'): string => {
    try {
      const date = convertTimestampToDate(dateValue)
      if (!date || isNaN(date.getTime())) return '-'
      return format(date, formatString)
    } catch (error) {
      console.error('Error formatting date:', error)
      return '-'
    }
  }

  useEffect(() => {
    fetchData()
  }, [])

  const fetchData = async () => {
    try {
      const [usersData, crewsData] = await Promise.all([
        authService.getAllUsers(),
        crewService.getAllCrews(),
      ])

      // Konversi semua Timestamp ke Date untuk serializable Redux
      const serializableUsers = usersData.map((user) => ({
        ...user,
        createdAt: convertTimestampToDate(user.createdAt) || new Date(),
      }))

      dispatch(setUsers(serializableUsers))
      setCrews(crewsData)

      // Filter hanya crew yang punya bphGeneration
      const bphCrewsList = crewsData.filter(
        (crew) => crew.isBPH === true && crew.bphGeneration && crew.bphGeneration > 0
      )
      setBphCrews(bphCrewsList)

      // Get crews that already have accounts
      const crewIdsWithAccounts = new Set(usersData.map((user) => user.crewId).filter(Boolean))
      setCrewsWithAccounts(crewIdsWithAccounts)
    } catch (error) {
      toast.error('Failed to fetch data')
    } finally {
      setLoading(false)
    }
  }

  // Hitung stats hanya untuk BPH users
  const bphUsers = users.filter((user) => user.role === 'BPH')
  const activeBphUsers = bphUsers.filter((user) => user.isActive)
  const supervisorUsers = users.filter((user) => user.role === 'Supervisor')
  const activeSupervisorUsers = supervisorUsers.filter((user) => user.isActive)

  const handleToggleStatus = async (user: User) => {
    try {
      const updatedUser = { ...user, isActive: !user.isActive }

      // Update di Firebase
      if (user.id) {
        await authService.updateUser(user.id, { isActive: updatedUser.isActive })
      }

      dispatch(updateUser(updatedUser))
      toast.success(`User ${updatedUser.isActive ? 'activated' : 'deactivated'} successfully`)
    } catch (error) {
      toast.error('Failed to update user status')
    }
  }

  const handleDeleteUser = async () => {
    if (!userToDelete || !userToDelete.id) return

    try {
      // Hapus dari Firebase
      await authService.deleteUser(userToDelete.id)

      // Hapus dari Redux state
      dispatch(deleteUser(userToDelete.id))

      // Update crewsWithAccounts
      setCrewsWithAccounts((prev) => {
        const updated = new Set(prev)
        updated.delete(userToDelete.crewId)
        return updated
      })

      toast.success('User deleted successfully')
      setIsDeleteModalOpen(false)
      setUserToDelete(null)
    } catch (error: any) {
      toast.error(error.message || 'Failed to delete user')
    }
  }

  const confirmDelete = (user: User) => {
    // Jangan izinkan menghapus user sendiri
    const currentUser = authService.getCurrentUser()
    if (currentUser?.id === user.id) {
      toast.error('You cannot delete your own account')
      return
    }

    setUserToDelete(user)
    setIsDeleteModalOpen(true)
  }

  const handleViewDetails = (user: User) => {
    const crew = crews.find((c) => c.id === user.crewId)
    const userWithDetails: UserWithDetails = {
      ...user,
      crewDetails: crew,
      email: user.email,
      bphGeneration: crew?.bphGeneration,
      createdAt: convertTimestampToDate(user.createdAt) || new Date(),
    }
    setSelectedUser(userWithDetails)
    setIsModalOpen(true)
  }

  const openChangePasswordModal = (user: User) => {
    // Cek apakah user yang login sama dengan user yang akan diganti password
    if (currentUser?.id !== user.id) {
      toast.error('You can only change your own password')
      return
    }

    setUserToChangePassword(user)
    setChangePasswordForm({
      currentPassword: '',
      newPassword: '',
      confirmPassword: '',
    })
    setPasswordErrors({})
    setIsChangePasswordModalOpen(true)
  }

  const validatePasswordForm = (): boolean => {
    const newErrors: Record<string, string> = {}

    if (!changePasswordForm.currentPassword) {
      newErrors.currentPassword = 'Current password is required'
    }

    if (!changePasswordForm.newPassword) {
      newErrors.newPassword = 'New password is required'
    } else if (changePasswordForm.newPassword.length < 6) {
      newErrors.newPassword = 'New password must be at least 6 characters'
    }

    if (!changePasswordForm.confirmPassword) {
      newErrors.confirmPassword = 'Confirm password is required'
    } else if (changePasswordForm.newPassword !== changePasswordForm.confirmPassword) {
      newErrors.confirmPassword = 'Passwords do not match'
    }

    setPasswordErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleChangePassword = async () => {
    if (!userToChangePassword || !userToChangePassword.username) return

    if (!validatePasswordForm()) return

    setChangingPassword(true)

    try {
      // Verifikasi current password dengan login
      await authService.login(userToChangePassword.username, changePasswordForm.currentPassword)

      // Jika login berhasil, update password
      // NOTE: Kita perlu menambahkan method updatePassword di authService
      await authService.updatePassword(userToChangePassword.id!, changePasswordForm.newPassword)

      toast.success('Password changed successfully!')

      // Reset form dan close modal
      setChangePasswordForm({
        currentPassword: '',
        newPassword: '',
        confirmPassword: '',
      })
      setPasswordErrors({})
      setIsChangePasswordModalOpen(false)
      setUserToChangePassword(null)
    } catch (error: any) {
      if (error.message.includes('Invalid username or password')) {
        setPasswordErrors((prev) => ({
          ...prev,
          currentPassword: 'Current password is incorrect',
        }))
        toast.error('Current password is incorrect')
      } else {
        console.error('Error changing password:', error)
        toast.error(error.message || 'Failed to change password')
      }
    } finally {
      setChangingPassword(false)
    }
  }

  // Filter users untuk table - hanya yang crew-nya ada di bphCrews
  const filteredUsers = users.filter((user) => {
    const crew = crews.find((c) => c.id === user.crewId)
    return crew && crew.isBPH === true && crew.bphGeneration && crew.bphGeneration > 0
  })

  const columns = [
    { key: 'username', header: 'Username', sortable: true },
    { key: 'crewName', header: 'Crew Name', sortable: true },
    {
      key: 'role',
      header: 'Role',
      sortable: true,
      render: (value: string, row: User) => {
        const crew = crews.find((c) => c.id === row.crewId)
        return (
          <div className='flex flex-col'>
            <span className='font-medium'>{value}</span>
            {crew?.bphGeneration && (
              <span className='text-xs text-gray-500'>Gen {crew.bphGeneration}</span>
            )}
          </div>
        )
      },
    },
    {
      key: 'isActive',
      header: 'Status',
      render: (value: boolean) => (
        <span className={`status-badge ${value ? 'active' : 'inactive'}`}>
          {value ? 'Active' : 'Inactive'}
        </span>
      ),
    },
    {
      key: 'createdAt',
      header: 'Created At',
      sortable: true,
      render: (value: any) => formatDate(value),
    },
    {
      key: 'actions',
      header: 'Actions',
      width: '280px',
      render: (value: any, row: User) => {
        const crew = crews.find((c) => c.id === row.crewId)
        // const isBphCrew =
          // crew && crew.isBPH === true && crew.bphGeneration && crew.bphGeneration > 0
                  const bphGen = crew?.bphGeneration

                const isBphCrew = crew && 
                          crew.isBPH === true && 
                          bphGen !== undefined && 
                          bphGen !== null && 
                          bphGen > 0;

        if (!isBphCrew) {
          return <span className='text-gray-400 text-sm'>Non-BPH Crew</span>
        }

                const isCurrentUser = currentUser?.id === row.id;

        return (
          <div className='action-buttons'>
            <Button
              size='sm'
              // variant="outline"
              onClick={() => handleViewDetails(row)}
            >
              View
            </Button>
            <Button
              size='sm'
              variant={row.isActive ? 'danger' : 'success'}
              onClick={() => handleToggleStatus(row)}
            >
              {row.isActive ? 'Deactivate' : 'Activate'}
            </Button>
            {isCurrentUser && (
              <Button 
                size="sm" 
                variant="primary"
                onClick={() => openChangePasswordModal(row)}
                // title="Change Password"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 inline mr-1" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M5 9V7a5 5 0 0110 0v2a2 2 0 012 2v5a2 2 0 01-2 2H5a2 2 0 01-2-2v-5a2 2 0 012-2zm8-2v2H7V7a3 3 0 016 0z" clipRule="evenodd" />
                </svg>
                Password
              </Button>
            )}
            <Button
              size='sm'
              variant='dangerOutline'
              onClick={() => confirmDelete(row)}
              disabled={authService.getCurrentUser()?.id === row.id}
            >
              Delete
            </Button>
          </div>
        )
      },
    },
  ]

  if (loading) {
    return (
      <div className='user-management'>
        <div className='loading-container'>
          <div className='spinner'></div>
          <p>Loading users...</p>
        </div>
      </div>
    )
  }

  return (
    <div className='user-management'>
      <div className='page-header'>
        <div>
          <h1 className='page-title'>BPH User Management</h1>
          <p className='page-subtitle'>Manage BPH user accounts and access permissions</p>
          <p className='text-sm text-gray-500 mt-1'>
            Only crew with BPH generation can register as users
          </p>
        </div>
        <Button onClick={() => setIsRegisterModalOpen(true)} disabled={bphCrews.length === 0}>
          Register New BPH User
          {bphCrews.length === 0 && <span className='ml-2 text-xs'>(No BPH crew available)</span>}
        </Button>
      </div>

      <Card className='stats-card'>
        <div className='stats-grid'>
          <div className='stat-item'>
            <div className='stat-number'>{filteredUsers.length}</div>
            <div className='stat-label'>BPH Users</div>
          </div>
          <div className='stat-item'>
            <div className='stat-number text-green-600'>{activeBphUsers.length}</div>
            <div className='stat-label'>Active BPH</div>
          </div>
          <div className='stat-item'>
            <div className='stat-number'>{supervisorUsers.length}</div>
            <div className='stat-label'>Supervisors</div>
          </div>
          <div className='stat-item'>
            <div className='stat-number text-green-600'>{activeSupervisorUsers.length}</div>
            <div className='stat-label'>Active Sup</div>
          </div>
        </div>
      </Card>

      <div className='filter-info mb-4 p-3 bg-blue-50 rounded-lg'>
        <p className='text-sm text-blue-800'>
          <strong>Filter Applied:</strong> Showing only BPH users (crew with BPH generation). Total
          available BPH crew: {bphCrews.length}, Already registered: {crewsWithAccounts.size},
          Available for registration: {bphCrews.length - crewsWithAccounts.size}
        </p>
      </div>

      <Table columns={columns} data={filteredUsers} className='users-table' />
    <Modal
        isOpen={isChangePasswordModalOpen}
        onClose={() => {
          setIsChangePasswordModalOpen(false);
          setUserToChangePassword(null);
          setChangePasswordForm({
            currentPassword: '',
            newPassword: '',
            confirmPassword: ''
          });
          setPasswordErrors({});
        }}
        title="Change Password"
        size="sm"
      >
        <div className="change-password-form">
          {userToChangePassword && (
            <>
              <div className="user-info mb-4 p-3 bg-gray-50 rounded-lg">
                <p className="text-sm text-gray-600 mb-1">Changing password for:</p>
                <p className="font-medium text-gray-900">{userToChangePassword.username}</p>
                <p className="text-sm text-gray-600">{userToChangePassword.crewName}</p>
              </div>
              
              <div className="space-y-4">
                <InputField
                  label="Current Password *"
                  type="password"
                  value={changePasswordForm.currentPassword}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
                    setChangePasswordForm({
                      ...changePasswordForm,
                      currentPassword: e.target.value
                    });
                    setPasswordErrors({ ...passwordErrors, currentPassword: '' });
                  }}
                  placeholder="Enter current password"
                  error={passwordErrors.currentPassword}
                  required
                  disabled={changingPassword}
                />
                
                <InputField
                  label="New Password *"
                  type="password"
                  value={changePasswordForm.newPassword}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
                    setChangePasswordForm({
                      ...changePasswordForm,
                      newPassword: e.target.value
                    });
                    setPasswordErrors({ ...passwordErrors, newPassword: '' });
                  }}
                  placeholder="Enter new password"
                  error={passwordErrors.newPassword}
                  required
                  disabled={changingPassword}
                  // helpText="Minimum 6 characters"
                />
                
                <InputField
                  label="Confirm New Password *"
                  type="password"
                  value={changePasswordForm.confirmPassword}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
                    setChangePasswordForm({
                      ...changePasswordForm,
                      confirmPassword: e.target.value
                    });
                    setPasswordErrors({ ...passwordErrors, confirmPassword: '' });
                  }}
                  placeholder="Confirm new password"
                  error={passwordErrors.confirmPassword}
                  required
                  disabled={changingPassword}
                />
              </div>
              
              <div className="flex justify-end space-x-3 pt-6 mt-6 border-t border-gray-200">
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => {
                    setIsChangePasswordModalOpen(false);
                    setUserToChangePassword(null);
                    setChangePasswordForm({
                      currentPassword: '',
                      newPassword: '',
                      confirmPassword: ''
                    });
                    setPasswordErrors({});
                  }}
                  disabled={changingPassword}
                >
                  Cancel
                </Button>
                <Button
                  type="button"
                  variant="primary"
                  onClick={handleChangePassword}
                  disabled={changingPassword || 
                    !changePasswordForm.currentPassword || 
                    !changePasswordForm.newPassword || 
                    !changePasswordForm.confirmPassword}
                >
                  {changingPassword ? 'Changing...' : 'Change Password'}
                </Button>
              </div>
            </>
          )}
        </div>
      </Modal>
      {/* Modal User Details */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false)
          setSelectedUser(null)
        }}
        title='User Details'
        size='md'
      >
        {selectedUser && (
          <div className='user-details'>
            <div className='detail-section'>
              <h3 className='section-title'>Account Information</h3>
              <div className='detail-grid'>
                <div className='detail-item'>
                  <span className='detail-label'>Username:</span>
                  <span className='detail-value'>{selectedUser.username}</span>
                </div>
                <div className='detail-item'>
                  <span className='detail-label'>Role:</span>
                  <span className='detail-value'>{selectedUser.role}</span>
                </div>
                {selectedUser.bphGeneration && (
                  <div className='detail-item'>
                    <span className='detail-label'>BPH Gen:</span>
                    <span className='detail-value'>{selectedUser.bphGeneration}</span>
                  </div>
                )}
                <div className='detail-item'>
                  <span className='detail-label'>Status:</span>
                  <span className={`status-badge ${selectedUser.isActive ? 'active' : 'inactive'}`}>
                    {selectedUser.isActive ? 'Active' : 'Inactive'}
                  </span>
                </div>
                <div className='detail-item'>
                  <span className='detail-label'>Created:</span>
                  <span className='detail-value'>
                    {formatDate(selectedUser.createdAt, 'dd/MM/yyyy HH:mm')}
                  </span>
                </div>
                {(selectedUser.email || (selectedUser as any).email) && (
                  <div className='detail-item'>
                    <span className='detail-label'>Email:</span>
                    <span className='detail-value'>
                      {(selectedUser as any).email || selectedUser.email}
                    </span>
                  </div>
                )}
              </div>
            </div>

            {selectedUser.crewDetails && (
              <div className='detail-section'>
                <h3 className='section-title'>Crew Information</h3>
                <div className='detail-grid'>
                  <div className='detail-item'>
                    <span className='detail-label'>Name:</span>
                    <span className='detail-value'>{selectedUser.crewDetails.name}</span>
                  </div>
                  <div className='detail-item'>
                    <span className='detail-label'>Major:</span>
                    <span className='detail-value'>{selectedUser.crewDetails.major}</span>
                  </div>
                  <div className='detail-item'>
                    <span className='detail-label'>Batch:</span>
                    <span className='detail-value'>{selectedUser.crewDetails.batch}</span>
                  </div>
                  <div className='detail-item'>
                    <span className='detail-label'>Gen:</span>
                    <span className='detail-value'>{selectedUser.crewDetails.gen}</span>
                  </div>
                  {selectedUser.crewDetails.bphGeneration && (
                    <div className='detail-item'>
                      <span className='detail-label'>BPH Generation:</span>
                      <span className='detail-value font-semibold'>
                        {selectedUser.crewDetails.bphGeneration}
                      </span>
                    </div>
                  )}
                  <div className='detail-item'>
                    <span className='detail-label'>Student Email:</span>
                    <span className='detail-value'>{selectedUser.crewDetails.studentEmail}</span>
                  </div>
                  <div className='detail-item'>
                    <span className='detail-label'>Phone:</span>
                    <span className='detail-value'>{selectedUser.crewDetails.phone}</span>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </Modal>

      {/* Modal Register New BPH User */}
      <Modal
        isOpen={isRegisterModalOpen}
        onClose={() => setIsRegisterModalOpen(false)}
        title='Register New BPH User'
        size='lg'
      >
        <div className='register-modal-wrapper'>
          <Register
            isModal={true}
            isBphOnly={true} // Tambahkan prop ini
            crewsWithAccounts={crewsWithAccounts}
            onSuccess={() => {
              setIsRegisterModalOpen(false)
              fetchData() // Refresh data
              toast.success('BPH user registered successfully!')
            }}
            onCancel={() => setIsRegisterModalOpen(false)}
          />
        </div>
      </Modal>

      {/* Modal Konfirmasi Delete */}
      <Modal
        isOpen={isDeleteModalOpen}
        onClose={() => {
          setIsDeleteModalOpen(false)
          setUserToDelete(null)
        }}
        title='Confirm Delete User'
        size='sm'
      >
        <div className='delete-confirmation'>
          <div className='warning-icon'>
            <svg
              xmlns='http://www.w3.org/2000/svg'
              width='48'
              height='48'
              viewBox='0 0 24 24'
              fill='none'
              stroke='#e53e3e'
              strokeWidth='2'
              strokeLinecap='round'
              strokeLinejoin='round'
            >
              <circle cx='12' cy='12' r='10'></circle>
              <line x1='12' y1='8' x2='12' y2='12'></line>
              <line x1='12' y1='16' x2='12.01' y2='16'></line>
            </svg>
          </div>

          <p className='warning-message'>
            Are you sure you want to delete user <strong>"{userToDelete?.username}"</strong>?
          </p>

          <p className='warning-submessage'>
            This action cannot be undone. All data related to this user will be permanently deleted.
          </p>

          <div className='delete-actions'>
            <Button
              variant='secondary'
              onClick={() => {
                setIsDeleteModalOpen(false)
                setUserToDelete(null)
              }}
            >
              Cancel
            </Button>
            <Button variant='danger' onClick={handleDeleteUser} className='delete-button'>
              Delete User
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  )
}

export default UserManagement
