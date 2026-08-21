import {
  collection,
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
  getDocs,
  getDoc,
  query,
  where,
  orderBy,
  Timestamp,
  arrayUnion,
  writeBatch,
} from 'firebase/firestore'
import { db } from './config'
import { sha256 } from 'js-sha256'

export interface Crew {
  id?: string
  name: string
  studentId: string
  major: string
  batch: string
  instagram: string
  address: string
  accountNumber: string
  phone: string
  gen: string
  studentEmail: string
  personalEmail: string
  role: 'BPH' | 'Supervisor' | 'Coordinator' | 'Crew'
  generationRole: string
  generationNumber?: number
  isBPH?: boolean
  bphGeneration?: number | null
  supervisedGeneration?: number | null
  // TAMBAHAN BARU: Tempat Tanggal Lahir
  birthPlace?: string
  birthDate?: string | Date | Timestamp | null
  // =====================
  assignmentHistory?: AssignmentHistory[]
  totalAssignments?: number
  createdAt?: Date | Timestamp
}

export interface AssignmentHistory {
  assignmentId: string
  assignmentName: string
  startDate: Date | Timestamp
  endDate: Date | Timestamp
  jobRoles: string[]
  status: string
  createdAt: Date | Timestamp
}

export interface JobRole {
  id?: string
  name: string
  description: string
  createdAt?: Date | Timestamp
}

export interface Assignment {
  id?: string
  name: string
  startDate: Date | Timestamp
  endDate: Date | Timestamp
  jobRoles: string[]
  crewIds: string[]
  crewDetails?: Crew[]
  status: 'pending' | 'completed' | 'cancelled'
  description?: string | null; // Tambah null
  location?: string | null; // Tambah null
  createdAt?: Date | Timestamp
}

export interface User {
  id?: string
  crewId: string
  crewName: string
  role: 'BPH' | 'Supervisor' | 'Coordinator'
  username: string
  password: string
  email?: string
  isActive: boolean
  createdAt?: Date | Timestamp
}

export interface AuthState {
  token: string | null
  user: User | null
  expiry: number | null
}

// Helper untuk generate token sederhana (Base64)
export const generateToken = (username: string, userId: string): string => {
  const timestamp = Date.now()
  const data = {
    username,
    userId,
    timestamp,
    expiry: timestamp + 2 * 60 * 60 * 1000, // 2 jam
  }
  return btoa(JSON.stringify(data)) // Base64 encode
}

// Helper untuk validate token
export const validateToken = (token: string): boolean => {
  try {
    const decoded = JSON.parse(atob(token))
    return Date.now() < decoded.expiry
  } catch {
    return false
  }
}

// Helper untuk decode token
export const decodeToken = (
  token: string
): { username: string; userId: string; expiry: number } | null => {
  try {
    return JSON.parse(atob(token))
  } catch {
    return null
  }
}

// Helper untuk serialization
export const serializeData = (data: any): any => {
  if (!data) return data

  if (Array.isArray(data)) {
    return data.map((item) => serializeData(item))
  }

  if (typeof data === 'object' && data !== null) {
    // Jika Firebase Timestamp, convert ke ISO string
    if (data.toDate && typeof data.toDate === 'function') {
      return data.toDate().toISOString()
    }

    // Recursively serialize object
    const result: any = {}
    for (const key in data) {
      if (data.hasOwnProperty(key)) {
        result[key] = serializeData(data[key])
      }
    }
    return result
  }

  return data
}

// Helper untuk convert ke Date
export const convertToDate = (value: any): Date | null => {
  if (!value) return null

  // Jika sudah Date
  if (value instanceof Date) return value

  // Jika ISO string
  if (typeof value === 'string') {
    const date = new Date(value)
    return isNaN(date.getTime()) ? null : date
  }

  // Jika Firebase Timestamp
  if (value.toDate && typeof value.toDate === 'function') {
    return value.toDate()
  }

  // Jika number
  if (typeof value === 'number') {
    // Cek jika seconds (Firestore)
    if (value < 10000000000) {
      return new Date(value * 1000)
    }
    return new Date(value)
  }

  return null
}

