import React, { useEffect, useState } from 'react'
import { useSelector, useDispatch } from 'react-redux'
import { RootState } from '../../utils/redux/store'
import {
  setAssignments,
  addAssignment,
  updateAssignment,
  deleteAssignment as deleteAssignmentAction,
} from '../../utils/redux/slice/assignmentSlice'
import { setJobRoles } from '../../utils/redux/slice/jobRoleSlice'
import { setCrews } from '../../utils/redux/slice/crewSlice'
import {
  assignmentService,
  jobRoleService,
  crewService,
  Assignment,
  Crew,
  convertToDate,
} from '../../utils/firebase/services'
import { format, isValid } from 'date-fns'
import toast from 'react-hot-toast'
import './AssignmentManagement.scss'
import { Button, Card, InputField, Modal, Table } from 'components'

// Interface untuk role-crew pair dengan isOpenForCrew
interface RoleCrewPair {
  id: string
  jobRole: string
  crewId: string
  crewName: string
  crewNim: string
  isOpenForCrew: boolean // Tambahkan field ini
}

const AssignmentManagement: React.FC = () => {
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [isEditMode, setIsEditMode] = useState(false)
  const [selectedAssignment, setSelectedAssignment] = useState<Assignment | null>(null)
  const [loading, setLoading] = useState(false)
  const [formData, setFormData] = useState({
    name: '',
    startDate: new Date(),
    endDate: new Date(),
    status: 'pending' as 'pending' | 'completed' | 'cancelled',
    description: '',
    location: '',
  })

  // State untuk role-crew selection
  const [roleCrewPairs, setRoleCrewPairs] = useState<RoleCrewPair[]>([])
  const [selectedJobRole, setSelectedJobRole] = useState<string>('')
  const [selectedCrewId, setSelectedCrewId] = useState<string>('')
  const [showAddRoleForm, setShowAddRoleForm] = useState(false)
  const [isOpenForCrew, setIsOpenForCrew] = useState(false) // Checkbox state

  const { assignments } = useSelector((state: RootState) => state.assignment)
  const { jobRoles } = useSelector((state: RootState) => state.jobRole)
  const { crews } = useSelector((state: RootState) => state.crew)
  const dispatch = useDispatch()

  useEffect(() => {
    fetchData()
  }, [])

  // Helper untuk format date
  const formatDate = (dateValue: any): string => {
    try {
      const date = convertToDate(dateValue)
      if (!date || !isValid(date)) return '-'
      return format(date, 'dd/MM/yyyy')
    } catch {
      return '-'
    }
  }

  // Format untuk input date (YYYY-MM-DD)
  const formatDateForInput = (dateValue: any): string => {
    try {
      const date = convertToDate(dateValue)
      if (!date || !isValid(date)) return ''
      return format(date, 'yyyy-MM-dd')
    } catch {
      return ''
    }
  }

  const fetchData = async () => {
    setLoading(true)
    try {
      const [assignmentsData, jobRolesData, crewsData] = await Promise.all([
        assignmentService.getAllAssignments(),
        jobRoleService.getAllJobRoles(),
        crewService.getAllCrews(),
      ])

      dispatch(setAssignments(assignmentsData))
      dispatch(setJobRoles(jobRolesData))
      dispatch(setCrews(crewsData))
    } catch (error) {
      toast.error('Failed to fetch data')
    } finally {
      setLoading(false)
    }
  }

  // Add role-crew pair
  const addRoleCrewPair = () => {
    if (!selectedJobRole) {
      toast.error('Please select a job role')
      return
    }

    // Jika tidak open for crew, harus pilih crew
    if (!isOpenForCrew && !selectedCrewId) {
      toast.error('Please select a crew member')
      return
    }

    // Check if this role already has a crew assigned
    if (roleCrewPairs.some((pair) => pair.jobRole === selectedJobRole)) {
      toast.error('This role already has a crew assigned')
      return
    }

    let crew = null
    let crewName = ''
    let crewNim = ''

    if (selectedCrewId && !isOpenForCrew) {
      crew = crews.find((c) => c.id === selectedCrewId)
      if (!crew) {
        toast.error('Crew member not found')
        return
      }
      crewName = crew.name
      crewNim = crew.studentId || 'N/A'
    }

    const newPair: RoleCrewPair = {
      id: Date.now().toString(),
      jobRole: selectedJobRole,
      crewId: isOpenForCrew ? '' : selectedCrewId,
      crewName: isOpenForCrew ? 'Open for Crew' : crewName,
      crewNim: isOpenForCrew ? '-' : crewNim,
      isOpenForCrew: isOpenForCrew,
    }

    setRoleCrewPairs([...roleCrewPairs, newPair])

    // Reset form
    setSelectedJobRole('')
    setSelectedCrewId('')
    setIsOpenForCrew(false)
    setShowAddRoleForm(false)
  }

  // Remove role-crew pair
  const removeRoleCrewPair = (id: string) => {
    setRoleCrewPairs(roleCrewPairs.filter((pair) => pair.id !== id))
  }

  // Toggle open for crew status
  const toggleOpenForCrew = () => {
    setIsOpenForCrew(!isOpenForCrew)
    if (!isOpenForCrew) {
      // Jika dicentang, kosongkan crew selection
      setSelectedCrewId('')
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    // Validasi
    if (formData.startDate > formData.endDate) {
      toast.error('Start date cannot be after end date')
      return
    }

    if (roleCrewPairs.length === 0) {
      toast.error('Please add at least one role')
      return
    }

    try {
      // Filter hanya crewId yang ada (tidak open for crew)
      const assignedCrewIds = roleCrewPairs
        .filter((pair) => !pair.isOpenForCrew && pair.crewId)
        .map((pair) => pair.crewId)

      // Prepare assignment data
      const assignmentData: Omit<Assignment, 'id'> = {
        name: formData.name,
        startDate: formData.startDate,
        endDate: formData.endDate,
        jobRoles: roleCrewPairs.map((pair) => pair.jobRole),
        crewIds: assignedCrewIds,
        status: formData.status,
        description: formData.description || null,
        location: formData.location || null,
        createdAt: new Date(),
      }

      console.log('Assignment data to save:', assignmentData)

      if (isEditMode && selectedAssignment?.id) {
        await assignmentService.updateAssignment(selectedAssignment.id, assignmentData)
        dispatch(updateAssignment({ ...assignmentData, id: selectedAssignment.id }))
        toast.success('Assignment updated successfully')
      } else {
        const id = await assignmentService.addAssignment(assignmentData)
        dispatch(addAssignment({ ...assignmentData, id }))
        toast.success('Assignment added successfully')
      }

      setIsModalOpen(false)
      resetForm()
      fetchData() // Refresh data
    } catch (error) {
      toast.error('Failed to save assignment')
      console.log(error)
    }
  }

  const handleEdit = (assignment: Assignment) => {
    setSelectedAssignment(assignment)
    setFormData({
      name: assignment.name || '',
      startDate: convertToDate(assignment.startDate) || new Date(),
      endDate: convertToDate(assignment.endDate) || new Date(),
      status: assignment.status || 'pending',
      description: assignment.description || '',
      location: assignment.location || '',
    })

    // Convert existing assignment to role-crew pairs
    const pairs: RoleCrewPair[] = []
    if (assignment.jobRoles) {
      assignment.jobRoles.forEach((role, index) => {
        const crew = assignment.crewDetails?.[index]
        if (crew) {
          pairs.push({
            id: Date.now().toString() + index,
            jobRole: role,
            crewId: crew.id || '',
            crewName: crew.name,
            crewNim: crew.studentId || 'N/A',
            isOpenForCrew: false,
          })
        } else {
          // Jika tidak ada crew, berarti open for crew
          pairs.push({
            id: Date.now().toString() + index,
            jobRole: role,
            crewId: '',
            crewName: 'Open for Crew',
            crewNim: '-',
            isOpenForCrew: true,
          })
        }
      })
    }
    setRoleCrewPairs(pairs)

    setIsEditMode(true)
    setIsModalOpen(true)
  }

  const handleDelete = async (id: string) => {
    if (window.confirm('Are you sure you want to delete this assignment?')) {
      try {
        await assignmentService.deleteAssignment(id)
        dispatch(deleteAssignmentAction(id))
        toast.success('Assignment deleted successfully')

        setTimeout(async () => {
          try {
            await assignmentService.cleanupOrphanedAssignmentHistory()
          } catch (error) {
            console.error('Cleanup error:', error)
          }
        }, 1000)

        fetchData()
      } catch (error) {
        toast.error('Failed to delete assignment')
      }
    }
  }

  const resetForm = () => {
    setFormData({
      name: '',
      startDate: new Date(),
      endDate: new Date(),
      status: 'pending',
      description: '',
      location: '',
    })
    setRoleCrewPairs([])
    setSelectedJobRole('')
    setSelectedCrewId('')
    setShowAddRoleForm(false)
    setIsOpenForCrew(false)
    setIsEditMode(false)
    setSelectedAssignment(null)
  }

  const columns = [
    {
      key: 'name',
      header: 'Assignment Name',
      sortable: true,
      render: (value: string, row: Assignment) => (
        <div className='flex flex-col'>
          <span className='font-medium text-white-900'>{value}</span>
          {row.location && <span className='text-xs text-gray-500'>📍 {row.location}</span>}
        </div>
      ),
    },
    {
      key: 'startDate',
      header: 'Start Date',
      sortable: true,
      render: (value: any) => (
        <div className='flex flex-col'>
          <span className='font-medium'>{formatDate(value)}</span>
          <span className='text-xs text-gray-500'>Start</span>
        </div>
      ),
    },
    {
      key: 'endDate',
      header: 'End Date',
      sortable: true,
      render: (value: any) => (
        <div className='flex flex-col'>
          <span className='font-medium'>{formatDate(value)}</span>
          <span className='text-xs text-gray-500'>End</span>
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      sortable: true,
      render: (value: string) => (
        <span className={`status-badge status-${value}`}>
          {value?.charAt(0).toUpperCase() + value?.slice(1) || 'Unknown'}
        </span>
      ),
    },
    {
      key: 'jobRoles',
      header: 'Job Roles',
      render: (value: string[]) => (
        <div className='max-w-xs'>
          <span className='inline-block bg-gray-100 text-gray-800 text-xs px-2 py-1 rounded mr-1 mb-1'>
            {value?.length || 0} roles
          </span>
        </div>
      ),
    },
    {
      key: 'crewDetails',
      header: 'Crew',
      render: (value: any[]) => (
        <div className='max-w-xs'>
          <span className='inline-block bg-blue-100 text-blue-800 text-xs px-2 py-1 rounded mr-1 mb-1'>
            {value?.length || 0} crew
          </span>
        </div>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (value: any, row: any) => (
        <div className='action-buttons'>
          <Button size='sm' variant='secondary' onClick={() => handleEdit(row)}>
            Edit
          </Button>
          <Button size='sm' variant='danger' onClick={() => handleDelete(row.id)}>
            Delete
          </Button>
        </div>
      ),
    },
  ]

  if (loading) {
    return (
      <div className='assignment-management'>
        <div className='loading-container'>
          <div className='spinner'></div>
          <p>Loading assignments...</p>
        </div>
      </div>
    )
  }

  return (
    <div className='assignment-management'>
      <div className='page-header'>
        <div>
          <h1 className='page-title'>Assignment Management</h1>
          <p className='page-subtitle'>Manage crew assignments and tasks</p>
        </div>
        <Button
          onClick={() => setIsModalOpen(true)}
          className='bg-primary-yellow hover:bg-yellow-600 text-primary-dark font-semibold'
        >
          + New Assignment
        </Button>
      </div>

      <Card className='stats-card mb-6'>
        <div className='stats-grid'>
          <div className='stat-item'>
            <div className='stat-number'>{assignments.length}</div>
            <div className='stat-label'>Total</div>
          </div>
          <div className='stat-item'>
            <div className='stat-number text-yellow-600'>
              {assignments.filter((a) => a.status === 'pending').length}
            </div>
            <div className='stat-label'>Pending</div>
          </div>
          <div className='stat-item'>
            <div className='stat-number text-green-600'>
              {assignments.filter((a) => a.status === 'completed').length}
            </div>
            <div className='stat-label'>Completed</div>
          </div>
          <div className='stat-item'>
            <div className='stat-number text-red-600'>
              {assignments.filter((a) => a.status === 'cancelled').length}
            </div>
            <div className='stat-label'>Cancelled</div>
          </div>
        </div>
      </Card>

      <div className='bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden'>
        <Table columns={columns} data={assignments} className='assignments-table' />
      </div>

      {/* Modal Create/Edit Assignment */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false)
          resetForm()
        }}
        title={isEditMode ? 'Edit Assignment' : 'Create New Assignment'}
        size='xl'
      >
        <form onSubmit={handleSubmit} className='assignment-form'>
          <div className='grid grid-cols-1 lg:grid-cols-3 gap-6'>
            {/* Left Column - Basic Info */}
            <div className='lg:col-span-2 space-y-4'>
              <div>
                <h3 className='text-lg font-semibold text-gray-900 mb-4 pb-2 border-b border-gray-200'>
                  Assignment Details
                </h3>
              </div>

              <div className='grid grid-cols-1 md:grid-cols-2 gap-4'>
                <InputField
                  label='Assignment Name *'
                  value={formData.name}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                    setFormData({ ...formData, name: e.target.value })
                  }
                  placeholder='Enter assignment name'
                  required
                />

                <InputField
                  label='Location'
                  value={formData.location}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                    setFormData({ ...formData, location: e.target.value })
                  }
                  placeholder='Enter location'
                />
              </div>

              <div className='grid grid-cols-1 md:grid-cols-2 gap-4'>
                <div>
                  <label className='block text-sm font-medium text-gray-700 mb-1'>
                    Start Date *
                  </label>
                  <input
                    type='date'
                    value={formatDateForInput(formData.startDate)}
                    onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
                      const value = e.target.value
                      if (value) {
                        setFormData({ ...formData, startDate: new Date(value) })
                      }
                    }}
                    className='w-full px-3 modal-cell py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-yellow focus:border-transparent'
                    required
                  />
                </div>

                <div>
                  <label className='block text-sm font-medium text-gray-700 mb-1'>End Date *</label>
                  <input
                    type='date'
                    value={formatDateForInput(formData.endDate)}
                    onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
                      const value = e.target.value
                      if (value) {
                        setFormData({ ...formData, endDate: new Date(value) })
                      }
                    }}
                    className='w-full px-3 py-2 modal-cell border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-yellow focus:border-transparent'
                    required
                  />
                </div>
              </div>

              <div>
                <label className='block text-sm font-medium text-gray-700 mb-2'>Status *</label>
                <div className='flex space-x-3'>
                  {[
                    {
                      value: 'pending',
                      label: 'Pending',
                      color: 'bg-yellow-100 text-yellow-800 border-yellow-200',
                    },
                    {
                      value: 'completed',
                      label: 'Completed',
                      color: 'bg-green-100 text-green-800 border-green-200',
                    },
                    {
                      value: 'cancelled',
                      label: 'Cancelled',
                      color: 'bg-red-100 text-red-800 border-red-200',
                    },
                  ].map((status) => (
                    <label
                      key={status.value}
                      className='flex items-center space-x-2 cursor-pointer'
                    >
                      <input
                        type='radio'
                        name='status'
                        value={status.value}
                        checked={formData.status === status.value}
                        onChange={(e) =>
                          setFormData({ ...formData, status: e.target.value as any })
                        }
                        className='h-4 w-4 text-primary-yellow focus:ring-primary-yellow border-gray-300'
                      />
                      <span
                        className={`px-3 py-1.5 rounded-lg border text-sm font-medium ${status.color}`}
                      >
                        {status.label}
                      </span>
                    </label>
                  ))}
                </div>
              </div>

              <div>
                <label className='block text-sm font-medium text-gray-700 mb-2'>Description</label>
                <textarea
                  className='w-full px-3 py-2 border modal-cell border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-yellow focus:border-transparent'
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  rows={3}
                  placeholder='Enter assignment description'
                />
              </div>
            </div>

            {/* Right Column - Role-Crew Assignment */}
            <div className='space-y-6'>
              <div className='flex justify-between items-center'>
                <h3 className='text-lg font-semibold text-gray-900'>Role & Crew Assignment</h3>
                <span className='text-sm text-gray-600'>{roleCrewPairs.length} assigned</span>
              </div>

              {/* Current Role-Crew Pairs */}
              <div className='role-crew-list'>
                {roleCrewPairs.length === 0 ? (
                  <div className='text-center py-4 text-gray-500 border-2 border-dashed border-gray-300 rounded-lg'>
                    <p className='mb-2'>No roles assigned yet</p>
                    <Button
                      type='button'
                      size='sm'
                      variant='secondary'
                      onClick={() => setShowAddRoleForm(true)}
                    >
                      + Add First Role
                    </Button>
                  </div>
                ) : (
                  <div className='space-y-3'>
                    {roleCrewPairs.map((pair) => (
                      <div key={pair.id} className='role-crew-item'>
                        <div className='flex justify-between items-start'>
                          <div className='flex-1'>
                            <div className='flex items-center gap-2 mb-1'>
                              <span className='font-semibold text-gray-900'>{pair.jobRole}</span>
                              <span className='text-xs text-gray-500'>→</span>
                              {pair.isOpenForCrew ? (
                                <span className='text-sm font-medium text-green-600 bg-green-50 px-2 py-0.5 rounded'>
                                  Open for Crew
                                </span>
                              ) : (
                                <span className='text-sm text-gray-700'>{pair.crewName}</span>
                              )}
                            </div>
                            <div className='flex items-center gap-2'>
                              {!pair.isOpenForCrew && pair.crewNim && (
                                <span className='text-xs text-gray-500 bg-gray-100 px-2 py-0.5 rounded'>
                                  NIM: {pair.crewNim}
                                </span>
                              )}
                            </div>
                          </div>
                          <button
                            type='button'
                            onClick={() => removeRoleCrewPair(pair.id)}
                            className='text-red-500 hover:text-red-700 text-sm font-medium'
                          >
                            Remove
                          </button>
                        </div>
                      </div>
                    ))}

                    <Button
                      type='button'
                      variant='secondary'
                      fullWidth
                      onClick={() => setShowAddRoleForm(true)}
                      className='mt-2'
                    >
                      + Add Another Role
                    </Button>
                  </div>
                )}
              </div>

              {/* Add Role Form */}
              {showAddRoleForm && (
                <div className='add-role-form p-4 border border-gray-300 rounded-lg bg-gray-50'>
                  <div className='flex justify-between items-center mb-4'>
                    <h4 className='font-medium text-gray-900'>Add New Role Assignment</h4>
                    <button
                      type='button'
                      onClick={() => {
                        setShowAddRoleForm(false)
                        setSelectedJobRole('')
                        setSelectedCrewId('')
                        setIsOpenForCrew(false)
                      }}
                      className='text-gray-500 hover:text-gray-700'
                    >
                      ✕
                    </button>
                  </div>

                  {/* Job Role Dropdown */}
                  <div className='mb-4'>
                    <label className='block text-sm font-medium text-gray-700 mb-2'>
                      Select Job Role *
                    </label>
                    <select
                      value={selectedJobRole}
                      onChange={(e) => setSelectedJobRole(e.target.value)}
                      className='w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-yellow focus:border-transparent bg-white'
                      required
                    >
                      <option value=''>-- Select a role --</option>
                      {jobRoles.map((role) => (
                        <option
                          key={role.id}
                          value={role.name}
                          disabled={roleCrewPairs.some((pair) => pair.jobRole === role.name)}
                        >
                          {role.name}
                          {roleCrewPairs.some((pair) => pair.jobRole === role.name)
                            ? ' (Already assigned)'
                            : ''}
                        </option>
                      ))}
                    </select>
                    <div className='flex justify-end mt-1'>
                      <button
                        type='button'
                        onClick={() => (window.location.href = '/#/job-roles')}
                        className='text-xs text-primary-yellow hover:text-yellow-600 font-medium'
                      >
                        + Create New Role
                      </button>
                    </div>
                  </div>

                  {/* Open for Crew Checkbox */}
                  <div className='mb-4'>
                    <label className='flex items-center space-x-2 cursor-pointer'>
                      <input
                        type='checkbox'
                        checked={isOpenForCrew}
                        onChange={toggleOpenForCrew}
                        className='h-4 w-4 text-primary-yellow focus:ring-primary-yellow border-gray-300 rounded'
                      />
                      <span className='text-sm font-medium text-gray-700'>
                        Open for crew (no specific assignment)
                      </span>
                    </label>
                    <p className='text-xs text-gray-500 mt-1'>
                      If checked, this role will be available for any crew to choose later.
                    </p>
                  </div>

                  {/* Crew Selection (only show if not open for crew) */}
                  {!isOpenForCrew && (
                    <div className='mb-4'>
                      <label className='block text-sm font-medium text-gray-700 mb-2'>
                        Select Crew Member *
                      </label>

                      <select
                        value={selectedCrewId}
                        onChange={(e) => setSelectedCrewId(e.target.value)}
                        className='w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-yellow focus:border-transparent bg-white'
                        required={!isOpenForCrew}
                      >
                        <option value=''>-- Select a crew member --</option>
                        {crews.map((crew) => (
                          <option key={crew.id} value={crew.id}>
                            {crew.name} - {crew.studentId || 'N/A'} ({crew.role})
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  <Button
                    type='button'
                    variant='primary'
                    fullWidth
                    onClick={addRoleCrewPair}
                    disabled={!selectedJobRole || (!isOpenForCrew && !selectedCrewId)}
                  >
                    {isOpenForCrew ? 'Add Open Role' : 'Add Role with Crew'}
                  </Button>
                </div>
              )}
            </div>
          </div>

          {/* Form Actions */}
          <div className='flex justify-end space-x-3 pt-6 mt-6 border-t border-gray-200'>
            <Button
              type='button'
              variant='secondary'
              onClick={() => {
                setIsModalOpen(false)
                resetForm()
              }}
            >
              Cancel
            </Button>
            <Button
              type='submit'
              variant='primary'
              disabled={
                !formData.name ||
                !formData.startDate ||
                !formData.endDate ||
                roleCrewPairs.length === 0
              }
              className='px-6'
            >
              {isEditMode ? 'Update Assignment' : 'Create Assignment'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}

export default AssignmentManagement
