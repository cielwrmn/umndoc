import React, { useEffect, useState } from 'react'
import { useSelector, useDispatch } from 'react-redux'
import { RootState } from '../../utils/redux/store'
import { setCrews, addCrew, updateCrew, deleteCrew } from '../../utils/redux/slice/crewSlice'
import {
  crewService,
  Crew,
  AssignmentHistory,
  convertToDate,
  assignmentService,
} from '../../utils/firebase/services'
import Button from '../../components/Button'
import Modal from '../../components/Modal'
import Table from '../../components/Table'
import toast from 'react-hot-toast'
import './CrewManagement.scss'
import { InputField } from 'components'
import * as XLSX from 'xlsx' // Import xlsx
// Pastikan di bagian import ada:
import { format } from 'date-fns'

interface ExportCrewBasicData {
  name: string
  studentId: string
  major: string
  batch: string
  gen: string
  role: string
  generationRole: string
  studentEmail: string
  personalEmail: string
  phone: string
  instagram: string
  address: string
  accountNumber: string
  birthPlace: string
  formattedBirthDate: string
  isBPH: boolean
  bphGeneration: string
  supervisedGeneration: string
  assignmentCount: number
}

// Interface untuk export data LENGKAP (dengan riwayat)
interface ExportCrewFullData {
  name: string
  studentId: string
  major: string
  batch: string
  gen: string
  role: string
  generationRole: string
  studentEmail: string
  personalEmail: string
  phone: string
  instagram: string
  address: string
  accountNumber: string
  birthPlace: string
  formattedBirthDate: string
  isBPH: boolean
  bphGeneration: string
  supervisedGeneration: string
  assignmentCount: number
  assignmentHistory: Array<{
    assignmentName: string
    startDate: string
    endDate: string
    jobRoles: string[]
    status: string
    createdAt: string
  }>
}

interface ExportCrewData {
  name: string
  studentId: string
  major: string
  batch: string
  gen: string
  role: string
  generationRole: string
  studentEmail: string
  personalEmail: string
  phone: string
  instagram: string
  address: string
  accountNumber: string
  birthPlace: string
  formattedBirthDate: string
  isBPH: boolean
  bphGeneration: string
  supervisedGeneration: string
  assignmentCount: number
  assignmentHistory: Array<{
    assignmentName: string
    startDate: string
    endDate: string
    jobRoles: string[]
    status: string
    createdAt: string
  }>
}

interface CrewWithAssignmentDetails extends Crew {
  assignmentHistoryDetails?: AssignmentHistory[]
  formattedBirthDate?: string
}

// Format date helper - perbaiki menggunakan convertToDate
const formatDate = (dateValue: any): string => {
  if (!dateValue) return '-'
  try {
    const date = convertToDate(dateValue) // Gunakan convertToDate
    if (!date) return '-'
    return format(date, 'dd/MM/yyyy')
  } catch {
    return '-'
  }
}

// Helper untuk convert DD/MM/YYYY ke Date object
const parseDate = (dateString: string): Date | null => {
  if (!dateString) return null

  // Jika format sudah YYYY-MM-DD (dari input type="date")
  if (dateString.includes('-')) {
    return new Date(dateString)
  }

  // Jika format DD/MM/YYYY
  if (dateString.includes('/')) {
    const parts = dateString.split('/')
    if (parts.length === 3) {
      const day = parseInt(parts[0], 10)
      const month = parseInt(parts[1], 10) - 1
      const year = parseInt(parts[2], 10)
      return new Date(year, month, day)
    }
  }

  return null
}