// Helper untuk prepare data ke Firebase
export const prepareForFirestore = (data: any): any => {
  if (!data) return data

  if (Array.isArray(data)) {
    return data.map((item) => prepareForFirestore(item))
  }

  if (typeof data === 'object' && data !== null) {
    const result: any = {}
    for (const key in data) {
      if (data.hasOwnProperty(key)) {
        const value = data[key]

        // Convert Date ke Timestamp
        if (value instanceof Date) {
          result[key] = Timestamp.fromDate(value)
        } else if (
          (key.includes('date') ||
            key.includes('Date') ||
            key.includes('created') ||
            key.includes('updated')) &&
          typeof value === 'string'
        ) {
          const date = new Date(value)
          if (!isNaN(date.getTime())) {
            result[key] = Timestamp.fromDate(date)
          } else {
            result[key] = value
          }
        } else if (value === null) {
          result[key] = null; // Explicitly set null
        } else {
          result[key] = prepareForFirestore(value);
        }
      }
    }
    return result
  }

  return data
}

// Crew Services
export const crewService = {
  getAllCrews: async (): Promise<Crew[]> => {
    const querySnapshot = await getDocs(collection(db, 'data-crew'))
    return querySnapshot.docs.map(
      (doc) =>
        ({
          id: doc.id,
          ...serializeData(doc.data()),
        } as Crew)
    )
  },

  getCrewById: async (id: string): Promise<Crew | null> => {
    const docRef = doc(db, 'data-crew', id)
    const docSnap = await getDoc(docRef)
    return docSnap.exists() ? ({ id: docSnap.id, ...serializeData(docSnap.data()) } as Crew) : null
  },

  searchCrews: async (searchTerm: string): Promise<Crew[]> => {
    const crews = await crewService.getAllCrews()
    return crews.filter(
      (crew) =>
        crew.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        crew.studentId.toLowerCase().includes(searchTerm.toLowerCase())
    )
  },

  addCrew: async (crew: Omit<Crew, 'id'>): Promise<string> => {
    const docRef = await addDoc(collection(db, 'data-crew'), {
      ...prepareForFirestore(crew),
      assignmentHistory: [],
      totalAssignments: 0,
      createdAt: Timestamp.now(),
    })
    return docRef.id
  },

  updateCrew: async (id: string, crew: Partial<Crew>): Promise<void> => {
    const docRef = doc(db, 'data-crew', id)
    await updateDoc(docRef, prepareForFirestore(crew))
  },

  // Tambah assignment history ke crew
  addAssignmentToCrew: async (
    crewId: string,
    assignmentHistory: AssignmentHistory
  ): Promise<void> => {
    const docRef = doc(db, 'data-crew', crewId)
    await updateDoc(docRef, {
      assignmentHistory: arrayUnion(prepareForFirestore(assignmentHistory)),
      totalAssignments: arrayUnion.length, // Akan diupdate di service assignment
    })
  },

  getBPHMembers: async (): Promise<Crew[]> => {
    const crews = await crewService.getAllCrews()
    return crews.filter((crew) => crew.isBPH === true)
  },

  getCrewsByGeneration: async (generation: number): Promise<Crew[]> => {
    const crews = await crewService.getAllCrews()
    return crews.filter((crew) => {
      const crewGen =
        crew.generationNumber || (crew.gen ? parseInt(crew.gen.replace(/[^0-9]/g, '')) : 0)
      return crewGen === generation
    })
  },

  getCrewsByBatch: async (batch: string): Promise<Crew[]> => {
    const crews = await crewService.getAllCrews()
    return crews.filter((crew) => crew.batch === batch)
  },

  // Method untuk mendapatkan supervisi relationship
  getSupervisedCrews: async (bphCrewId: string): Promise<Crew[]> => {
    const bphCrew = await crewService.getCrewById(bphCrewId)
    if (!bphCrew || !bphCrew.isBPH || !bphCrew.bphGeneration) {
      return []
    }

    const supervisedGen = bphCrew.bphGeneration + 1
    const allCrews = await crewService.getAllCrews()

    return allCrews.filter((crew) => {
      const crewGen =
        crew.generationNumber || (crew.gen ? parseInt(crew.gen.replace(/[^0-9]/g, '')) : 0)
      return crewGen === supervisedGen
    })
  },

  // Tambah method ini untuk assignment history
  getAssignmentsByCrewId: async (crewId: string): Promise<Assignment[]> => {
    return assignmentService.getAssignmentsByCrewId(crewId)
  },

  // Update assignment history di crew
  updateCrewAssignmentHistory: async (crewIds: string[], assignment: Assignment): Promise<void> => {
    const batch = writeBatch(db)

    for (const crewId of crewIds) {
      const crewRef = doc(db, 'data-crew', crewId)
      const assignmentHistory: AssignmentHistory = {
        assignmentId: assignment.id!,
        assignmentName: assignment.name,
        startDate: assignment.startDate,
        endDate: assignment.endDate,
        jobRoles: assignment.jobRoles,
        status: assignment.status,
        createdAt: Timestamp.now(),
      }

      batch.update(crewRef, {
        assignmentHistory: arrayUnion(prepareForFirestore(assignmentHistory)),
      })
    }

    await batch.commit()
  },

  // Update total assignments count untuk semua crew
  updateCrewsTotalAssignments: async (): Promise<void> => {
    const crews = await crewService.getAllCrews()
    const assignments = await assignmentService.getAllAssignments()

    const batch = writeBatch(db)

    for (const crew of crews) {
      if (!crew.id) continue

      const crewAssignments = assignments.filter((a) => a.crewIds?.includes(crew.id!))

      const crewRef = doc(db, 'data-crew', crew.id)
      batch.update(crewRef, {
        totalAssignments: crewAssignments.length,
      })
    }

    await batch.commit()
  },

  deleteCrew: async (id: string): Promise<void> => {
    const docRef = doc(db, 'data-crew', id)
    await deleteDoc(docRef)
  },

  removeAssignmentFromAllCrews: async (assignmentId: string): Promise<void> => {
    try {
      const allCrews = await crewService.getAllCrews()
      const batch = writeBatch(db)

      for (const crew of allCrews) {
        if (!crew.id || !crew.assignmentHistory || crew.assignmentHistory.length === 0) {
          continue
        }

        // Filter out the deleted assignment
        const filteredHistory = crew.assignmentHistory.filter(
          (assignment) => assignment.assignmentId !== assignmentId
        )

        const crewRef = doc(db, 'data-crew', crew.id)
        batch.update(crewRef, {
          assignmentHistory: filteredHistory,
          totalAssignments: filteredHistory.length,
        })
      }

      await batch.commit()
    } catch (error) {
      console.error('Error removing assignment from crews:', error)
      throw error
    }
  },

  // Method untuk update total assignments count per crew
  recalculateTotalAssignments: async (crewId: string): Promise<void> => {
    try {
      const crew = await crewService.getCrewById(crewId)
      if (!crew || !crew.id) return

      // Get all assignments
      const allAssignments = await assignmentService.getAllAssignments()

      // Filter assignments that include this crew
      const crewAssignments = allAssignments.filter((assignment) =>
        assignment.crewIds?.includes(crew.id!)
      )

      const docRef = doc(db, 'data-crew', crew.id)
      await updateDoc(docRef, {
        totalAssignments: crewAssignments.length,
      })
    } catch (error) {
      console.error('Error recalculating total assignments:', error)
      throw error
    }
  },

  // Method untuk recalculate semua crew
  recalculateAllCrewsAssignments: async (): Promise<void> => {
    try {
      const allCrews = await crewService.getAllCrews()
      const allAssignments = await assignmentService.getAllAssignments()
      const batch = writeBatch(db)

      for (const crew of allCrews) {
        if (!crew.id) continue

        const crewAssignments = allAssignments.filter((assignment) =>
          assignment.crewIds?.includes(crew.id!)
        )

        const crewRef = doc(db, 'data-crew', crew.id)
        batch.update(crewRef, {
          totalAssignments: crewAssignments.length,
        })
      }

      await batch.commit()
    } catch (error) {
      console.error('Error recalculating all crews assignments:', error)
      throw error
    }
  },
}

