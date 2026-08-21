// Tambah file baru: utils/firebase/syncUtils.ts
import { crewService, assignmentService } from './services';

export const syncUtils = {
  // Sync semua data crew assignment history dengan assignment yang ada
  syncAllCrewAssignmentHistory: async (): Promise<void> => {
    try {
      await assignmentService.cleanupOrphanedAssignmentHistory();
      await crewService.recalculateAllCrewsAssignments();
      console.log('Sync completed successfully');
    } catch (error) {
      console.error('Error during sync:', error);
      throw error;
    }
  },

  // Check data consistency
  checkDataConsistency: async (): Promise<{
    crewsWithInconsistentData: string[];
    totalInconsistencies: number;
  }> => {
    const crews = await crewService.getAllCrews();
    const assignments = await assignmentService.getAllAssignments();
    const assignmentIds = assignments.map(a => a.id).filter(Boolean) as string[];
    
    const crewsWithInconsistentData: string[] = [];
    let totalInconsistencies = 0;
    
    for (const crew of crews) {
      if (!crew.id) continue;
      
      const actualAssignments = assignments.filter(a => 
        a.crewIds?.includes(crew.id!)
      );
      
      const actualAssignmentCount = actualAssignments.length;
      const recordedAssignmentCount = crew.totalAssignments || 0;
      
      // Cek consistency assignment history
      let orphanedHistory = 0;
      if (crew.assignmentHistory) {
        orphanedHistory = crew.assignmentHistory.filter(history => 
          !assignmentIds.includes(history.assignmentId)
        ).length;
      }
      
      if (
        actualAssignmentCount !== recordedAssignmentCount ||
        orphanedHistory > 0
      ) {
        crewsWithInconsistentData.push(crew.name);
        totalInconsistencies += Math.abs(actualAssignmentCount - recordedAssignmentCount) + orphanedHistory;
      }
    }
    
    return {
      crewsWithInconsistentData,
      totalInconsistencies
    };
  },
};