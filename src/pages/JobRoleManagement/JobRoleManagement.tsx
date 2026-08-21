import React, { useEffect, useState } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { RootState } from '../../utils/redux/store';
import { setJobRoles, addJobRole, updateJobRole, deleteJobRole } from '../../utils/redux/slice/jobRoleSlice';
import { jobRoleService, JobRole } from '../../utils/firebase/services';
import Card from '../../components/Card';
import toast from 'react-hot-toast';
import './JobRoleManagement.scss';
import { Button, InputField, Modal, Table } from 'components';

const JobRoleManagement: React.FC = () => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [selectedJobRole, setSelectedJobRole] = useState<JobRole | null>(null);
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState<Partial<JobRole>>({
    name: '',
    description: ''
  });

  const { jobRoles } = useSelector((state: RootState) => state.jobRole);
  const dispatch = useDispatch();

  useEffect(() => {
    fetchJobRoles();
  }, []);

  const fetchJobRoles = async () => {
    setLoading(true);
    try {
      const data = await jobRoleService.getAllJobRoles();
      dispatch(setJobRoles(data));
    } catch (error) {
      toast.error('Failed to fetch job roles');
      console.error('Error fetching job roles:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.name?.trim() || !formData.description?.trim()) {
      toast.error('Please fill in all required fields');
      return;
    }

    setLoading(true);
    
    try {
      if (isEditMode && selectedJobRole?.id) {
        // Cek apakah job role masih ada di database sebelum update
        const existingJobRole = await jobRoleService.getJobRoleById(selectedJobRole.id);
        
        if (!existingJobRole) {
          // Document sudah dihapus, refresh data dan tampilkan error
          toast.error('This job role no longer exists. Refreshing list...');
          await fetchJobRoles();
          resetForm();
          return;
        }

        // Update job role
        await jobRoleService.updateJobRole(selectedJobRole.id, formData);
        
        // Update Redux state
        dispatch(updateJobRole({ 
          ...formData, 
          id: selectedJobRole.id 
        } as JobRole));
        
        toast.success('Job role updated successfully');
      } else {
        // Tambah baru
        const id = await jobRoleService.addJobRole({
          name: formData.name.trim(),
          description: formData.description.trim()
        } as JobRole);
        
        dispatch(addJobRole({ 
          ...formData, 
          id,
          createdAt: new Date() 
        } as JobRole));
        
        toast.success('Job role added successfully');
      }
      
      setIsModalOpen(false);
      resetForm();
      // Tunggu sebentar sebelum refresh untuk memastikan data sudah tersimpan
      setTimeout(() => {
        fetchJobRoles();
      }, 500);
    } catch (error: any) {
      console.error('Error saving job role:', error);
      
      // Tampilkan pesan error yang lebih spesifik
      if (error.message.includes('does not exist')) {
        toast.error('Job role not found. It may have been deleted. Refreshing list...');
        fetchJobRoles(); // Refresh data
      } else if (error.message.includes('permission')) {
        toast.error('You do not have permission to update job roles');
      } else {
        toast.error(`Failed to ${isEditMode ? 'update' : 'add'} job role`);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = async (jobRole: JobRole) => {
    // Cek dulu apakah job role masih ada di database
    try {
      if (!jobRole.id) {
        toast.error('Invalid job role ID');
        return;
      }

      const existingJobRole = await jobRoleService.getJobRoleById(jobRole.id);
      
      if (!existingJobRole) {
        toast.error('This job role no longer exists. Refreshing list...');
        await fetchJobRoles();
        return;
      }

      setSelectedJobRole(existingJobRole);
      setFormData({
        name: existingJobRole.name,
        description: existingJobRole.description
      });
      setIsEditMode(true);
      setIsModalOpen(true);
    } catch (error) {
      console.error('Error checking job role:', error);
      toast.error('Failed to load job role details');
    }
  };

  const handleDelete = async (id: string) => {
    if (!id) {
      toast.error('Invalid job role ID');
      return;
    }

    if (!window.confirm('Are you sure you want to delete this job role?\n\nThis action cannot be undone.')) {
      return;
    }

    setLoading(true);
    try {
      // Cek dulu apakah masih ada di database
      const existingJobRole = await jobRoleService.getJobRoleById(id);
      
      if (!existingJobRole) {
        toast.error('Job role already deleted. Refreshing list...');
        await fetchJobRoles();
        return;
      }

      await jobRoleService.deleteJobRole(id);
      dispatch(deleteJobRole(id));
      toast.success('Job role deleted successfully');
      
      // Refresh data setelah delete
      await fetchJobRoles();
    } catch (error: any) {
      console.error('Error deleting job role:', error);
      
      if (error.message.includes('does not exist')) {
        toast.error('Job role already deleted. Refreshing list...');
        await fetchJobRoles();
      } else {
        toast.error('Failed to delete job role');
      }
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setFormData({
      name: '',
      description: ''
    });
    setIsEditMode(false);
    setSelectedJobRole(null);
  };

  const columns = [
    { 
      key: 'name', 
      header: 'Job Role Name', 
      sortable: true,
      render: (value: string, row: JobRole) => (
        <div>
          <span className="font-medium text-white">{value}</span>
          {row.id && (
            <div className="text-xs text-white font-mono mt-1">
              {/* ID: {row.id.substring(0, 8)}... */}
            </div>
          )}
        </div>
      )
    },
    { 
      key: 'description', 
      header: 'Description',
      render: (value: string) => (
        <div className="max-w-md">
          <span className="text-white line-clamp-2">{value || '-'}</span>
        </div>
      )
    },
    { 
      key: 'createdAt', 
      header: 'Created At',
      sortable: true,
      render: (value: any) => {
        try {
          if (!value) return '-';
          
          let date: Date;
          if (typeof value === 'string') {
            date = new Date(value);
          } else if (value?.toDate) {
            date = value.toDate();
          } else {
            date = new Date(value);
          }
          
          if (isNaN(date.getTime())) return '-';
          
          return date.toLocaleDateString('id-ID', {
            day: 'numeric',
            month: 'short',
            year: 'numeric'
          });
        } catch {
          return '-';
        }
      }
    },
    { 
      key: 'actions', 
      header: 'Actions',
      width: '180px',
      render: (value: any, row: JobRole) => (
        <div className="action-buttons">
          <Button 
            size="sm" 
            // variant="outline" 
            onClick={() => handleEdit(row)}
            disabled={loading}
            className="min-w-[80px]"
          >
            {loading ? '...' : 'Edit'}
          </Button>
          <Button 
            size="sm" 
            variant="danger" 
            onClick={() => handleDelete(row.id!)}
            disabled={loading || !row.id}
            className="min-w-[80px]"
          >
            {loading ? '...' : 'Delete'}
          </Button>
        </div>
      )
    }
  ];

  if (loading && !jobRoles.length) {
    return (
      <div className="jobrole-management">
        <div className="loading-container">
          <div className="spinner"></div>
          <p>Loading job roles...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="jobrole-management">
      <div className="page-header">
        <div>
          <h1 className="page-title">Job Role Management</h1>
          <p className="page-subtitle">Master data for job roles and descriptions</p>
          {jobRoles.length > 0 && (
            <div className="text-xs text-gray-500 mt-1">
              Showing {jobRoles.length} job roles • Last updated: {new Date().toLocaleTimeString('id-ID')}
            </div>
          )}
        </div>
        <div className="flex gap-2">
          <Button 
            onClick={fetchJobRoles}
            // variant="outline"
            disabled={loading}
            className="flex items-center gap-2"
          >
            {loading ? '⏳' : '🔄'} Refresh
          </Button>
          <Button 
            onClick={() => setIsModalOpen(true)}
            disabled={loading}
            className="flex items-center gap-2"
          >
            ➕ Add New Job Role
          </Button>
        </div>
      </div>

      <Card className="stats-card">
        <div className="stats-grid">
          <div className="stat-item">
            <div className="stat-number">{jobRoles.length}</div>
            <div className="stat-label">Total Job Roles</div>
          </div>
        </div>
      </Card>

      {jobRoles.length === 0 ? (
        <Card className="text-center py-12">
          <div className="text-4xl mb-4">📋</div>
          <h3 className="text-xl font-semibold mb-2">No Job Roles Found</h3>
          <p className="text-gray-600 mb-6">Get started by adding your first job role</p>
          <Button onClick={() => setIsModalOpen(true)}>
            ➕ Add Your First Job Role
          </Button>
        </Card>
      ) : (
        <Table 
          columns={columns} 
          data={jobRoles} 
          className="jobroles-table"
          emptyMessage="No job roles found"
          itemsPerPage={10}
          key={jobRoles.length} // Force re-render when data changes
        />
      )}

      <Modal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          resetForm();
        }}
        title={isEditMode ? '✏️ Edit Job Role' : '➕ Add New Job Role'}
        size="md"
      >
        <form onSubmit={handleSubmit} className="jobrole-form">
          {isEditMode && selectedJobRole?.id && (
            <div className="mb-4 p-3 bg-blue-50 rounded-lg">
              <div className="text-sm text-blue-800 font-medium">
                Editing: {selectedJobRole.name}
              </div>
            </div>
          )}

          <div className="form-section">
            <InputField
              label="Job Role Name *"
              value={formData.name || ''}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) => 
                setFormData({ ...formData, name: e.target.value })
              }
              placeholder="e.g., Photographer, Videographer, Editor, Sound Engineer"
              required
              disabled={loading}
              // autoFocus
              // maxLength={100}
            />
            <div className="text-xs text-white mt-1">
              Descriptive name for this role (max 100 characters)
            </div>
          </div>

          <div className="form-section">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Description *
            </label>
            <textarea
              className="w-full px-3 py-2 border text-white border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-yellow focus:border-transparent transition-all"
              value={formData.description || ''}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              rows={4}
              placeholder="Describe the responsibilities, required skills, and tasks for this role..."
              required
              disabled={loading}
              maxLength={500}
            />
            <div className="flex justify-between mt-1">
              <div className="text-xs text-gray-500">
                Detailed description of what this role entails
              </div>
              <div className="text-xs text-gray-500">
                {formData.description?.length || 0}/500
              </div>
            </div>
          </div>

          <div className="form-actions">
            <Button
              type="button"
              variant="secondary"
              onClick={() => {
                setIsModalOpen(false);
                resetForm();
              }}
              disabled={loading}
              className="flex-1"
            >
              Cancel
            </Button>
            <Button 
              type="submit" 
              variant="primary"
              disabled={!formData.name?.trim() || !formData.description?.trim() || loading}
              className="flex-1"
            >
              {loading ? (
                <span className="flex items-center justify-center gap-2">
                  <div className="spinner-button"></div>
                  {isEditMode ? 'Updating...' : 'Creating...'}
                </span>
              ) : (
                isEditMode ? '💾 Update Job Role' : '🚀 Create Job Role'
              )}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default JobRoleManagement;