// Job Role Services
export const jobRoleService = {
  getAllJobRoles: async (): Promise<JobRole[]> => {
    const querySnapshot = await getDocs(collection(db, 'job-role'))
    return querySnapshot.docs.map(
      (doc) =>
        ({
          id: doc.id,
          ...serializeData(doc.data()),
        } as JobRole)
    )
  },

  addJobRole: async (jobRole: Omit<JobRole, 'id'>): Promise<string> => {
    const docRef = await addDoc(collection(db, 'job-role'), {
      ...prepareForFirestore(jobRole),
      createdAt: Timestamp.now(),
    })
    return docRef.id
  },

  getJobRoleById: async (id: string): Promise<JobRole | null> => {
    try {
      if (!id || id.trim() === '') {
        console.warn('Empty ID provided to getJobRoleById');
        return null;
      }

      const docRef = doc(db, 'job-role', id);
      const docSnap = await getDoc(docRef);
      
      if (!docSnap.exists()) {
        console.warn(`Job role with ID ${id} does not exist`);
        return null;
      }
      
      return {
        id: docSnap.id,
        ...serializeData(docSnap.data())
      } as JobRole;
    } catch (error) {
      console.error('Error getting job role by ID:', error);
      throw error;
    }
  },

  updateJobRole: async (id: string, jobRole: Partial<JobRole>): Promise<void> => {
    try {
      // Validasi ID
      if (!id || id.trim() === '') {
        throw new Error('Job role ID is required');
      }

      const docRef = doc(db, 'job-role', id);
      
      // Cek dulu apakah document exist
      const docSnap = await getDoc(docRef);
      
      if (!docSnap.exists()) {
        // Document tidak ada, mungkin sudah dihapus
        console.warn(`Job role document with ID ${id} does not exist. It might have been deleted.`);
        throw new Error(`Job role with ID ${id} does not exist or has been deleted`);
      }

      // Hapus id dari data yang akan diupdate
      const { id: _, ...updateData } = jobRole;
      
      // Siapkan data untuk update
      const preparedData = prepareForFirestore(updateData);
      
      console.log('Updating job role:', { id, data: preparedData });
      
      await updateDoc(docRef, preparedData);
      
      console.log('Job role updated successfully');
    } catch (error) {
      console.error('Error updating job role:', error);
      throw error;
    }
  },


 deleteJobRole: async (id: string): Promise<void> => {
    try {
      if (!id || id.trim() === '') {
        throw new Error('Job role ID is required');
      }

      // Cek dulu apakah document exist
      const docRef = doc(db, 'job-role', id);
      const docSnap = await getDoc(docRef);
      
      if (!docSnap.exists()) {
        console.warn(`Job role with ID ${id} does not exist, nothing to delete`);
        return; // Tidak error, karena sudah tidak ada
      }

      await deleteDoc(docRef);
      console.log(`Job role with ID ${id} deleted successfully`);
    } catch (error) {
      console.error('Error deleting job role:', error);
      throw error;
    }
  },
}