const CrewManagement: React.FC = () => {
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [isEditMode, setIsEditMode] = useState(false)
  const [selectedCrew, setSelectedCrew] = useState<Crew | null>(null)
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false)
  const [detailCrew, setDetailCrew] = useState<Crew | null>(null)
  const [assignmentHistory, setAssignmentHistory] = useState<AssignmentHistory[]>([])
  const [currentPage, setCurrentPage] = useState(1)
  const [itemsPerPage, setItemsPerPage] = useState(10)
  const [disableClose, setDisableClose] = useState(false) // <-- STATE BARU

  const [searchTerm, setSearchTerm] = useState('')
  // Filter state
  const [selectedGeneration, setSelectedGeneration] = useState<string>('all')
  const [selectedBatch, setSelectedBatch] = useState<string>('all')
  const [showBPHOnly, setShowBPHOnly] = useState<boolean>(false)
  const [loading, setLoading] = useState(false)

  // Form state
  const [formData, setFormData] = useState<Crew>({
    name: '',
    studentId: '',
    major: '',
    batch: '',
    instagram: '',
    address: '',
    accountNumber: '',
    phone: '',
    gen: '',
    studentEmail: '',
    personalEmail: '',
    role: 'Crew',
    generationRole: '',
    generationNumber: 1,
    isBPH: false,
    bphGeneration: null,
    supervisedGeneration: null,
    birthPlace: '',
    birthDate: null,
  })
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [exportLoading, setExportLoading] = useState(false) // Loading untuk export

  const { crews } = useSelector((state: RootState) => state.crew)
  const dispatch = useDispatch()

  // Format date helper
  const formatDate = (dateValue: any): string => {
    if (!dateValue) return '-'
    try {
      const date = new Date(dateValue)
      if (isNaN(date.getTime())) return '-'
      return format(date, 'dd/MM/yyyy')
    } catch {
      return '-'
    }
  }

  const handleCloseModal = () => {
    if (!disableClose) {
      setIsModalOpen(false)
      resetForm()
    } else {
      // Tampilkan konfirmasi jika user mencoba close
      if (
        window.confirm('You have unsaved changes. Are you sure you want to close without saving?')
      ) {
        setIsModalOpen(false)
        resetForm()
      }
    }
  }

  // Di CrewManagement.tsx, tambah useEffect untuk auto-sync
  useEffect(() => {
    // Auto-check and cleanup data inconsistency
    const checkDataConsistency = async () => {
      try {
        const crews = await crewService.getAllCrews()
        const assignments = await assignmentService.getAllAssignments()

        // Check for any crew with assignment history but totalAssignments = 0
        const inconsistentCrews = crews.filter(
          (crew) =>
            crew.assignmentHistory &&
            crew.assignmentHistory.length > 0 &&
            (crew.totalAssignments === 0 || crew.totalAssignments !== crew.assignmentHistory.length)
        )

        if (inconsistentCrews.length > 0) {
          console.log('Found inconsistent data, auto-fixing...')
          await assignmentService.cleanupOrphanedAssignmentHistory()
        }
      } catch (error) {
        console.error('Auto-sync error:', error)
      }
    }

    // Check on initial load
    checkDataConsistency()

    // Check every 5 minutes
    const interval = setInterval(checkDataConsistency, 5 * 60 * 1000)

    return () => clearInterval(interval)
  }, [])

  useEffect(() => {
    fetchCrews()
  }, [])

  useEffect(() => {
    // Prevent modal overlap
    if (isDetailModalOpen) {
      setIsModalOpen(false)
    }
  }, [isDetailModalOpen])

  useEffect(() => {
    // Prevent modal overlap
    if (isModalOpen) {
      setIsDetailModalOpen(false)
      setDetailCrew(null)
      setAssignmentHistory([])
    }
  }, [isModalOpen])

  const fetchCrews = async () => {
    setLoading(true)
    try {
      const data = await crewService.getAllCrews()
      dispatch(setCrews(data))
    } catch (error) {
      toast.error('Failed to fetch crews')
    } finally {
      setLoading(false)
    }
  }

  const exportAllCrewWithAssignmentHistory = async () => {
    if (crews.length === 0) {
      toast.error('No crew data to export')
      return
    }

    setExportLoading(true)
    try {
      // Create a new workbook
      const wb = XLSX.utils.book_new()

      // Export setiap crew ke sheet terpisah
      for (const crew of crews) {
        // Format birth date
        let formattedBirthDate = '-'
        if (crew.birthDate) {
          try {
            const date = convertToDate(crew.birthDate)
            if (date) {
              formattedBirthDate = format(date, 'dd/MM/yyyy')
            }
          } catch (error) {
            console.error('Error formatting birth date:', error)
          }
        }

        // Data utama crew
        const crewMainData = [
          [`DATA CREW: ${crew.name}`],
          ['Nama', crew.name || '-'],
          ['NIM', crew.studentId || '-'],
          ['Jurusan', crew.major || '-'],
          ['Angkatan', crew.batch || '-'],
          ['Gen', crew.gen || '-'],
          ['Role', crew.role || 'Crew'],
          ['Gen', crew.generationRole || '-'],
          ['Email Student', crew.studentEmail || '-'],
          ['Email Pribadi', crew.personalEmail || '-'],
          ['No. HP', crew.phone || '-'],
          ['Instagram', crew.instagram || '-'],
          ['Alamat', crew.address || '-'],
          ['No. Rekening', crew.accountNumber || '-'],
          ['Tempat Lahir', crew.birthPlace || '-'],
          ['Tanggal Lahir', formattedBirthDate],
          ['Status BPH', crew.isBPH ? 'Ya' : 'Tidak'],
          [
            'Generasi BPH',
            crew.bphGeneration !== undefined && crew.bphGeneration !== null
              ? String(crew.bphGeneration)
              : '-',
          ],
          [
            'Generasi yang Disupervisi',
            crew.supervisedGeneration !== undefined && crew.supervisedGeneration !== null
              ? String(crew.supervisedGeneration)
              : '-',
          ],
          ['Jumlah Total Penugasan', crew.totalAssignments || crew.assignmentHistory?.length || 0],
          [],
          ['RIWAYAT PENUGASAN'],
          [
            'No',
            'Nama Penugasan',
            'Tanggal Mulai',
            'Tanggal Selesai',
            'Role',
            'Status',
            'Tanggal Ditugaskan',
          ],
        ]

        // Format assignment history
        const assignmentData = (crew.assignmentHistory || []).map((assignment, index) => {
          let startDate = '-'
          let endDate = '-'
          let createdAt = '-'

          try {
            if (assignment.startDate) {
              const date = convertToDate(assignment.startDate)
              if (date) startDate = format(date, 'dd/MM/yyyy')
            }
            if (assignment.endDate) {
              const date = convertToDate(assignment.endDate)
              if (date) endDate = format(date, 'dd/MM/yyyy')
            }
            if (assignment.createdAt) {
              const date = convertToDate(assignment.createdAt)
              if (date) createdAt = format(date, 'dd/MM/yyyy HH:mm')
            }
          } catch (error) {
            console.error('Error formatting assignment dates:', error)
          }

          return [
            index + 1,
            assignment.assignmentName || '-',
            startDate,
            endDate,
            assignment.jobRoles?.join(', ') || '-',
            assignment.status || '-',
            createdAt,
          ]
        })

        // Gabungkan semua data
        const allData = [...crewMainData, ...assignmentData]

        // Create worksheet
        const ws = XLSX.utils.aoa_to_sheet(allData)

        // Set column widths
        const wscols = [
          { wch: 5 }, // No
          { wch: 30 }, // Nama Penugasan
          { wch: 15 }, // Tanggal Mulai
          { wch: 15 }, // Tanggal Selesai
          { wch: 25 }, // Peran
          { wch: 15 }, // Status
          { wch: 20 }, // Tanggal Ditugaskan
        ]
        ws['!cols'] = wscols

        // Create sheet name (max 31 characters)
        const sheetName = crew.name.substring(0, 30).replace(/[\\/*\[\]:?]/g, '_')

        // Add sheet to workbook
        XLSX.utils.book_append_sheet(wb, ws, sheetName)
      }

      // Generate filename
      const timestamp = format(new Date(), 'yyyyMMdd_HHmmss')
      const filename = `Data_Lengkap_Crew_UMN_DOC_${timestamp}.xlsx`

      // Export to Excel
      XLSX.writeFile(wb, filename)

      toast.success(`✅ Data lengkap ${crews.length} crew berhasil diexport ke ${filename}`)
    } catch (error) {
      console.error('Error exporting all crew with assignment history:', error)
      toast.error('❌ Gagal mengexport data lengkap crew')
    } finally {
      setExportLoading(false)
    }
  }

  const exportToExcel = async () => {
    if (crews.length === 0) {
      toast.error('No crew data to export')
      return
    }

    setExportLoading(true)
    try {
      // Prepare data for export (BASIC - tanpa riwayat)
      const exportData: ExportCrewBasicData[] = crews.map((crew) => {
        // Format assignment count
        const assignmentCount = crew.totalAssignments || crew.assignmentHistory?.length || 0

        // Format birth date
        let formattedBirthDate = '-'
        if (crew.birthDate) {
          try {
            const date = convertToDate(crew.birthDate)
            if (date) {
              formattedBirthDate = format(date, 'dd/MM/yyyy')
            }
          } catch (error) {
            console.error('Error formatting birth date:', error)
          }
        }

        return {
          name: crew.name || '-',
          studentId: crew.studentId || '-',
          major: crew.major || '-',
          batch: crew.batch || '-',
          gen: crew.gen || '-',
          role: crew.role || 'Crew',
          generationRole: crew.generationRole || '-',
          studentEmail: crew.studentEmail || '-',
          personalEmail: crew.personalEmail || '-',
          phone: crew.phone || '-',
          instagram: crew.instagram || '-',
          address: crew.address || '-',
          accountNumber: crew.accountNumber || '-',
          birthPlace: crew.birthPlace || '-',
          formattedBirthDate,
          isBPH: crew.isBPH || false,
          bphGeneration:
            crew.bphGeneration !== undefined && crew.bphGeneration !== null
              ? String(crew.bphGeneration)
              : '-',
          supervisedGeneration:
            crew.supervisedGeneration !== undefined && crew.supervisedGeneration !== null
              ? String(crew.supervisedGeneration)
              : '-',
          assignmentCount,
        }
      })

      // Create worksheet
      const ws = XLSX.utils.json_to_sheet(
        exportData.map((crew) => ({
          Nama: crew.name,
          NIM: crew.studentId,
          Jurusan: crew.major,
          Angkatan: crew.batch,
          Gen: crew.gen,
          Role: crew.role,
          'Role di Generasi': crew.generationRole,
          'Email Student': crew.studentEmail,
          'Email Personal': crew.personalEmail,
          'No. HP': crew.phone,
          Instagram: crew.instagram,
          Alamat: crew.address,
          'No. Rekening': crew.accountNumber,
          'Tempat Lahir': crew.birthPlace,
          'Tanggal Lahir': crew.formattedBirthDate,
          'Status BPH': crew.isBPH ? 'Ya' : 'Tidak',
          'Generasi BPH': crew.bphGeneration,
          'Generasi yang Disupervisi': crew.supervisedGeneration,
          'Jumlah Penugasan': crew.assignmentCount,
        }))
      )

      // Set column widths
      const wscols = [
        { wch: 25 }, // Nama
        { wch: 15 }, // NIM
        { wch: 20 }, // Jurusan
        { wch: 10 }, // Angkatan
        { wch: 5 }, // Gen
        { wch: 15 }, // Role
        { wch: 20 }, // Role di Generasi
        { wch: 25 }, // Email Student
        { wch: 25 }, // Email Personal
        { wch: 15 }, // No. HP
        { wch: 20 }, // Instagram
        { wch: 30 }, // Alamat
        { wch: 20 }, // No. Rekening
        { wch: 15 }, // Tempat Lahir
        { wch: 15 }, // Tanggal Lahir
        { wch: 10 }, // Status BPH
        { wch: 15 }, // Generasi BPH
        { wch: 20 }, // Generasi yang Disupervisi
        { wch: 15 }, // Jumlah Penugasan
      ]
      ws['!cols'] = wscols

      // Create workbook
      const wb = XLSX.utils.book_new()
      XLSX.utils.book_append_sheet(wb, ws, 'Data Crew')

      // Generate filename with timestamp
      const timestamp = format(new Date(), 'yyyyMMdd_HHmmss')
      const filename = `Data_Dasar_Crew_UMN_DOC_${timestamp}.xlsx`

      // Export to Excel
      XLSX.writeFile(wb, filename)

      toast.success(`✅ Data dasar ${crews.length} crew berhasil diexport ke ${filename}`)
    } catch (error) {
      console.error('Error exporting to Excel:', error)
      toast.error('❌ Gagal mengexport data ke Excel')
    } finally {
      setExportLoading(false)
    }
  }

  const exportCrewWithFullDetails = async (crew: Crew) => {
    try {
      // Format assignment history untuk data lengkap
      const formattedAssignmentHistory = (crew.assignmentHistory || []).map((assignment) => {
        let startDate = '-'
        let endDate = '-'
        let createdAt = '-'

        try {
          if (assignment.startDate) {
            const date = convertToDate(assignment.startDate)
            if (date) startDate = format(date, 'dd/MM/yyyy')
          }
          if (assignment.endDate) {
            const date = convertToDate(assignment.endDate)
            if (date) endDate = format(date, 'dd/MM/yyyy')
          }
          if (assignment.createdAt) {
            const date = convertToDate(assignment.createdAt)
            if (date) createdAt = format(date, 'dd/MM/yyyy HH:mm')
          }
        } catch (error) {
          console.error('Error formatting assignment dates:', error)
        }

        return {
          assignmentName: assignment.assignmentName || '-',
          startDate,
          endDate,
          jobRoles: assignment.jobRoles || [],
          status: assignment.status || '-',
          createdAt,
        }
      })

      // Format birth date
      let formattedBirthDate = '-'
      if (crew.birthDate) {
        try {
          const date = convertToDate(crew.birthDate)
          if (date) {
            formattedBirthDate = format(date, 'dd/MM/yyyy')
          }
        } catch (error) {
          console.error('Error formatting birth date:', error)
        }
      }

      // Data untuk export full (dengan assignmentHistory)
      const exportFullData: ExportCrewFullData = {
        name: crew.name || '-',
        studentId: crew.studentId || '-',
        major: crew.major || '-',
        batch: crew.batch || '-',
        gen: crew.gen || '-',
        role: crew.role || 'Crew',
        generationRole: crew.generationRole || '-',
        studentEmail: crew.studentEmail || '-',
        personalEmail: crew.personalEmail || '-',
        phone: crew.phone || '-',
        instagram: crew.instagram || '-',
        address: crew.address || '-',
        accountNumber: crew.accountNumber || '-',
        birthPlace: crew.birthPlace || '-',
        formattedBirthDate,
        isBPH: crew.isBPH || false,
        bphGeneration:
          crew.bphGeneration !== undefined && crew.bphGeneration !== null
            ? String(crew.bphGeneration)
            : '-',
        supervisedGeneration:
          crew.supervisedGeneration !== undefined && crew.supervisedGeneration !== null
            ? String(crew.supervisedGeneration)
            : '-',
        assignmentCount: crew.totalAssignments || crew.assignmentHistory?.length || 0,
        assignmentHistory: formattedAssignmentHistory,
      }

      // Data utama crew untuk Excel
      const crewMainData = [
        ['DATA UTAMA CREW', '', '', '', ''],
        ['Nama', exportFullData.name, '', '', ''],
        ['NIM', exportFullData.studentId, '', '', ''],
        ['Jurusan', exportFullData.major, '', '', ''],
        ['Angkatan', exportFullData.batch, '', '', ''],
        ['Gen', exportFullData.gen, '', '', ''],
        ['Role', exportFullData.role, '', '', ''],
        ['Role di Generasi', exportFullData.generationRole, '', '', ''],
        ['Email Student', exportFullData.studentEmail, '', '', ''],
        ['Email Personal', exportFullData.personalEmail, '', '', ''],
        ['No. HP', exportFullData.phone, '', '', ''],
        ['Instagram', exportFullData.instagram, '', '', ''],
        ['Alamat', exportFullData.address, '', '', ''],
        ['No. Rekening', exportFullData.accountNumber, '', '', ''],
        ['Tempat Lahir', exportFullData.birthPlace, '', '', ''],
        ['Tanggal Lahir', exportFullData.formattedBirthDate, '', '', ''],
        ['Status BPH', exportFullData.isBPH ? 'Ya' : 'Tidak', '', '', ''],
        ['Generasi BPH', exportFullData.bphGeneration, '', '', ''],
        ['Generasi yang Disupervisi', exportFullData.supervisedGeneration, '', '', ''],
        ['Jumlah Total Penugasan', exportFullData.assignmentCount, '', '', ''],
        ['', '', '', '', ''],
        ['RIWAYAT PENUGASAN', '', '', '', ''],
        [
          'No',
          'Nama Penugasan',
          'Tanggal Mulai',
          'Tanggal Selesai',
          'Peran',
          'Status',
          'Tanggal Ditugaskan',
        ],
      ]

      // Data riwayat penugasan
      const assignmentData = exportFullData.assignmentHistory.map((assignment, index) => [
        index + 1,
        assignment.assignmentName,
        assignment.startDate,
        assignment.endDate,
        assignment.jobRoles.join(', '),
        assignment.status,
        assignment.createdAt,
      ])

      // Gabungkan semua data
      const allData = [...crewMainData, ...assignmentData]

      // Create worksheet
      const ws = XLSX.utils.aoa_to_sheet(allData)

      // Set column widths
      const wscols = [
        { wch: 5 }, // No
        { wch: 30 }, // Nama Penugasan
        { wch: 15 }, // Tanggal Mulai
        { wch: 15 }, // Tanggal Selesai
        { wch: 25 }, // Peran
        { wch: 15 }, // Status
        { wch: 20 }, // Tanggal Ditugaskan
      ]
      ws['!cols'] = wscols

      // Merge cells untuk judul
      ws['!merges'] = [
        { s: { r: 0, c: 0 }, e: { r: 0, c: 4 } },
        { s: { r: crewMainData.length - 1, c: 0 }, e: { r: crewMainData.length - 1, c: 6 } },
      ]

      // Create workbook
      const wb = XLSX.utils.book_new()
      XLSX.utils.book_append_sheet(wb, ws, 'Detail Crew')

      // Generate filename
      const crewName = crew.name.replace(/[^a-zA-Z0-9]/g, '_')
      const currentDate = format(new Date(), 'yyyyMMdd')
      const filename = `Detail_Lengkap_Crew_${crewName}_${currentDate}.xlsx`

      // Export to Excel
      XLSX.writeFile(wb, filename)

      toast.success(`✅ Detail lengkap crew ${crew.name} berhasil diexport`)
    } catch (error) {
      console.error('Error exporting crew details with assignment history:', error)
      toast.error('❌ Gagal mengexport detail lengkap crew')
    }
  }

  // Filter crews berdasarkan filter
  const filteredCrews = crews.filter((crew) => {
    // Filter berdasarkan search term
    const searchFilter =
      searchTerm.trim() === '' ||
      crew.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (crew.studentId && crew.studentId.toLowerCase().includes(searchTerm.toLowerCase())) ||
      crew.major.toLowerCase().includes(searchTerm.toLowerCase()) ||
      crew.gen.toLowerCase().includes(searchTerm.toLowerCase()) ||
      crew.batch.toLowerCase().includes(searchTerm.toLowerCase())

    if (!searchFilter) return false
    if (selectedGeneration !== 'all' && crew.gen !== selectedGeneration) return false
    if (selectedBatch !== 'all' && crew.batch !== selectedBatch) return false
    if (showBPHOnly && !crew.isBPH) return false
    return true
  })

  useEffect(() => {
    // Reset ke halaman 1 ketika items per page berubah
    setCurrentPage(1)
  }, [itemsPerPage])

  // Handle page change
  const handlePageChange = (page: number) => {
    setCurrentPage(page)
  }

  // Handle items per page change
  const handleItemsPerPageChange = (value: number) => {
    setItemsPerPage(value)
    setCurrentPage(1) // Reset to first page
  }

  const handleViewAssignmentHistory = async (crew: Crew) => {
    try {
      setDetailCrew(crew)

      // Fetch assignment history terpisah
      const assignments = await crewService.getAssignmentsByCrewId(crew.id || '')
      const history = assignments.map((ass) => ({
        assignmentId: ass.id || '',
        assignmentName: ass.name,
        startDate: ass.startDate,
        endDate: ass.endDate,
        jobRoles: ass.jobRoles || [],
        status: ass.status,
        createdAt: ass.createdAt || new Date(),
      }))

      setAssignmentHistory(history)
      setIsDetailModalOpen(true)
    } catch (error) {
      toast.error('Failed to load assignment history')
    }
  }

  const handleEditCrew = (crew: Crew) => {
    // Reset assignment history
    setAssignmentHistory([])
    setDetailCrew(null)

    // Set form data untuk edit
    setSelectedCrew(crew)
    setFormData({
      name: crew.name || '',
      studentId: crew.studentId || '',
      major: crew.major || '',
      batch: crew.batch || '',
      instagram: crew.instagram || '',
      address: crew.address || '',
      accountNumber: crew.accountNumber || '',
      phone: crew.phone || '',
      gen: crew.gen || '',
      studentEmail: crew.studentEmail || '',
      personalEmail: crew.personalEmail || '',
      role: crew.role || 'BPH',
      generationRole: crew.generationRole || '',
      generationNumber: crew.generationNumber || 1,
      isBPH: crew.isBPH || false,
      bphGeneration: crew.bphGeneration,
      supervisedGeneration: crew.supervisedGeneration,
    })
    setIsEditMode(true)
    setIsModalOpen(true)
  }

  const handleViewDetails = async (crew: Crew) => {
    try {
      // Fetch assignment details jika belum ada
      if (!crew.assignmentHistory) {
        const assignments = await crewService.getAssignmentsByCrewId(crew.id || '')
        crew.assignmentHistory = assignments.map((ass) => ({
          assignmentId: ass.id || '',
          assignmentName: ass.name,
          startDate: ass.startDate,
          endDate: ass.endDate,
          jobRoles: ass.jobRoles || [],
          status: ass.status,
          createdAt: ass.createdAt || new Date(),
        }))
      }

      setDetailCrew(crew)
      setIsDetailModalOpen(true)
    } catch (error) {
      toast.error('Failed to load crew details')
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setDisableClose(true) // Disable close saat submitting
    setLoading(true)
    
    try {
      // Auto-calculate generation number from gen string
      const genNum = formData.gen.toLowerCase().includes('gen')
        ? parseInt(formData.gen.replace(/[^0-9]/g, '')) || 1
        : 1

      // Prepare data for Firebase - convert undefined to null
      const updatedFormData: any = {
        ...formData,
        generationNumber: genNum,
        isBPH: formData.isBPH || false,
        // Set bphGeneration only if isBPH is true
        bphGeneration: formData.isBPH ? formData.bphGeneration || null : null,
        // Set supervisedGeneration only if isBPH is true
        supervisedGeneration:
          formData.isBPH && formData.bphGeneration ? formData.bphGeneration + 1 : null,
      }

      // Remove undefined values completely
      Object.keys(updatedFormData).forEach((key) => {
        if (updatedFormData[key] === undefined) {
          delete updatedFormData[key]
        }
      })

      if (isEditMode && selectedCrew?.id) {
        await crewService.updateCrew(selectedCrew.id, updatedFormData)
        dispatch(updateCrew({ ...updatedFormData, id: selectedCrew.id }))
        toast.success('Crew updated successfully')
      } else {
        const id = await crewService.addCrew(updatedFormData)
        dispatch(addCrew({ ...updatedFormData, id }))
        toast.success('Crew added successfully')
      }

      setIsModalOpen(false)
      resetForm()
      fetchCrews()
    } catch (error: any) {
      console.log('Error details:', error)
      toast.error(`Failed to save crew: ${error.message || 'Unknown error'}`)
    }
  }

  const handleEdit = (crew: Crew) => {
    // Tutup detail modal jika sedang terbuka
    if (isDetailModalOpen) {
      setIsDetailModalOpen(false)
      setDetailCrew(null)
      setAssignmentHistory([])
    }

    // Set form data untuk edit
    setSelectedCrew(crew)

    // Format data untuk form, convert undefined to null
    const formCrewData = {
      name: crew.name || '',
      studentId: crew.studentId || '',
      major: crew.major || '',
      batch: crew.batch || '',
      instagram: crew.instagram || '',
      address: crew.address || '',
      accountNumber: crew.accountNumber || '',
      phone: crew.phone || '',
      gen: crew.gen || '',
      studentEmail: crew.studentEmail || '',
      personalEmail: crew.personalEmail || '',
      role: crew.role || 'Crew',
      generationRole: crew.generationRole || '',
      generationNumber: crew.generationNumber || 1,
      isBPH: crew.isBPH || false,
      bphGeneration: crew.bphGeneration || null,
      supervisedGeneration: crew.supervisedGeneration || null,
      // TAMBAHAN BARU
      birthPlace: crew.birthPlace || '',
      birthDate: crew.birthDate || null,
    }

    setFormData(formCrewData)
    setIsEditMode(true)

    // Buka modal edit dengan sedikit delay untuk animasi
    setTimeout(() => {
      setIsModalOpen(true)
    }, 150)
  }

  const handleDelete = async (id: string) => {
    if (window.confirm('Are you sure you want to delete this crew?')) {
      try {
        await crewService.deleteCrew(id)
        dispatch(deleteCrew(id))
        toast.success('Crew deleted successfully')
        fetchCrews()
      } catch (error) {
        toast.error('Failed to delete crew')
      }
    }
  }

  const resetForm = () => {
    setFormData({
      name: '',
      studentId: '',
      major: '',
      batch: '',
      instagram: '',
      address: '',
      accountNumber: '',
      phone: '',
      gen: '',
      studentEmail: '',
      personalEmail: '',
      role: 'Crew',
      generationRole: '',
      generationNumber: 1,
      isBPH: false,
      bphGeneration: null,
      supervisedGeneration: null,
      // TAMBAHAN BARU
      birthPlace: '',
      birthDate: null,
    })
    setIsEditMode(false)
    setSelectedCrew(null)
  }

  // Generate batch options (2017-2025)
  const batchOptions = Array.from({ length: 9 }, (_, i) => (2017 + i).toString())

  const columns = [
    { key: 'name', header: 'Nama', sortable: true },
    { key: 'major', header: 'Jurusan', sortable: true },
    { key: 'batch', header: 'Angkatan', sortable: true },
    { key: 'gen', header: 'Gen', sortable: true },
    // { key: 'birthDate', header: 'Tanggal Lahir', sortable: true },
    {
      key: 'birthDate',
      header: 'Birth Date',
      sortable: true,
      render: (value: any, row: Crew) => <span className='font-medium'>{formatDate(value)}</span>,
    },
    {
      key: 'role',
      header: 'Role',
      sortable: true,
      render: (value: string, row: Crew) => (
        <div className='flex items-center gap-1'>
          <span>{value}</span>
          {row.isBPH && (
            <span className='inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800'>
              BPH Gen {row.bphGeneration}
            </span>
          )}
        </div>
      ),
    },
    {
      key: 'totalAssignments',
      header: 'Assignments',
      sortable: true,
      render: (value: number, row: Crew) => (
        <button
          onClick={(e) => {
            e.stopPropagation()
            handleViewAssignmentHistory(row)
          }}
          className='inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800 hover:bg-blue-200 transition'
        >
          {value || 0} Assignments
        </button>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (value: any, row: Crew) => (
        <div className='action-buttons'>
          <Button size='sm' onClick={() => handleEdit(row)}>
            Edit
          </Button>
          <Button size='sm' variant='danger' onClick={() => handleDelete(row.id!)}>
            Delete
          </Button>
          <Button
            size='sm'
            // variant="primary-outline"
            onClick={() => exportCrewWithFullDetails(row)}
            // title="Export detail dengan riwayat penugasan"
          >
            <svg
              xmlns='http://www.w3.org/2000/svg'
              className='h-4 w-4 inline mr-1'
              fill='none'
              viewBox='0 0 24 24'
              stroke='currentColor'
            >
              <path
                strokeLinecap='round'
                strokeLinejoin='round'
                strokeWidth={2}
                d='M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z'
              />
            </svg>
            Export Detail
          </Button>
        </div>
      ),
    },
  ]

  return (
    <div className='crew-management'>
      <div className='page-header'>
        <div>
          <h1 className='page-title'>Crew Management</h1>
          <p className='page-subtitle'>Manage crew member information</p>
        </div>
        <Button onClick={() => setIsModalOpen(true)}>Add New Crew</Button>
      </div>

      <div className='search-export-section mb-6'>
        <div className='flex flex-col md:flex-row md:items-center justify-between gap-4'>
          <div className='flex flex-wrap gap-2'>
            {/* Export All Simple */}
            <Button
              onClick={exportToExcel}
              // variant="success-outline"
              disabled={exportLoading || crews.length === 0}
              className='flex items-center'
              size='sm'
              // title="Export data dasar crew (tanpa riwayat penugasan)"
            >
              {exportLoading ? (
                <>
                  <div className='spinner-small mr-2'></div>
                  Exporting...
                </>
              ) : (
                <>
                  <svg
                    xmlns='http://www.w3.org/2000/svg'
                    className='h-4 w-4 mr-1'
                    fill='none'
                    viewBox='0 0 24 24'
                    stroke='currentColor'
                  >
                    <path
                      strokeLinecap='round'
                      strokeLinejoin='round'
                      strokeWidth={2}
                      d='M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z'
                    />
                  </svg>
                  Export Data Dasar
                </>
              )}
            </Button>

            {/* Export All With Assignment History */}
            <Button
              onClick={exportAllCrewWithAssignmentHistory}
              variant='success'
              disabled={exportLoading || crews.length === 0}
              className='flex items-center'
              size='sm'
              // title="Export data lengkap dengan riwayat penugasan"
            >
              {exportLoading ? (
                <>
                  <div className='spinner-small mr-2'></div>
                  Exporting...
                </>
              ) : (
                <>
                  <svg
                    xmlns='http://www.w3.org/2000/svg'
                    className='h-4 w-4 mr-1'
                    fill='none'
                    viewBox='0 0 24 24'
                    stroke='currentColor'
                  >
                    <path
                      strokeLinecap='round'
                      strokeLinejoin='round'
                      strokeWidth={2}
                      d='M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2'
                    />
                  </svg>
                  Export Lengkap
                </>
              )}
            </Button>
          </div>
        </div>
      </div>

      {/* Filter Section */}
      <div className='filter-section mb-4 p-4 bg-white rounded-lg shadow'>
        <div className='grid grid-cols-1 md:grid-cols-4 gap-4'>
          <div>
            <label className='block text-sm font-medium text-gray-700 mb-1'>Generation</label>
            <select
              className='w-full p-2 border rounded select-background'
              value={selectedGeneration}
              onChange={(e) => setSelectedGeneration(e.target.value)}
            >
              <option value='all'>All Generations</option>
              {Array.from({ length: 10 }, (_, i) => i + 1).map((gen) => (
                <option key={gen} value={`Gen ${gen}`}>
                  Gen {gen}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className='block text-sm font-medium text-gray-700 mb-1'>Batch</label>
            <select
              className='w-full p-2 border rounded select-background'
              value={selectedBatch}
              onChange={(e) => setSelectedBatch(e.target.value)}
            >
              <option value='all'>All Batches</option>
              {batchOptions.map((batch) => (
                <option key={batch} value={batch}>
                  {batch}
                </option>
              ))}
            </select>
          </div>

          <div className='flex items-end'>
            <label className='flex items-center space-x-2'>
              <input
                type='checkbox'
                checked={showBPHOnly}
                onChange={(e) => setShowBPHOnly(e.target.checked)}
                className='h-4 w-4 text-blue-600 rounded'
              />
              <span className='text-sm text-gray-700'>Show BPH Only</span>
            </label>
          </div>

          <div className='flex items-end'>
            <Button
              variant='secondary'
              size='sm'
              onClick={() => {
                setSelectedGeneration('all')
                setSelectedBatch('all')
                setShowBPHOnly(false)
              }}
            >
              Reset Filters
            </Button>
          </div>
        </div>
      </div>
      <div className='bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden'>
        <Table
          columns={columns}
          data={filteredCrews}
          pagination={true}
          itemsPerPage={itemsPerPage}
          currentPage={currentPage}
          onPageChange={handlePageChange}
          onItemsPerPageChange={setItemsPerPage} // TAMBAHKAN INI
          className='crews-table'
        />
      </div>
      {/* Add/Edit Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false)
          resetForm()
        }}
        title={isEditMode ? 'Edit Crew' : 'Add New Crew'}
        size='lg'
        closeOnOverlayClick={false}
      >
        <form onSubmit={handleSubmit} className='crew-form'>
          <div className='form-grid'>
            <InputField
              label='Full Name'
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              placeholder='Enter full name'
              required
            />

            <InputField
              label='NIM (Student ID)'
              value={formData.studentId}
              onChange={(e) => setFormData({ ...formData, studentId: e.target.value })}
              placeholder='Enter student ID'
              required
            />

            <InputField
              label='Major'
              value={formData.major}
              onChange={(e) => setFormData({ ...formData, major: e.target.value })}
              placeholder='e.g., Computer Science'
              required
            />

            <div className='form-group'>
              <label className='input-label'>Batch</label>
              <select
                className='input'
                value={formData.batch}
                onChange={(e) => setFormData({ ...formData, batch: e.target.value })}
                required
              >
                <option value=''>Select Batch</option>
                {batchOptions.map((batch) => (
                  <option key={batch} value={batch}>
                    {batch}
                  </option>
                ))}
              </select>
            </div>

            <div className='form-group'>
              <label className='input-label'>Generation</label>
              <select
                className='input'
                value={formData.gen}
                onChange={(e) => setFormData({ ...formData, gen: e.target.value })}
                required
              >
                <option value=''>Select Generation</option>
                {Array.from({ length: 10 }, (_, i) => i + 1).map((gen) => (
                  <option key={gen} value={`Gen ${gen}`}>
                    Gen {gen}
                  </option>
                ))}
              </select>
            </div>
            <InputField
              label='Birth Place'
              value={formData.birthPlace || ''}
              onChange={(e) => setFormData({ ...formData, birthPlace: e.target.value })}
              placeholder='e.g., Jakarta'
            />

            {/* TAMBAHAN: Tanggal Lahir */}
            <div className='form-group'>
              <label className='input-label'>Birth Date</label>
              <input
                type='date'
                className='input'
                value={(() => {
                  if (!formData.birthDate) return ''

                  if (typeof formData.birthDate === 'string') {
                    // Jika string, coba parse
                    const parsed = parseDate(formData.birthDate)
                    if (parsed) {
                      return parsed.toISOString().split('T')[0]
                    }
                    return formData.birthDate
                  }

                  if (formData.birthDate instanceof Date) {
                    return formData.birthDate.toISOString().split('T')[0]
                  }

                  // Jika Firebase Timestamp
                  if (
                    formData.birthDate &&
                    typeof formData.birthDate === 'object' &&
                    'toDate' in formData.birthDate
                  ) {
                    const date = (formData.birthDate as any).toDate()
                    if (date instanceof Date) {
                      return date.toISOString().split('T')[0]
                    }
                  }

                  return ''
                })()}
                onChange={(e) => {
                  const dateValue = e.target.value
                  setFormData({
                    ...formData,
                    birthDate: dateValue ? new Date(dateValue) : null,
                  })
                }}
              />
            </div>

            <InputField
              label='Student Email'
              type='email'
              value={formData.studentEmail}
              onChange={(e) => setFormData({ ...formData, studentEmail: e.target.value })}
              placeholder='student@umn.ac.id'
              required
            />

            <InputField
              label='Personal Email'
              type='email'
              value={formData.personalEmail}
              onChange={(e) => setFormData({ ...formData, personalEmail: e.target.value })}
              placeholder='personal@gmail.com'
            />

            <InputField
              label='Phone Number'
              type='tel'
              value={formData.phone}
              onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
              placeholder='0812-3456-7890'
              required
            />

            <InputField
              label='Instagram'
              value={formData.instagram}
              onChange={(e) => setFormData({ ...formData, instagram: e.target.value })}
              placeholder='@username'
            />

            <InputField
              label='Address'
              value={formData.address}
              onChange={(e) => setFormData({ ...formData, address: e.target.value })}
              placeholder='Full address'
            />

            <InputField
              label='Account Number'
              value={formData.accountNumber}
              onChange={(e) => setFormData({ ...formData, accountNumber: e.target.value })}
              placeholder='Bank account number'
            />

            <div className='form-group'>
              <label className='input-label'>Role</label>
              <select
                className='input'
                value={formData.role}
                onChange={(e) => setFormData({ ...formData, role: e.target.value as any })}
                required
              >
                {/* <option value='BPH'>BPH</option> */}
                {/* <option value='Supervisor'>Supervisor</option> */}
                {/* <option value='Coordinator'>Coordinator</option> */}
                <option value='Coordinator'>Crew</option>
              </select>
            </div>

            <div className='form-group'>
              <label className='input-label flex items-center space-x-2'>
                <input
                  type='checkbox'
                  checked={formData.isBPH || false}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      isBPH: e.target.checked,
                      bphGeneration: e.target.checked ? formData.bphGeneration || 10 : undefined,
                    })
                  }
                  className='h-4 w-4 text-blue-600 rounded'
                />
                <span>Is BPH Member</span>
              </label>
            </div>

            {formData.isBPH && (
              <div className='form-group'>
                <label className='input-label'>BPH Generation</label>
                <select
                  className='input'
                  value={formData.bphGeneration || 10}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      bphGeneration: parseInt(e.target.value),
                      supervisedGeneration: parseInt(e.target.value) + 1,
                    })
                  }
                >
                  {Array.from({ length: 10 }, (_, i) => i + 1).map((gen) => (
                    <option key={gen} value={gen}>
                      Gen {gen}
                    </option>
                  ))}
                </select>
                <p className='text-xs text-gray-500 mt-1'>
                  Supervises: Gen {formData.bphGeneration ? formData.bphGeneration + 1 : 11}
                </p>
              </div>
            )}

            <InputField
              label='Generation Role'
              value={formData.generationRole}
              onChange={(e) => setFormData({ ...formData, generationRole: e.target.value })}
              placeholder='e.g., BPH Gen 5, Supervisor Gen 4'
            />
          </div>

          <div className='form-actions'>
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
                !formData.major ||
                !formData.batch ||
                !formData.gen ||
                !formData.studentEmail ||
                !formData.phone
              }
            >
              {isEditMode ? 'Update Crew' : 'Add Crew'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Crew Detail Modal */}
      <Modal
        isOpen={isDetailModalOpen}
        onClose={() => {
          setIsDetailModalOpen(false)
          setDetailCrew(null)
          setAssignmentHistory([])
        }}
        title={`${detailCrew?.name || 'Crew'} Details`}
        size='xl'
        closeOnOverlayClick={false}
      >
        {detailCrew && (
          <div className='space-y-6'>
            {/* Personal Information */}
            <div>
              <h3 className='text-lg font-semibold mb-3 pb-2 border-b'>Personal Information</h3>
              <div className='grid grid-cols-1 md:grid-cols-2 gap-4'>
                <div>
                  <label className='text-sm text-gray-500'>NIM</label>
                  <p className='font-medium'>{detailCrew.studentId}</p>
                </div>
                <div>
                  <label className='text-sm text-gray-500'>Major</label>
                  <p className='font-medium'>{detailCrew.major}</p>
                </div>
                <div>
                  <label className='text-sm text-gray-500'>Batch</label>
                  <p className='font-medium'>{detailCrew.batch}</p>
                </div>
                <div>
                  <label className='text-sm text-gray-500'>Generation</label>
                  <p className='font-medium'>{detailCrew.gen}</p>
                </div>
                {detailCrew.birthPlace && (
                  <div>
                    <label className='text-sm text-gray-500'>Birth Place</label>
                    <p className='font-medium'>{detailCrew.birthPlace}</p>
                  </div>
                )}
                {detailCrew.birthDate && (
                  <div>
                    <label className='text-sm text-gray-500'>Birth Date</label>
                    <p className='font-medium'>
                      {detailCrew.birthDate instanceof Date
                        ? detailCrew.birthDate.toLocaleDateString('id-ID', {
                            day: 'numeric',
                            month: 'long',
                            year: 'numeric',
                          })
                        : typeof detailCrew.birthDate === 'string'
                        ? new Date(detailCrew.birthDate).toLocaleDateString('id-ID', {
                            day: 'numeric',
                            month: 'long',
                            year: 'numeric',
                          })
                        : convertToDate(detailCrew.birthDate)?.toLocaleDateString('id-ID', {
                            day: 'numeric',
                            month: 'long',
                            year: 'numeric',
                          }) || '-'}
                    </p>
                  </div>
                )}
                <div>
                  <label className='text-sm text-gray-500'>Role</label>
                  <div className='flex items-center gap-2'>
                    <span className='font-medium'>{detailCrew.role}</span>
                    {detailCrew.isBPH && (
                      <span className='inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800'>
                        BPH Gen {detailCrew.bphGeneration}
                      </span>
                    )}
                  </div>
                </div>
                <div>
                  <label className='text-sm text-gray-500'>Contact</label>
                  <p className='font-medium'>{detailCrew.phone}</p>
                </div>
              </div>
            </div>

            {/* Assignment Summary */}
            <div>
              <h3 className='text-lg font-semibold mb-3 pb-2 border-b'>Assignments Summary</h3>
              <div className='bg-blue-50 p-4 rounded-lg'>
                <div className='flex items-center justify-between'>
                  <div>
                    <p className='text-sm text-blue-700'>Total Assignments</p>
                    <p className='text-3xl font-bold text-blue-900'>
                      {detailCrew.totalAssignments || 0}
                    </p>
                  </div>
                  <div className='text-right'>
                    <p className='text-sm text-blue-700'>Current Role</p>
                    <p className='text-lg font-semibold text-blue-900'>{detailCrew.role}</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Assignment History */}
            <div>
              <h3 className='text-lg font-semibold mb-3 pb-2 border-b'>Assignment History</h3>
              {detailCrew.assignmentHistory && detailCrew.assignmentHistory.length > 0 ? (
                <div className='space-y-3'>
                  {detailCrew.assignmentHistory.map((assignment, index) => {
                    // Helper function to convert Timestamp to Date
                    const convertTimestampToDate = (timestamp: any): Date => {
                      if (timestamp?.toDate && typeof timestamp.toDate === 'function') {
                        return timestamp.toDate()
                      }
                      if (timestamp instanceof Date) {
                        return timestamp
                      }
                      if (typeof timestamp === 'string') {
                        return new Date(timestamp)
                      }
                      return new Date()
                    }

                    const startDate = convertTimestampToDate(assignment.startDate)
                    const endDate = convertTimestampToDate(assignment.endDate)

                    return (
                      <div key={index} className='border rounded-lg p-4 hover:bg-gray-50'>
                        <div className='flex justify-between items-start'>
                          <div>
                            <h4 className='font-medium text-gray-900'>
                              {assignment.assignmentName}
                            </h4>
                            <div className='flex flex-wrap gap-2 mt-2'>
                              {assignment.jobRoles.map((role, idx) => (
                                <span
                                  key={idx}
                                  className='inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-800'
                                >
                                  {role}
                                </span>
                              ))}
                            </div>
                            <div className='mt-2 text-sm text-gray-600'>
                              <span>
                                {startDate.toLocaleDateString('id-ID', {
                                  day: 'numeric',
                                  month: 'short',
                                  year: 'numeric',
                                })}
                              </span>
                              {endDate && (
                                <>
                                  <span className='mx-2'>–</span>
                                  <span>
                                    {endDate.toLocaleDateString('id-ID', {
                                      day: 'numeric',
                                      month: 'short',
                                      year: 'numeric',
                                    })}
                                  </span>
                                </>
                              )}
                            </div>
                          </div>
                          <div className='text-right'>
                            <span
                              className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium
                  ${
                    assignment.status === 'completed'
                      ? 'bg-green-100 text-green-800'
                      : assignment.status === 'pending'
                      ? 'bg-yellow-100 text-yellow-800'
                      : 'bg-red-100 text-red-800'
                  }`}
                            >
                              {assignment.status}
                            </span>
                          </div>
                        </div>
                      </div>
                    )
                  })}
                </div>
              ) : (
                <div className='text-center py-8 text-gray-500'>
                  <p>No assignment history found</p>
                </div>
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}

export default CrewManagement
