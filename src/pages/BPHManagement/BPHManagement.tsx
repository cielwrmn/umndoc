import React, { useEffect, useState } from 'react'
import { useSelector } from 'react-redux'
import { RootState } from '../../utils/redux/store'
import { crewService, Crew } from '../../utils/firebase/services'
import Button from '../../components/Button'
import Modal from '../../components/Modal'
import Table from '../../components/Table'
import toast from 'react-hot-toast'
import './BPHManagement.scss'

const BPHManagement: React.FC = () => {
  const [bphMembers, setBphMembers] = useState<Crew[]>([]) // BPH untuk generation yang dipilih
  const [supervisors, setSupervisors] = useState<Crew[]>([]) // BPH Gen (X-1) yang supervise Gen X
  const [supervisedCrews, setSupervisedCrews] = useState<Crew[]>([]) // Crew di Gen (X+1) yang disupervisi
  const [currentGeneration, setCurrentGeneration] = useState<number>(10)
  const [selectedBatch, setSelectedBatch] = useState<string>('all')
  const [isSupervisionModalOpen, setIsSupervisionModalOpen] = useState(false)
  const [selectedBPH, setSelectedBPH] = useState<Crew | null>(null)
  
  const { crews } = useSelector((state: RootState) => state.crew)
  
  // Generate batch options (2017-2025)
  const batchOptions = Array.from({ length: 9 }, (_, i) => (2017 + i).toString())

  useEffect(() => {
    loadBPHData()
  }, [currentGeneration, selectedBatch, crews])

  const loadBPHData = async () => {
    try {
      // LOGIKA YANG BENAR berdasarkan data:
      // - generationNumber: generation crew-nya (Gen crew)
      // - bphGeneration: generation BPH-nya (Gen sebagai BPH)
      // - supervisedGeneration: gen yang disupervisi (bphGeneration + 1)
      
      console.log('Total crews:', crews.length)
      console.log('BPH crews:', crews.filter(c => c.isBPH).length)
      
      // 1. BPH Members untuk generation yang DIPILIH (currentGeneration)
      //    Ini adalah BPH yang bphGeneration-nya = currentGeneration
      let bphForCurrentGen = crews.filter(crew => 
        crew.isBPH === true && 
        crew.bphGeneration === currentGeneration
      )
      
      console.log('BPH for current gen', currentGeneration, ':', bphForCurrentGen.map(c => c.name))
      
      // Filter by batch
      if (selectedBatch !== 'all') {
        bphForCurrentGen = bphForCurrentGen.filter(crew => crew.batch === selectedBatch)
      }
      
      setBphMembers(bphForCurrentGen)
      
      // 2. SUPERVISORS untuk generation yang DIPILIH (currentGeneration)
      //    Ini adalah BPH dari Gen SEBELUMNYA yang supervise Gen SEKARANG
      //    Rumus: BPH Gen (X-1) → Supervise Gen X
      //    supervisedGeneration = currentGeneration
      const supervisorsForCurrentGen = crews.filter(crew => 
        crew.isBPH === true && 
        crew.supervisedGeneration === currentGeneration
      )
      
      console.log('Supervisors for current gen', currentGeneration, ':', supervisorsForCurrentGen.map(c => c.name))
      
      // Filter supervisors by batch
      const filteredSupervisors = selectedBatch !== 'all'
        ? supervisorsForCurrentGen.filter(crew => crew.batch === selectedBatch)
        : supervisorsForCurrentGen
      
      setSupervisors(filteredSupervisors)
      
      // 3. SUPERVISED CREWS untuk generation yang DISUPERVISI
      //    Ini adalah Crew di Gen yang DISUPERVISI oleh BPH Gen SEKARANG
      //    Rumus: BPH Gen X → Supervise Gen (X+1)
      //    Crew dengan generationNumber = currentGeneration + 1
      const supervisedGeneration = currentGeneration + 1
      const supervisedCrewsList = crews.filter(crew => {
        // Cari generation number dari crew (bukan BPH generation!)
        const crewGen = crew.generationNumber
        return crewGen === supervisedGeneration
      })
      
      console.log('Supervised crews for gen', supervisedGeneration, ':', supervisedCrewsList.map(c => c.name))
      
      // Filter supervised crews by batch
      const filteredSupervised = selectedBatch !== 'all'
        ? supervisedCrewsList.filter(crew => crew.batch === selectedBatch)
        : supervisedCrewsList
      
      setSupervisedCrews(filteredSupervised)
      
    } catch (error) {
      toast.error('Failed to load BPH data')
    }
  }

  // Helper untuk mendapatkan BPH yang supervise crew tertentu
  const getSupervisorForCrew = (crew: Crew) => {
    const crewGen = crew.generationNumber
    
    if (!crewGen) return null
    
    // Supervisor untuk crew adalah BPH Gen (crewGen - 1)
    // Karena BPH Gen X supervise Gen (X+1)
    // Jadi untuk crew Gen Y, supervisor-nya adalah BPH Gen (Y-1)
    const supervisorGen = crewGen - 1
    
    return crews.find(supervisor => 
      supervisor.isBPH === true && 
      supervisor.bphGeneration === supervisorGen
    )
  }

  // Helper untuk mendapatkan crew yang disupervisi oleh BPH tertentu
  const getCrewsSupervisedByBPH = (bph: Crew) => {
    if (!bph.bphGeneration) return []
    
    const supervisedGen = bph.bphGeneration + 1
    
    return crews.filter(crew => 
      crew.generationNumber === supervisedGen
    )
  }

  const handleOpenSupervision = (bph: Crew) => {
    setSelectedBPH(bph)
    setIsSupervisionModalOpen(true)
  }

  // Columns for BPH Members (BPH untuk generation yang dipilih)
  const bphColumns = [
    { key: 'name', header: 'Name', sortable: true },
    { key: 'batch', header: 'Angkatan', sortable: true },
    { 
      key: 'gen', 
      header: 'Crew Gen', 
      sortable: true,
      render: (value: string) => value || 'N/A'
    },
    { 
      key: 'bphGeneration', 
      header: 'BPH Gen', 
      sortable: true,
      render: (value: number) => `Gen ${value}`
    },
    { 
      key: 'role', 
      header: 'Role', 
      sortable: true,
      render: (value: string, row: Crew) => (
        <div>
          <span className="font-medium">{row.generationRole || value}</span>
          <p className="text-xs text-gray-500">Supervises: Gen {row.supervisedGeneration || 'N/A'}</p>
        </div>
      )
    },
    {
      key: 'totalAssignments',
      header: 'Assignments',
      sortable: true,
      render: (value: number) => (
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
          {value || 0}
        </span>
      )
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (value: any, row: Crew) => (
        <Button 
          size="sm" 
          onClick={() => handleOpenSupervision(row)}
        >
          View Details
        </Button>
      )
    }
  ]

  // Columns for Supervisors (BPH Gen sebelumnya yang supervise Gen sekarang)
  const supervisorColumns = [
    { key: 'name', header: 'Name', sortable: true },
    { key: 'batch', header: 'Angkatan', sortable: true },
    { 
      key: 'gen', 
      header: 'Crew Gen', 
      sortable: true,
      render: (value: string) => value || 'N/A'
    },
    { 
      key: 'bphGeneration', 
      header: 'BPH Gen', 
      sortable: true,
      render: (value: number) => `Gen ${value}`
    },
    { 
      key: 'role', 
      header: 'Role', 
      sortable: true,
      render: (value: string, row: Crew) => (
        <div className="flex flex-col">
          <span className="font-medium">{row.role}</span>
          <span className="text-xs text-gray-500">{row.generationRole}</span>
        </div>
      )
    },
    {
      key: 'supervisedGeneration',
      header: 'Supervises',
      sortable: true,
      render: (value: number) => (
        <div className="flex items-center gap-1">
          <span className="font-medium text-blue-600">Gen {value}</span>
          <span className="text-xs text-gray-500">(Current)</span>
        </div>
      )
    },
    {
      key: 'totalAssignments',
      header: 'Assignments',
      sortable: true,
      render: (value: number) => (
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
          {value || 0}
        </span>
      )
    }
  ]

  // Columns for Supervised Crews (Crew di Gen yang disupervisi oleh BPH Gen sekarang)
  const supervisedColumns = [
    { key: 'name', header: 'Name', sortable: true },
    { key: 'batch', header: 'Angkatan', sortable: true },
    { 
      key: 'gen', 
      header: 'Generation', 
      sortable: true,
      render: (value: string) => value || 'N/A'
    },
    { key: 'role', header: 'Role', sortable: true },
    {
      key: 'totalAssignments',
      header: 'Assignments',
      sortable: true,
      render: (value: number) => (
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
          {value || 0}
        </span>
      )
    },
    {
      key: 'supervisor',
      header: 'Supervisor',
      render: (value: any, row: Crew) => {
        const supervisor = getSupervisorForCrew(row)
        
        return supervisor ? (
          <div className="flex flex-col">
            <span className="font-medium">{supervisor.name}</span>
            <span className="text-xs text-gray-500">
              BPH Gen {supervisor.bphGeneration}
            </span>
          </div>
        ) : (
          <span className="text-gray-500 text-sm">No supervisor</span>
        )
      }
    }
  ]

  return (
    <div className="bph-management">
      <div className="page-header">
        <div>
          <h1 className="page-title">BPH Management</h1>
          <p className="page-subtitle">Manage BPH members and their supervision roles</p>
        </div>
      </div>

      {/* Current Generation Info */}
      <div className="current-gen-info mb-6 p-4 bg-gradient-to-r from-blue-50 to-purple-50 rounded-lg border border-blue-200">
        <div className="flex flex-col md:flex-row md:items-center justify-between">
          <div>
            <h2 className="text-xl font-bold text-gray-800">Viewing Generation {currentGeneration}</h2>
            <p className="text-gray-600">
              Showing BPH relationships for Generation {currentGeneration}
            </p>
          </div>
          <div className="mt-4 md:mt-0">
            <div className="flex items-center gap-4">
              <div className="text-center">
                <div className="text-sm text-gray-600">BPH Generation</div>
                <div className="text-2xl font-bold text-blue-600">Gen {currentGeneration}</div>
              </div>
              <div className="text-gray-400">→</div>
              <div className="text-center">
                <div className="text-sm text-gray-600">Supervises</div>
                <div className="text-2xl font-bold text-green-600">Gen {currentGeneration + 1}</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="filter-section mb-6 p-4 bg-white rounded-lg shadow">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Select Generation</label>
            <select
              className="w-full p-2 border rounded modal-cell"
              value={currentGeneration}
              onChange={(e) => setCurrentGeneration(parseInt(e.target.value))}
            >
              {Array.from({ length: 10 }, (_, i) => i + 1).map(gen => (
                <option key={gen} value={gen}>Generation {gen}</option>
              ))}
            </select>
            <p className="text-xs text-gray-500 mt-1">View BPH for this generation</p>
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Filter by Batch</label>
            <select
              className="w-full p-2 modal-cell border rounded"
              value={selectedBatch}
              onChange={(e) => setSelectedBatch(e.target.value)}
            >
              <option value="all">All Batches</option>
              {batchOptions.map(batch => (
                <option key={batch} value={batch}>{batch}</option>
              ))}
            </select>
          </div>
          
          <div className="flex items-end">
            <div className="bg-gray-50 p-3 rounded-lg border border-gray-200 w-full">
              <p className="text-sm text-gray-800 font-medium">Data Summary</p>
              <div className="flex gap-4 mt-1">
                <div className="text-center">
                  <div className="text-lg font-bold text-blue-600">{bphMembers.length}</div>
                  <div className="text-xs text-gray-600">BPH</div>
                </div>
                <div className="text-center">
                  <div className="text-lg font-bold text-yellow-600">{supervisors.length}</div>
                  <div className="text-xs text-gray-600">Supervisors</div>
                </div>
                <div className="text-center">
                  <div className="text-lg font-bold text-green-600">{supervisedCrews.length}</div>
                  <div className="text-xs text-gray-600">Crew</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Supervisors Section - BPH Gen (X-1) yang supervise Gen X */}
      <div className="section mb-8">
        <div className="section-header">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-yellow-100 rounded-full flex items-center justify-center">
              <span className="text-yellow-600">👑</span>
            </div>
            <div>
              <h2 className="section-title">Supervisors for Generation {currentGeneration}</h2>
              <p className="section-subtitle">
                BPH members from <span className="font-bold text-yellow-600">Generation {currentGeneration - 1}</span> who supervise this generation
              </p>
            </div>
          </div>
        </div>
        {supervisors.length > 0 ? (
          <Table columns={supervisorColumns} data={supervisors} />
        ) : (
          <div className="bg-gray-50 p-8 rounded-lg text-center">
            <div className="text-4xl mb-4">👑</div>
            <p className="text-gray-600 font-medium">No supervisors found for Generation {currentGeneration}</p>
            <p className="text-sm text-gray-500 mt-2">
              No BPH members from Generation {currentGeneration - 1} are supervising this generation
            </p>
          </div>
        )}
      </div>

      {/* BPH Members Section - BPH untuk Gen yang dipilih */}
      <div className="section mb-8">
        <div className="section-header">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
              <span className="text-blue-600">⭐</span>
            </div>
            <div>
              <h2 className="section-title">BPH Members - Generation {currentGeneration}</h2>
              <p className="section-subtitle">
                BPH members of <span className="font-bold text-blue-600">Generation {currentGeneration}</span> and their supervision roles
              </p>
            </div>
          </div>
        </div>
        {bphMembers.length > 0 ? (
          <>
            <Table columns={bphColumns} data={bphMembers} />
            <div className="mt-4 p-3 bg-blue-50 rounded-lg text-sm text-blue-800">
              <p className="font-medium">Note:</p>
              <p>These BPH members supervise crew members from <span className="font-bold">Generation {currentGeneration + 1}</span></p>
            </div>
          </>
        ) : (
          <div className="bg-gray-50 p-8 rounded-lg text-center">
            <div className="text-4xl mb-4">⭐</div>
            <p className="text-gray-600 font-medium">No BPH members found for Generation {currentGeneration}</p>
            <p className="text-sm text-gray-500 mt-2">
              No crew members are marked as BPH for this generation
            </p>
          </div>
        )}
      </div>

      {/* Supervised Crews Section - Crew di Gen yang disupervisi */}
      <div className="section">
        <div className="section-header">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center">
              <span className="text-green-600">👥</span>
            </div>
            <div>
              <h2 className="section-title">Crew Supervised by BPH Gen {currentGeneration}</h2>
              <p className="section-subtitle">
                Crew members from <span className="font-bold text-green-600">Generation {currentGeneration + 1}</span> supervised by BPH Gen {currentGeneration}
              </p>
            </div>
          </div>
        </div>
        {supervisedCrews.length > 0 ? (
          <>
            <Table columns={supervisedColumns} data={supervisedCrews} />
            <div className="mt-4 p-3 bg-green-50 rounded-lg text-sm text-green-800">
              <p>These crew members are supervised by BPH members from Generation {currentGeneration}</p>
            </div>
          </>
        ) : (
          <div className="bg-gray-50 p-8 rounded-lg text-center">
            <div className="text-4xl mb-4">👥</div>
            <p className="text-gray-600 font-medium">No supervised crew found</p>
            <p className="text-sm text-gray-500 mt-2">
              No crew members in Generation {currentGeneration + 1}
            </p>
          </div>
        )}
      </div>

      {/* Supervision Management Modal */}
      <Modal
        isOpen={isSupervisionModalOpen}
        onClose={() => {
          setIsSupervisionModalOpen(false)
          setSelectedBPH(null)
        }}
        title={`BPH Details - ${selectedBPH?.name}`}
        size="lg"
      >
        {selectedBPH && (
          <div className="space-y-4">
            <div className="bg-gradient-to-r from-blue-50 to-purple-50 p-4 rounded-lg border">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-gradient-to-r from-blue-200 to-purple-200 rounded-full flex items-center justify-center">
                  <span className="text-xl">⭐</span>
                </div>
                <div>
                  <h3 className="font-bold text-lg">{selectedBPH.name}</h3>
                  <div className="flex flex-wrap gap-2 mt-1">
                    <span className="px-2 py-1 bg-blue-100 text-blue-800 rounded-full text-xs font-medium">
                      Crew: {selectedBPH.gen}
                    </span>
                    <span className="px-2 py-1 bg-yellow-100 text-yellow-800 rounded-full text-xs font-medium">
                      BPH: Gen {selectedBPH.bphGeneration}
                    </span>
                    <span className="px-2 py-1 bg-green-100 text-green-800 rounded-full text-xs font-medium">
                      Supervises: Gen {selectedBPH.supervisedGeneration}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="bg-gray-50 p-3 rounded-lg">
                <p className="text-sm text-gray-600">Batch</p>
                <p className="font-medium">{selectedBPH.batch}</p>
              </div>
              <div className="bg-gray-50 p-3 rounded-lg">
                <p className="text-sm text-gray-600">Major</p>
                <p className="font-medium">{selectedBPH.major}</p>
              </div>
              <div className="bg-gray-50 p-3 rounded-lg">
                <p className="text-sm text-gray-600">BPH Role</p>
                <p className="font-medium">{selectedBPH.generationRole || 'N/A'}</p>
              </div>
              <div className="bg-gray-50 p-3 rounded-lg">
                <p className="text-sm text-gray-600">Total Assignments</p>
                <p className="font-medium">{selectedBPH.totalAssignments || 0}</p>
              </div>
            </div>

            <div className="pt-4 border-t">
              <h4 className="font-medium mb-2">Supervision Responsibilities</h4>
              <div className="bg-blue-50 p-3 rounded-lg">
                <p className="text-sm">
                  <span className="font-medium">{selectedBPH.name}</span> supervises crew members from{' '}
                  <span className="font-bold text-green-600">Generation {selectedBPH.supervisedGeneration}</span>
                </p>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-4">
              <Button
                variant="secondary"
                onClick={() => setIsSupervisionModalOpen(false)}
              >
                Close
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}

export default BPHManagement