// Assignment Services
export const assignmentService = {
  getAllAssignments: async (): Promise<Assignment[]> => {
    const querySnapshot = await getDocs(collection(db, 'data-penugasan'))
    const assignments = querySnapshot.docs.map(
      (doc) =>
        ({
          id: doc.id,
          ...serializeData(doc.data()),
        } as Assignment)
    )

    // Get crew details for each assignment
    const crews = await crewService.getAllCrews()
    return assignments.map((assignment) => ({
      ...assignment,
      crewDetails: crews.filter((crew) => assignment.crewIds?.includes(crew.id || '')),
    }))
  },

  addAssignment: async (assignment: Omit<Assignment, 'id'>): Promise<string> => {
    try {
      // Pastikan tidak ada undefined values
      const cleanAssignment = {
        name: assignment.name || '',
        startDate: assignment.startDate,
        endDate: assignment.endDate,
        jobRoles: assignment.jobRoles || [],
        crewIds: assignment.crewIds || [],
        status: assignment.status || 'pending',
        description: assignment.description || null, // Convert undefined to null
        location: assignment.location || null, // Convert undefined to null
        createdAt: Timestamp.now(),
      };

      console.log('Clean assignment data:', cleanAssignment);

      const docRef = await addDoc(collection(db, 'data-penugasan'), {
        ...prepareForFirestore(cleanAssignment)
      });

      const assignmentId = docRef.id;

      // Tambah assignment history ke setiap crew
      if (cleanAssignment.crewIds && cleanAssignment.crewIds.length > 0) {
        const assignmentWithId: Assignment = {
          ...cleanAssignment,
          id: assignmentId,
        };
        await crewService.updateCrewAssignmentHistory(cleanAssignment.crewIds, assignmentWithId);

        // Update total assignments count
        await crewService.updateCrewsTotalAssignments();
      }

      return assignmentId;
    } catch (error) {
      console.error('Error adding assignment:', error);
      throw error;
    }
  },

  updateAssignment: async (id: string, assignment: Partial<Assignment>): Promise<void> => {
    const docRef = doc(db, 'data-penugasan', id)

    // Jika ada perubahan crewIds, update assignment history di crew
    if (assignment.crewIds !== undefined) {
      const oldAssignment = await getDoc(docRef)
      const oldCrewIds = oldAssignment.exists() ? oldAssignment.data().crewIds || [] : []

      // Cari crew yang dihapus dari assignment
      const removedCrewIds = oldCrewIds.filter((id: string) => !assignment.crewIds?.includes(id))

      // Hapus assignment dari history crew yang di-remove
      for (const crewId of removedCrewIds) {
        const crew = await crewService.getCrewById(crewId)
        if (crew?.id && crew.assignmentHistory) {
          const filteredHistory = crew.assignmentHistory.filter((ass) => ass.assignmentId !== id)

          await updateDoc(doc(db, 'data-crew', crew.id), {
            assignmentHistory: filteredHistory,
          })
        }
      }

      // Tambah assignment ke history crew yang baru ditambahkan
      const newCrewIds = assignment.crewIds?.filter((id: string) => !oldCrewIds.includes(id)) || []

      for (const crewId of newCrewIds) {
        const crewRef = doc(db, 'data-crew', crewId)
        const assignmentHistory: AssignmentHistory = {
          assignmentId: id,
          assignmentName: assignment.name || '',
          startDate: assignment.startDate || Timestamp.now(),
          endDate: assignment.endDate || Timestamp.now(),
          jobRoles: assignment.jobRoles || [],
          status: assignment.status || 'pending',
          createdAt: Timestamp.now(),
        }

        await updateDoc(crewRef, {
          assignmentHistory: arrayUnion(prepareForFirestore(assignmentHistory)),
        })
      }
    }

    // Update assignment
    await updateDoc(docRef, prepareForFirestore(assignment))

    // Recalculate total assignments untuk semua crew
    await crewService.recalculateAllCrewsAssignments()
  },

  // Update deleteAssignment method dengan async cleanup
  deleteAssignment: async (id: string): Promise<void> => {
    try {
      // Hapus assignment dari semua crew history terlebih dahulu
      const allCrews = await crewService.getAllCrews()
      const batch = writeBatch(db)

      for (const crew of allCrews) {
        if (!crew.id || !crew.assignmentHistory || crew.assignmentHistory.length === 0) {
          continue
        }

        // Filter out the deleted assignment
        const filteredHistory = crew.assignmentHistory.filter(
          (assignment) => assignment.assignmentId !== id
        )

        // Jika ada perubahan, update
        if (filteredHistory.length !== crew.assignmentHistory.length) {
          const crewRef = doc(db, 'data-crew', crew.id)
          batch.update(crewRef, {
            assignmentHistory: filteredHistory,
            totalAssignments: filteredHistory.length,
          })
        }
      }

      // Commit batch update
      await batch.commit()

      // Hapus assignment dari database
      const docRef = doc(db, 'data-penugasan', id)
      await deleteDoc(docRef)

      // Recalculate total assignments untuk semua crew
      await crewService.recalculateAllCrewsAssignments()
    } catch (error) {
      console.error('Error deleting assignment:', error)
      throw error
    }
  },

  // Update recalculateAllCrewsAssignments method:
  recalculateAllCrewsAssignments: async (): Promise<void> => {
    try {
      const allCrews = await crewService.getAllCrews()
      const allAssignments = await assignmentService.getAllAssignments()
      const batch = writeBatch(db)
      let hasUpdates = false

      for (const crew of allCrews) {
        if (!crew.id) continue

        const crewAssignments = allAssignments.filter((assignment) =>
          assignment.crewIds?.includes(crew.id!)
        )

        const crewRef = doc(db, 'data-crew', crew.id)
        batch.update(crewRef, {
          totalAssignments: crewAssignments.length,
        })
        hasUpdates = true
      }

      if (hasUpdates) {
        await batch.commit()
      }
    } catch (error) {
      console.error('Error recalculating all crews assignments:', error)
      throw error
    }
  },

  // Update cleanupOrphanedAssignmentHistory method:
  cleanupOrphanedAssignmentHistory: async (): Promise<void> => {
    try {
      const allCrews = await crewService.getAllCrews()
      const allAssignments = await assignmentService.getAllAssignments()
      const assignmentIds = allAssignments.map((ass) => ass.id).filter(Boolean) as string[]

      const batch = writeBatch(db)
      let hasUpdates = false

      for (const crew of allCrews) {
        if (!crew.id || !crew.assignmentHistory || crew.assignmentHistory.length === 0) {
          continue
        }

        // Filter hanya assignment history yang assignment-nya masih ada
        const validHistory = crew.assignmentHistory.filter((history) =>
          assignmentIds.includes(history.assignmentId)
        )

        // Jika ada perubahan, update
        if (validHistory.length !== crew.assignmentHistory.length) {
          const crewRef = doc(db, 'data-crew', crew.id)
          batch.update(crewRef, {
            assignmentHistory: validHistory,
            totalAssignments: validHistory.length,
          })
          hasUpdates = true
        }
      }

      if (hasUpdates) {
        await batch.commit()
        console.log('Cleaned up orphaned assignment history')
      }
    } catch (error) {
      console.error('Error cleaning up orphaned assignment history:', error)
      throw error
    }
  },

  cleanupAssignmentHistory: async (): Promise<{ cleanedCount: number }> => {
    try {
      const allCrews = await crewService.getAllCrews()
      const allAssignments = await assignmentService.getAllAssignments()
      const assignmentIds = allAssignments.map((ass) => ass.id).filter(Boolean) as string[]

      const batch = writeBatch(db)
      let cleanedCount = 0

      for (const crew of allCrews) {
        if (!crew.id || !crew.assignmentHistory || crew.assignmentHistory.length === 0) {
          continue
        }

        // Filter hanya assignment history yang assignment-nya masih ada
        const validHistory = crew.assignmentHistory.filter((history) =>
          assignmentIds.includes(history.assignmentId)
        )

        // Jika ada assignment history yang perlu dihapus
        if (validHistory.length !== crew.assignmentHistory.length) {
          const crewRef = doc(db, 'data-crew', crew.id)
          batch.update(crewRef, {
            assignmentHistory: validHistory,
            totalAssignments: validHistory.length,
          })
          cleanedCount += crew.assignmentHistory.length - validHistory.length
        }
      }

      if (cleanedCount > 0) {
        await batch.commit()
        console.log(`Cleaned ${cleanedCount} orphaned assignment histories`)
      }

      return { cleanedCount }
    } catch (error) {
      console.error('Error cleaning up assignment history:', error)
      throw error
    }
  },
  // Get assignments by crew
  getAssignmentsByCrewId: async (crewId: string): Promise<Assignment[]> => {
    const allAssignments = await assignmentService.getAllAssignments()
    return allAssignments.filter((assignment) => assignment.crewIds?.includes(crewId))
  },
}

// Auth Services
export const authService = {
  register: async (userData: {
    crewId: string
    username: string
    password: string
    role: string
    email?: string
  }): Promise<{ id: string; username: string; role: string; crewId: string }> => {
    const crew = await crewService.getCrewById(userData.crewId)
    if (!crew) throw new Error('Crew not found')

    const hashedPassword = sha256(userData.password)

    const docRef = await addDoc(collection(db, 'data-login'), {
      crewId: userData.crewId,
      crewName: crew.name,
      role: userData.role,
      username: userData.username,
      password: hashedPassword,
      email: userData.email || crew.studentEmail,
      isActive: true,
      createdAt: Timestamp.now(),
    })

    return {
      id: docRef.id,
      username: userData.username,
      role: userData.role,
      crewId: userData.crewId,
    }
  },

  updatePassword: async (userId: string, newPassword: string): Promise<void> => {
    try {
      // Hash password baru
      const hashedPassword = sha256(newPassword);
      
      const docRef = doc(db, 'data-login', userId);
      await updateDoc(docRef, {
        password: hashedPassword,
        updatedAt: Timestamp.now() // Optional: tambah timestamp update
      });
      
      // Jika user yang sedang login mengganti password sendiri,
      // update juga di localStorage
      const currentUser = authService.getCurrentUser();
      if (currentUser?.id === userId) {
        const updatedUser = { ...currentUser };
        const userStr = localStorage.getItem('auth_user');
        if (userStr) {
          localStorage.setItem('auth_user', JSON.stringify(updatedUser));
        }
      }
    } catch (error) {
      console.error('Error updating password:', error);
      throw error;
    }
  },

  login: async (
    username: string,
    password: string
  ): Promise<{ user: User; token: string; expiry: number }> => {
    // Hash password (gunakan SHA256 seperti sebelumnya)
    const hashedPassword = sha256(password)

    // Query user dari database
    const q = query(
      collection(db, 'data-login'),
      where('username', '==', username),
      where('password', '==', hashedPassword),
      where('isActive', '==', true)
    )

    const querySnapshot = await getDocs(q)
    if (querySnapshot.empty) throw new Error('Invalid username or password')

    const userDoc = querySnapshot.docs[0]
    const user = { id: userDoc.id, ...serializeData(userDoc.data()) } as User

    // Generate token
    const token = generateToken(username, user.id!)
    const expiry = Date.now() + 2 * 60 * 60 * 1000 // 2 jam dari sekarang

    // Simpan token ke localStorage
    localStorage.setItem('auth_token', token)
    localStorage.setItem('auth_user', JSON.stringify(user))
    localStorage.setItem('auth_expiry', expiry.toString())

    return { user, token, expiry }
  },

  logout: (): void => {
    localStorage.removeItem('auth_token')
    localStorage.removeItem('auth_user')
    localStorage.removeItem('auth_expiry')
  },
  getCurrentUser: (): User | null => {
    try {
      const userStr = localStorage.getItem('auth_user')
      const token = localStorage.getItem('auth_token')
      const expiryStr = localStorage.getItem('auth_expiry')

      if (!userStr || !token || !expiryStr) return null

      const expiry = parseInt(expiryStr)
      if (Date.now() > expiry) {
        authService.logout()
        return null
      }

      // Validasi token
      if (!validateToken(token)) {
        authService.logout()
        return null
      }

      return JSON.parse(userStr) as User
    } catch {
      return null
    }
  },

  getToken: (): string | null => {
    const token = localStorage.getItem('auth_token')
    const expiryStr = localStorage.getItem('auth_expiry')

    if (!token || !expiryStr) return null

    const expiry = parseInt(expiryStr)
    if (Date.now() > expiry) {
      authService.logout()
      return null
    }

    if (!validateToken(token)) {
      authService.logout()
      return null
    }

    return token
  },

  isAuthenticated: (): boolean => {
    return authService.getToken() !== null
  },

  refreshSession: (): boolean => {
    const user = authService.getCurrentUser()
    if (!user) return false

    // Generate token baru dengan expiry baru
    const token = generateToken(user.username, user.id!)
    const expiry = Date.now() + 2 * 60 * 60 * 1000

    localStorage.setItem('auth_token', token)
    localStorage.setItem('auth_expiry', expiry.toString())

    return true
  },

  getAllUsers: async (): Promise<User[]> => {
    const querySnapshot = await getDocs(collection(db, 'data-login'))
    return querySnapshot.docs.map(
      (doc) =>
        ({
          id: doc.id,
          ...serializeData(doc.data()),
        } as User)
    )
  },

  updateUser: async (id: string, userData: Partial<User>): Promise<void> => {
    const docRef = doc(db, 'data-login', id)
    await updateDoc(docRef, prepareForFirestore(userData))
  },

  deleteUser: async (id: string): Promise<void> => {
    try {
      const docRef = doc(db, 'data-login', id)

      // Optional: Cek jika user yang login mencoba menghapus diri sendiri
      const currentUser = authService.getCurrentUser()
      if (currentUser?.id === id) {
        throw new Error('You cannot delete your own account')
      }

      await deleteDoc(docRef)

      // Jika user yang dihapus sedang login, log them out
      const deletedUser = localStorage.getItem('auth_user')
      if (deletedUser) {
        const parsedUser = JSON.parse(deletedUser)
        if (parsedUser.id === id) {
          authService.logout()
        }
      }
    } catch (error) {
      console.error('Error deleting user:', error)
      throw error
    }
  },
  checkCrewHasAccount: async (crewId: string): Promise<boolean> => {
    try {
      const q = query(
        collection(db, 'data-login'),
        where('crewId', '==', crewId),
        where('isActive', '==', true)
      );
      
      const querySnapshot = await getDocs(q);
      return !querySnapshot.empty;
    } catch (error) {
      console.error('Error checking crew account:', error);
      throw error;
    }
  },

  getAllUsersWithCrewDetails: async (): Promise<{ user: User; crew: Crew | null }[]> => {
    try {
      const users = await authService.getAllUsers();
      const crews = await crewService.getAllCrews();
      
      return users.map(user => ({
        user,
        crew: crews.find(c => c.id === user.crewId) || null
      }));
    } catch (error) {
      console.error('Error getting users with crew details:', error);
      throw error;
    }
  },
}

// Export helpers
export { convertToDate as convertTimestampToDate }
